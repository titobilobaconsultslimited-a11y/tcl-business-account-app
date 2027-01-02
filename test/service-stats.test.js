const test = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeEntityType,
  classifyInvoiceItem,
  getAvailableDashboardYears,
  getNextInvoiceNumberForYear,
  calculateAnnualReturnsDueDate,
  computeYearFinancials,
  computeReceiptServiceStats,
} = require('../lib/service-stats');

test('calculates annual returns due dates accurately across leap days and month ends', () => {
  assert.equal(calculateAnnualReturnsDueDate('Business Name', '2025-01-31'), '2026-07-31');
  assert.equal(calculateAnnualReturnsDueDate('Business Name', '2025-08-31'), '2027-02-28');
  assert.equal(calculateAnnualReturnsDueDate('Limited Company', '2024-02-29'), '2025-02-28');
  assert.equal(calculateAnnualReturnsDueDate('NGO', '2026-05-10'), '2027-05-10');
  assert.equal(calculateAnnualReturnsDueDate('', '2026-05-10'), '');
});

test('normalizes entity types accurately', () => {
  assert.equal(normalizeEntityType('Business Name'), 'Business Name');
  assert.equal(normalizeEntityType('Annual Returns: enterprise filing'), 'Business Name');
  assert.equal(normalizeEntityType('Limited Company'), 'Limited Company');
  assert.equal(normalizeEntityType('ABC Ventures Ltd'), 'Limited Company');
  assert.equal(normalizeEntityType('NGO'), 'NGO');
  assert.equal(normalizeEntityType('Incorporated Trustees'), 'NGO');
  assert.equal(normalizeEntityType('Tax Consultation'), null);
});

test('classifies annual returns, new registrations, and post-incorporation services', () => {
  assert.deepEqual(
    classifyInvoiceItem({ description: 'Annual Returns: Business Name', subtype: 'Business Name' }),
    { group: 'annual_returns', entityType: 'Business Name', label: 'Annual Returns (Business Name)' }
  );
  assert.deepEqual(
    classifyInvoiceItem({ description: 'Annual Returns filing for Acme Ltd' }),
    { group: 'annual_returns', entityType: 'Limited Company', label: 'Annual Returns (Limited Company)' }
  );
  assert.deepEqual(
    classifyInvoiceItem({ description: 'Annual Returns: NGO', subtype: 'NGO' }),
    { group: 'annual_returns', entityType: 'NGO', label: 'Annual Returns (NGO)' }
  );
  assert.deepEqual(
    classifyInvoiceItem({ description: 'CAC Registration: Business Name', subtype: 'Business Name' }, 'CAC Registration'),
    { group: 'new_registration', entityType: 'Business Name', label: 'New Registration (Business Name)' }
  );
  assert.deepEqual(
    classifyInvoiceItem({ description: 'CAC Registration: Limited Company', subtype: 'Limited Company' }, 'CAC Registration'),
    { group: 'new_registration', entityType: 'Limited Company', label: 'New Registration (Limited Company)' }
  );
  assert.deepEqual(
    classifyInvoiceItem({ description: 'Post-Incorporation: Change of Directors' }),
    { group: 'other_services', serviceLabel: 'Change of Directors', isPostIncorporation: true, label: 'Change of Directors' }
  );
  assert.deepEqual(
    classifyInvoiceItem({ description: 'Tax Consultation' }, 'Tax Consultation'),
    { group: 'other_services', serviceLabel: 'Tax Consultation', isPostIncorporation: false, label: 'Tax Consultation' }
  );
});

test('returns available dashboard years sorted descending with current and prior year', () => {
  const years = getAvailableDashboardYears({
    transactions: [{ date: '2026-04-01' }],
    invoices: [{ issue_date: '2025-11-12' }],
    receipts: [],
    currentYear: 2027,
  });
  assert.deepEqual(years, [2027, 2026, 2025]);
});

test('generates sequential invoice numbers per year', () => {
  const invoices = [
    { invoice_number: 'TCL-2026-001' },
    { invoice_number: 'TCL-2026-002' },
    { invoice_number: 'TCL-2026-003' },
  ];
  assert.equal(getNextInvoiceNumberForYear(invoices, '2027-01-02'), 'TCL-2027-001');
  assert.equal(
    getNextInvoiceNumberForYear([...invoices, { invoice_number: 'TCL-2027-001' }], '2027-01-05'),
    'TCL-2027-002'
  );
  assert.equal(getNextInvoiceNumberForYear(invoices, '2026-12-31'), 'TCL-2026-004');
});

