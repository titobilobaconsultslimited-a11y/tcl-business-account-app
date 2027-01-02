import { NextResponse } from 'next/server';
import { requireAuthentication } from '@/lib/auth';
const db = require('@/lib/db');
const { calculateInvoiceTotals, isIsoDate, toCurrency } = require('@/lib/accounting');
const { sendPushNotification } = require('@/lib/push');
const { ENTITY_TYPES, calculateAnnualReturnsDueDate } = require('@/lib/service-stats');
const { normalizeNigeriaPhone } = require('@/lib/phone');

function normalizeNewClientPayload(raw) {
  if (!raw || typeof raw !== 'object') return { error: null, newClient: null };
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!name) return { error: 'Business / client name is required.', newClient: null };

  const registrationType = raw.registration_type || null;
  if (registrationType && !ENTITY_TYPES.includes(registrationType)) {
    return { error: 'Registration type must be Business Name, Limited Company, or NGO.', newClient: null };
  }

  const registrationDate = raw.registration_date || null;
  if (registrationDate && !isIsoDate(registrationDate)) {
    return { error: 'Date of incorporation must be a valid date.', newClient: null };
  }

  let dueDate = raw.annual_returns_due_date || null;
  if (dueDate && !isIsoDate(dueDate)) {
    return { error: 'Annual returns due date must be a valid date.', newClient: null };
  }
  if (!dueDate && registrationType && registrationDate) {
    dueDate = calculateAnnualReturnsDueDate(registrationType, registrationDate) || null;
  }

  return {
    error: null,
    newClient: {
      name,
      director_name: typeof raw.director_name === 'string' ? raw.director_name.trim() : '',
      email: typeof raw.email === 'string' ? raw.email.trim() : '',
      phone: normalizeNigeriaPhone(raw.phone),
      address: typeof raw.address === 'string' ? raw.address.trim() : '',
      registration_type: registrationType,
      registration_number: typeof raw.registration_number === 'string' ? raw.registration_number.trim() : '',
      registration_date: registrationDate,
      annual_returns_due_date: dueDate,
      annual_returns_status: 'pending',
      birthday: null,
    },
  };
}

async function notifyInvoicePaid(invoice) {
  try {
    const amount = new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(invoice.total);
    await sendPushNotification({
      key: `invoice-paid:${invoice.id}`,
      title: 'Invoice paid',
      body: `${invoice.invoice_number} has been fully paid (${amount}).`,
      url: '/',
    });
  } catch (error) {
    console.error(`Invoice ${invoice.invoice_number} was saved, but its push alert failed:`, error);
  }
}

