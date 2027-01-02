const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const originalDirectory = process.cwd();
const originalDatabaseUrl = process.env.DATABASE_URL;
const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'tcl-ledger-test-'));
delete process.env.DATABASE_URL;
process.chdir(temporaryDirectory);
const db = require('../lib/db');

test.after(() => {
  process.chdir(originalDirectory);
  fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  if (originalDatabaseUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = originalDatabaseUrl;
});

test('records invoice, receipt, and ledger amounts together and rejects overpayment', async () => {
  const phoneClient = await db.addClient({
    name: 'Phone normalization test',
    phone: '08031234567',
  });
  assert.equal(phoneClient.phone, '+2348031234567');

  const invoice = await db.addInvoice({
    invoice_number: 'TEST-ATOMIC-001',
    client_id: 'c1',
    issue_date: '2026-10-01',
    due_date: '2026-10-15',
    status: 'unpaid',
    discount: 0,
    tax: 0,
    total: 100,
    amount_paid: 20,
    cost_price: 0,
    bank_details: '',
    notes: '',
  }, [{
    service_id: null,
    description: 'Test service',
    quantity: 1,
    unit_price: 100,
    amount: 100,
  }]);

  await assert.rejects(
    db.addInvoice({
      invoice_number: 'TEST-ATOMIC-001',
      client_id: 'c1',
      issue_date: '2026-10-01',
      due_date: '2026-10-15',
      status: 'unpaid',
      discount: 0,
      tax: 0,
      total: 100,
      amount_paid: 0,
      cost_price: 0,
    }, []),
    error => error.code === 'INVOICE_NUMBER_TAKEN'
  );

  await db.recordInvoicePayment({
    invoiceId: invoice.id,
    amount: 30.005,
    paymentDate: '2026-10-02',
    paymentMethod: 'Bank Transfer',
    account: 'Bank',
  });

  await assert.rejects(
    db.recordInvoicePayment({
      invoiceId: invoice.id,
      amount: 50.02,
      paymentDate: '2026-10-03',
      paymentMethod: 'Bank Transfer',
      account: 'Bank',
    }),
    error => error.code === 'INVALID_PAYMENT'
  );

  const finalPayment = await db.recordInvoicePayment({
    invoiceId: invoice.id,
    amount: null,
    paymentDate: '2026-10-04',
    paymentMethod: 'Cash',
    account: 'Cash',
  });
  const savedInvoice = (await db.getInvoices()).find(item => item.id === invoice.id);
  const invoiceReceipts = (await db.getReceipts()).filter(item => item.invoice_id === invoice.id);
  const invoiceTransactions = (await db.getTransactions()).filter(item => item.description.includes(invoice.invoice_number));

  assert.equal(finalPayment.invoice.status, 'paid');
  assert.equal(Number(savedInvoice.amount_paid), 100);
  assert.equal(invoiceReceipts.reduce((sum, receipt) => sum + Number(receipt.amount), 0), 100);
  assert.equal(invoiceTransactions.filter(transaction => transaction.type === 'income')
    .reduce((sum, transaction) => sum + Number(transaction.amount), 0), 100);
  assert.equal(invoiceReceipts.find(receipt => receipt.payment_method === 'Cash').amount, 49.99);
});

test('updates receipt fields and keeps the invoice and ledger in sync', async () => {
  const invoice = await db.addInvoice({
    invoice_number: 'TEST-EDIT-RECEIPT-001',
    client_id: 'c1',
    issue_date: '2026-11-01',
    due_date: '2026-11-15',
    status: 'unpaid',
    discount: 0,
    tax: 0,
    total: 200,
    amount_paid: 50,
    cost_price: 0,
    bank_details: '',
    notes: '',
  }, [{
    service_id: null,
    description: 'Editable receipt test',
    quantity: 1,
    unit_price: 200,
    amount: 200,
  }]);

  const initialReceipt = (await db.getReceipts()).find(receipt => receipt.invoice_id === invoice.id);
  assert.ok(initialReceipt);

  const updated = await db.updateReceipt({
    id: initialReceipt.id,
    paymentDate: '2026-11-03',
    amount: 75,
    paymentMethod: 'Cash',
  });

  const savedInvoice = (await db.getInvoices()).find(item => item.id === invoice.id);
  const savedReceipt = (await db.getReceipts()).find(receipt => receipt.id === initialReceipt.id);
  const matchingTransactions = (await db.getTransactions()).filter(transaction =>
    transaction.description.includes(invoice.invoice_number)
  );

  assert.equal(updated.amount, 75);
  assert.equal(updated.payment_method, 'Cash');
  assert.equal(savedReceipt.payment_date, '2026-11-03');
  assert.equal(Number(savedInvoice.amount_paid), 75);
  assert.equal(savedInvoice.status, 'unpaid');
  assert.equal(matchingTransactions.find(transaction => Number(transaction.amount) === 75)?.account, 'Cash');
  assert.equal(matchingTransactions.find(transaction => Number(transaction.amount) === 75)?.date, '2026-11-03');

  await assert.rejects(
    db.updateReceipt({
      id: initialReceipt.id,
      paymentDate: '2026-11-03',
      amount: 201,
      paymentMethod: 'Bank Transfer',
    }),
    error => error.code === 'INVALID_RECEIPT'
  );
});

test('updates invoice details and items without changing recorded payments', async () => {
  const invoice = await db.addInvoice({
    invoice_number: 'TEST-EDIT-INVOICE-001',
    client_id: 'c1',
    issue_date: '2026-12-01',
    due_date: '2026-12-15',
    status: 'unpaid',
    discount: 0,
    tax: 0,
    total: 100,
    amount_paid: 40,
    cost_price: 0,
    bank_details: 'Original bank details',
    notes: 'Original note',
  }, [{
    service_id: null,
    description: 'Original service',
    quantity: 1,
    unit_price: 100,
    amount: 100,
  }]);

  const updated = await db.updateInvoice({
    id: invoice.id,
    client_id: 'c2',
    issue_date: '2026-12-02',
    due_date: '2026-12-20',
    discount: 0,
    tax: 0,
    total: 120,
    amount_paid: 40,
    cost_price: 10,
    bank_details: 'Updated bank details',
    notes: 'Updated note',
  }, [{
    service_id: null,
    description: 'Updated service',
    quantity: 1,
    unit_price: 120,
    amount: 120,
    cost_price: 10,
  }]);

  assert.equal(updated.client_id, 'c2');
  assert.equal(updated.due_date, '2026-12-20');
  assert.equal(updated.status, 'unpaid');
  assert.equal(Number(updated.amount_paid), 40);
  assert.equal(updated.items[0].description, 'Updated service');
  const savedInvoice = (await db.getInvoices()).find(item => item.id === invoice.id);
  assert.equal(Number(savedInvoice.amount_paid), 40);
  assert.equal(savedInvoice.bank_details, 'Updated bank details');
  assert.equal(
    (await db.getTransactions()).find(transaction => transaction.description === `Fulfillment Cost for Invoice ${invoice.invoice_number}`).amount,
    10
  );
  assert.equal(
    (await db.getTransactions()).find(transaction => transaction.description === `Payment for Invoice ${invoice.invoice_number}`).client_id,
    'c2'
  );

  await assert.rejects(
    db.updateInvoice({ ...updated, total: 39 }, updated.items),
    error => error.code === 'INVALID_INVOICE'
  );
  assert.equal(Number((await db.getInvoices()).find(item => item.id === invoice.id).total), 120);
});

test('creates external business, paid invoice, receipt, and ledger entry atomically', async () => {
  const created = await db.addInvoice({
    invoice_number: 'TCL-2027-099',
    client_id: null,
    issue_date: '2027-01-02',
    due_date: '2027-01-02',
    status: 'paid',
    discount: 0,
    tax: 0,
    total: 8500,
    amount_paid: 8500,
    cost_price: 5500,
    bank_details: '',
    notes: 'Independent receipt test',
  }, [{
    service_id: null,
    subtype: 'Business Name',
    cost_price: 5500,
    description: 'Annual Returns: Business Name',
    quantity: 1,
    unit_price: 8500,
    amount: 8500,
  }], {
    paymentDate: '2027-01-02',
    paymentMethod: 'Bank Transfer',
    account: 'Bank',
  }, {
    newClient: {
      name: 'External Apex Ventures',
      director_name: 'Adewale Johnson',
      registration_type: 'Business Name',
      registration_number: 'BN 9988776',
      registration_date: '2025-03-10',
      annual_returns_due_date: '2026-09-10',
      email: 'apex@example.com',
      phone: '08031112222',
      address: '10 Marina Road, Lagos',
    },
    includeCreated: true,
  });

  assert.ok(created.client?.id);
  assert.equal(created.client.director_name, 'Adewale Johnson');
  assert.equal(created.client.registration_number, 'BN 9988776');
  assert.equal(created.client.annual_returns_due_date, '2026-09-10');
  assert.equal(created.client.phone, '+2348031112222');
  assert.equal(created.client_id, created.client.id);
  assert.equal(created.receipt?.amount, 8500);

  const savedClient = (await db.getClients()).find(c => c.id === created.client.id);
  assert.ok(savedClient);
  assert.equal(savedClient.annual_returns_status, 'pending');
  assert.equal(
    (await db.getTransactions()).find(t => t.description === 'Payment for Invoice TCL-2027-099')?.client_id,
    created.client.id
  );
});