test('isolates financials by year while keeping cumulative account balances accurate', () => {
  const transactions = [
    { type: 'income', category: 'Service Revenue', amount: 100000, date: '2026-03-10', account: 'Bank' },
    { type: 'expense', category: 'Transport', amount: 25000, date: '2026-03-15', account: 'Cash' },
    { type: 'income', category: 'Service Revenue', amount: 60000, date: '2027-01-02', account: 'Bank' },
  ];
  const invoices = [
    { id: 'i1', issue_date: '2026-04-01', status: 'unpaid', total: 50000, amount_paid: 10000 },
    { id: 'i2', issue_date: '2027-01-02', status: 'unpaid', total: 40000, amount_paid: 0 },
  ];

  const stats2027 = computeYearFinancials({ year: 2027, transactions, invoices });
  assert.equal(stats2027.revenue, 60000);
  assert.equal(stats2027.expenses, 0);
  assert.equal(stats2027.netProfit, 60000);
  assert.equal(stats2027.profitMargin, 100);
  assert.equal(stats2027.outstandingPayments, 40000);
  assert.equal(stats2027.monthlyIncome[0], 60000);
  assert.equal(stats2027.accountBalances.Bank, 160000);
  assert.equal(stats2027.accountYearMovement.Bank, 60000);
  assert.equal(stats2027.accountBalances.Cash, -25000);

  const stats2026 = computeYearFinancials({ year: 2026, transactions, invoices });
  assert.equal(stats2026.revenue, 100000);
  assert.equal(stats2026.expenses, 25000);
  assert.equal(stats2026.outstandingPayments, 40000);
  assert.equal(stats2026.accountBalances.Bank, 100000);
});

test('counts receipt-backed annual returns, new registrations, and other services without double-counting installments', () => {
  const clients = [
    { id: 'c1', name: 'Alpha Enterprise' },
    { id: 'c2', name: 'Beta Limited' },
    { id: 'c3', name: 'Hope Foundation' },
  ];
  const services = [
    { id: 's1', name: 'CAC Registration' },
    { id: 's2', name: 'Tax Consultation' },
  ];
  const invoices = [
    {
      id: 'inv2026',
      invoice_number: 'TCL-2026-001',
      client_id: 'c1',
      issue_date: '2026-04-01',
      items: [{ id: 'a0', service_id: 's1', subtype: 'Business Name', description: 'CAC Registration: Business Name', quantity: 1 }],
    },
    {
      id: 'inv1',
      invoice_number: 'TCL-2027-001',
      client_id: 'c1',
      issue_date: '2027-01-02',
      items: [
        { id: 'a1', service_id: null, subtype: 'Business Name', description: 'Annual Returns: Business Name', quantity: 1 },
        { id: 'a2', service_id: null, subtype: '', description: 'Post-Incorporation: Change of Directors', quantity: 1 },
      ],
    },
    {
      id: 'inv2',
      invoice_number: 'TCL-2027-002',
      client_id: 'c2',
      issue_date: '2027-01-05',
      items: [
        { id: 'b1', service_id: null, subtype: 'Limited Company', description: 'Annual Returns: Limited Company', quantity: 2 },
        { id: 'b2', service_id: 's1', subtype: 'Limited Company', description: 'CAC Registration: Limited Company', quantity: 1 },
      ],
    },
    {
      id: 'inv3',
      invoice_number: 'TCL-2027-003',
      client_id: 'c3',
      issue_date: '2027-01-10',
      items: [
        { id: 'c1i', service_id: null, subtype: 'NGO', description: 'Annual Returns: NGO', quantity: 1 },
        { id: 'c2i', service_id: 's1', subtype: 'NGO', description: 'CAC Registration: NGO', quantity: 1 },
        { id: 'c3i', service_id: 's2', subtype: '', description: 'Tax Consultation', quantity: 1 },
      ],
    },
  ];
  const receipts = [
    // 2026 receipt — must not count in 2027
    { id: 'r0', receipt_number: 'RCT-2026-001', invoice_id: 'inv2026', payment_date: '2026-04-12', amount: 40000 },
    // Two installment receipts for inv1 — must count inv1 items ONCE
    { id: 'r1', receipt_number: 'RCT-2027-001', invoice_id: 'inv1', payment_date: '2027-01-02', amount: 15000 },
    { id: 'r2', receipt_number: 'RCT-2027-002', invoice_id: 'inv1', payment_date: '2027-01-04', amount: 15000 },
    { id: 'r3', receipt_number: 'RCT-2027-003', invoice_id: 'inv2', payment_date: '2027-01-06', amount: 117000 },
    { id: 'r4', receipt_number: 'RCT-2027-004', invoice_id: 'inv3', payment_date: '2027-01-11', amount: 188000 },
  ];

  const stats = computeReceiptServiceStats({ year: 2027, receipts, invoices, clients, services });

  assert.equal(stats.totalReceiptsCount, 4);
  assert.equal(stats.totalReceiptsAmount, 335000);
  assert.equal(stats.uniqueInvoicesCount, 3);

  assert.equal(stats.annualReturns.total, 4);
  assert.equal(stats.annualReturns.businessName, 1);
  assert.equal(stats.annualReturns.limitedCompany, 2);
  assert.equal(stats.annualReturns.ngo, 1);
  assert.equal(stats.annualReturns.records.find(r => r.clientName === 'Alpha Enterprise').date, '2027-01-04');

  assert.equal(stats.newRegistrations.total, 2);
  assert.equal(stats.newRegistrations.businessName, 0);
  assert.equal(stats.newRegistrations.limitedCompany, 1);
  assert.equal(stats.newRegistrations.ngo, 1);

  assert.equal(stats.otherServices.total, 2);
  assert.equal(stats.otherServices.postIncorporationTotal, 1);
  assert.equal(stats.otherServices.otherTotal, 1);
  assert.deepEqual(stats.otherServices.breakdown, [
    { label: 'Change of Directors', count: 1, isPostIncorporation: true },
    { label: 'Tax Consultation', count: 1, isPostIncorporation: false },
  ]);
});