export async function GET(request) {
  const unauthorized = requireAuthentication(request);
  if (unauthorized) return unauthorized;
  try {
    const invoices = await db.getInvoices();
    return NextResponse.json(invoices);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  const unauthorized = requireAuthentication(request);
  if (unauthorized) return unauthorized;
  try {
    const body = await request.json();
    const { invoice_number, client_id, new_client, issue_date, due_date, status, discount, tax, bank_details, notes, items } = body;
    
    if (typeof invoice_number !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(invoice_number) ||
        !isIsoDate(issue_date) || !isIsoDate(due_date) ||
        due_date < issue_date ||
        !['paid', 'unpaid'].includes(status) || !Array.isArray(items) || items.length === 0 || items.length > 100) {
      return NextResponse.json({ error: 'Missing required invoice fields or items' }, { status: 400 });
    }

    const { error: clientError, newClient } = new_client ? normalizeNewClientPayload(new_client) : { error: null, newClient: null };
    if (clientError) {
      return NextResponse.json({ error: clientError }, { status: 400 });
    }
    const normalizedItems = [];
    for (const item of items) {
      const quantity = Number(item.quantity);
      const unitPrice = toCurrency(Number(item.unit_price));
      const costPrice = toCurrency(Number(item.cost_price || 0));
      const amount = toCurrency(quantity * (unitPrice ?? 0));
      if (typeof item.description !== 'string' || !item.description.trim() ||
          !Number.isFinite(quantity) || quantity <= 0 ||
          unitPrice === null || unitPrice < 0 ||
          costPrice === null || costPrice < 0 || amount === null) {
        return NextResponse.json({ error: 'Each invoice item needs a description, positive quantity, and valid prices.' }, { status: 400 });
      }
      normalizedItems.push({
        service_id: item.service_id || null,
        subtype: item.subtype || null,
        cost_price: costPrice,
        description: item.description.trim(),
        quantity,
        unit_price: unitPrice,
        amount,
      });
    }

    const discountAmount = toCurrency(Number(discount || 0));
    const taxRate = Number(tax || 0);
    let invoiceTotal;
    try {
      if (discountAmount === null) throw new RangeError('Discount is outside the supported range.');
      invoiceTotal = calculateInvoiceTotals(normalizedItems, discountAmount, taxRate).total;
    } catch (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    const amountPaid = toCurrency(Number(body.amount_paid || 0));
    if (invoiceTotal <= 0 || amountPaid === null || amountPaid < 0 || amountPaid > invoiceTotal ||
        (status === 'paid' && amountPaid !== invoiceTotal) ||
        (status === 'unpaid' && amountPaid === invoiceTotal && invoiceTotal > 0)) {
      return NextResponse.json({ error: 'Amount paid must not exceed the invoice total, and a paid invoice must be fully settled.' }, { status: 400 });
    }

    const costPrice = toCurrency(normalizedItems.reduce((sum, item) => sum + item.cost_price, 0));
    if (costPrice === null) {
      return NextResponse.json({ error: 'Invoice cost price is outside the supported range.' }, { status: 400 });
    }
    const newInvoice = await db.addInvoice({
      invoice_number,
      client_id: newClient ? null : (client_id || null),
      issue_date,
      due_date,
      status,
      discount: discountAmount,
      tax: taxRate,
      total: invoiceTotal,
      bank_details: bank_details || '',
      notes: notes || '',
      amount_paid: amountPaid,
      cost_price: costPrice,
    }, normalizedItems, {
      paymentDate: issue_date,
      paymentMethod: body.payment_method || 'Bank Transfer',
      account: body.payment_method === 'Cash' ? 'Cash' : 'Bank',
    }, {
      newClient,
      includeCreated: Boolean(newClient),
    });
    if (newInvoice.status === 'paid') await notifyInvoicePaid(newInvoice);
    
    return NextResponse.json(newInvoice);
  } catch (error) {
    if (error.code === 'INVOICE_NUMBER_TAKEN' || error.code === '23505') {
      return NextResponse.json({ error: 'That invoice number is already in use.' }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request) {
  const unauthorized = requireAuthentication(request);
  if (unauthorized) return unauthorized;
  try {
    const body = await request.json();
    const { id, status, payment_date, payment_method, account, partial_amount, is_partial } = body;
    
    const date = payment_date || new Date().toISOString().split('T')[0];
    const method = payment_method || 'Bank Transfer';
    const acc = account || 'Bank';
    if (typeof id !== 'string' || !id || typeof is_partial !== 'boolean' ||
        !['paid', 'unpaid'].includes(status) ||
        !['Bank Transfer', 'Cash', 'POS', 'Cheque'].includes(method) ||
        !['Bank', 'Cash', 'Mobile Money'].includes(acc) ||
        !isIsoDate(date) ||
        (!is_partial && status !== 'paid')) {
      return NextResponse.json({ error: 'A valid invoice, payment date, method, and payment amount are required.' }, { status: 400 });
    }

    const payment = await db.recordInvoicePayment({
      invoiceId: id,
      amount: is_partial ? Number(partial_amount) : null,
      paymentDate: date,
      paymentMethod: method,
      account: acc,
    });
    if (payment.invoice.status === 'paid') await notifyInvoicePaid(payment.invoice);
    return NextResponse.json(payment);
  } catch (error) {
    if (error.code === 'INVOICE_NOT_FOUND') {
      return NextResponse.json({ error: 'Invoice not found.' }, { status: 404 });
    }
    if (error.code === 'INVALID_PAYMENT' || error.code === 'INVOICE_ALREADY_PAID') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request) {
  const unauthorized = requireAuthentication(request);
  if (unauthorized) return unauthorized;
  try {
    const body = await request.json();
    const { id, client_id, issue_date, due_date, discount, tax, bank_details, notes, items } = body;

    if (typeof id !== 'string' || !id ||
        (client_id !== null && typeof client_id !== 'string') ||
        !isIsoDate(issue_date) || !isIsoDate(due_date) || due_date < issue_date ||
        !Array.isArray(items) || items.length === 0 || items.length > 100) {
      return NextResponse.json({ error: 'Missing required invoice fields or items' }, { status: 400 });
    }

    if (client_id && !(await db.getClients()).some(client => client.id === client_id)) {
      return NextResponse.json({ error: 'Client not found.' }, { status: 400 });
    }

    const normalizedItems = [];
    for (const item of items) {
      const quantity = Number(item.quantity);
      const unitPrice = toCurrency(Number(item.unit_price));
      const costPrice = toCurrency(Number(item.cost_price || 0));
      const amount = unitPrice === null ? null : toCurrency(quantity * unitPrice);
      if (typeof item.description !== 'string' || !item.description.trim() ||
          !Number.isFinite(quantity) || quantity <= 0 ||
          unitPrice === null || unitPrice < 0 ||
          costPrice === null || costPrice < 0 || amount === null) {
        return NextResponse.json({ error: 'Each invoice item needs a description, positive quantity, and valid prices.' }, { status: 400 });
      }
      normalizedItems.push({
        service_id: item.service_id || null,
        subtype: item.subtype || null,
        cost_price: costPrice,
        description: item.description.trim(),
        quantity,
        unit_price: unitPrice,
        amount,
      });
    }

    const discountAmount = toCurrency(Number(discount || 0));
    const taxRate = Number(tax || 0);
    let invoiceTotal;
    try {
      if (discountAmount === null) throw new RangeError('Discount is outside the supported range.');
      invoiceTotal = calculateInvoiceTotals(normalizedItems, discountAmount, taxRate).total;
    } catch (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (invoiceTotal <= 0) {
      return NextResponse.json({ error: 'The invoice total must be greater than zero.' }, { status: 400 });
    }

    const costPrice = toCurrency(normalizedItems.reduce((sum, item) => sum + item.cost_price, 0));
    if (costPrice === null) {
      return NextResponse.json({ error: 'Invoice cost price is outside the supported range.' }, { status: 400 });
    }

    const invoice = await db.updateInvoice({
      id,
      client_id: client_id || null,
      issue_date,
      due_date,
      discount: discountAmount,
      tax: taxRate,
      total: invoiceTotal,
      bank_details: typeof bank_details === 'string' ? bank_details : '',
      notes: typeof notes === 'string' ? notes : '',
      cost_price: costPrice,
    }, normalizedItems);
    return NextResponse.json(invoice);
  } catch (error) {
    if (error.code === 'INVOICE_NOT_FOUND') {
      return NextResponse.json({ error: 'Invoice not found.' }, { status: 404 });
    }
    if (error.code === 'INVALID_INVOICE') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request) {
  const unauthorized = requireAuthentication(request);
  if (unauthorized) return unauthorized;
  try {
    const { searchParams } = new URL(request.url);
    const idStr = searchParams.get('id');
    if (!idStr) {
      return NextResponse.json({ error: 'Invoice ID(s) required' }, { status: 400 });
    }
    const ids = idStr.split(',');
    for (const id of ids) {
      await db.deleteInvoice(id);
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
