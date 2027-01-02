import { NextResponse } from 'next/server';
import { requireAuthentication } from '@/lib/auth';
const db = require('@/lib/db');
const { isIsoDate, toCurrency } = require('@/lib/accounting');
const { ENTITY_TYPES, calculateAnnualReturnsDueDate, getNextInvoiceNumberForYear } = require('@/lib/service-stats');
const { normalizeNigeriaPhone } = require('@/lib/phone');

function normalizeNewBusiness(raw) {
  if (!raw || typeof raw !== 'object') return { error: 'Business details are required.', newClient: null };
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!name) return { error: 'Business / entity name is required.', newClient: null };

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

export async function GET(request) {
  const unauthorized = requireAuthentication(request);
  if (unauthorized) return unauthorized;
  try {
    const receipts = await db.getReceipts();
    const invoices = await db.getInvoices();
    return NextResponse.json(receipts.map(receipt => ({
      ...receipt,
      invoice: invoices.find(invoice => invoice.id === receipt.invoice_id) || null,
    })));
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  const unauthorized = requireAuthentication(request);
  if (unauthorized) return unauthorized;
  try {
    const body = await request.json();

    // Independent receipt flow: creates a new external business (if provided) + paid invoice + receipt + income transaction atomically
    if (body.mode === 'independent') {
      const { client_id, new_client, payment_date, payment_method, notes, item } = body;
      if (!isIsoDate(payment_date) || !['Bank Transfer', 'Cash', 'POS', 'Cheque'].includes(payment_method)) {
        return NextResponse.json({ error: 'Valid payment date and payment method are required.' }, { status: 400 });
      }

      if (!client_id && !new_client) {
        return NextResponse.json({ error: 'Select an existing client or enter new business details.' }, { status: 400 });
      }

      let newClient = null;
      if (new_client) {
        const normalized = normalizeNewBusiness(new_client);
        if (normalized.error) {
          return NextResponse.json({ error: normalized.error }, { status: 400 });
        }
        newClient = normalized.newClient;
      }

      const description = typeof item?.description === 'string' ? item.description.trim() : '';
      const quantity = Number(item?.quantity || 1);
      const unitPrice = toCurrency(Number(item?.unit_price));
      const costPrice = toCurrency(Number(item?.cost_price || 0));
      const totalAmount = unitPrice === null ? null : toCurrency(quantity * unitPrice);

      if (!description || !Number.isFinite(quantity) || quantity <= 0 || unitPrice === null || unitPrice <= 0 || costPrice === null || costPrice < 0 || totalAmount === null || totalAmount <= 0) {
        return NextResponse.json({ error: 'Provide a service description, positive quantity, and valid payment amount.' }, { status: 400 });
      }

      const existingInvoices = await db.getInvoices();
      const invoiceNumber = getNextInvoiceNumberForYear(existingInvoices, payment_date);
      const settings = await db.getSettings();

      const created = await db.addInvoice({
        invoice_number: invoiceNumber,
        client_id: newClient ? null : client_id,
        issue_date: payment_date,
        due_date: payment_date,
        status: 'paid',
        discount: 0,
        tax: 0,
        total: totalAmount,
        amount_paid: totalAmount,
        cost_price: costPrice,
        bank_details: settings.bankDetails || '',
        notes: typeof notes === 'string' ? notes.trim() : '',
      }, [{
        service_id: item?.service_id || null,
        subtype: item?.subtype || null,
        cost_price: costPrice,
        description,
        quantity,
        unit_price: unitPrice,
        amount: totalAmount,
      }], {
        paymentDate: payment_date,
        paymentMethod: payment_method,
        account: payment_method === 'Cash' ? 'Cash' : 'Bank',
      }, {
        newClient,
        includeCreated: true,
      });

      const resolvedClient = created.client || (await db.getClients()).find(c => c.id === created.client_id) || null;
      return NextResponse.json({
        receipt: {
          ...created.receipt,
          invoice: {
            ...created,
            client: undefined,
            receipt: undefined,
          },
        },
        invoice: created,
        client: resolvedClient,
      });
    }

    const { invoice_id, payment_date, amount, payment_method } = body;
    
    const paymentAmount = Number(amount);
    if (typeof invoice_id !== 'string' || !invoice_id ||
        !isIsoDate(payment_date) ||
        !Number.isFinite(paymentAmount) || paymentAmount <= 0 ||
        !['Bank Transfer', 'Cash', 'POS', 'Cheque'].includes(payment_method)) {
      return NextResponse.json({ error: 'Missing required receipt fields' }, { status: 400 });
    }
    
    const result = await db.recordInvoicePayment({
      invoiceId: invoice_id,
      amount: paymentAmount,
      paymentDate: payment_date,
      paymentMethod: payment_method,
      account: payment_method === 'Cash' ? 'Cash' : 'Bank',
    });
    return NextResponse.json(result.receipt);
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

export async function PUT(request) {
  const unauthorized = requireAuthentication(request);
  if (unauthorized) return unauthorized;
  try {
    const body = await request.json();
    const { id, payment_date, amount, payment_method } = body;
    const paymentAmount = Number(amount);

    if (typeof id !== 'string' || !id ||
        !isIsoDate(payment_date) ||
        !Number.isFinite(paymentAmount) || paymentAmount <= 0 ||
        !['Bank Transfer', 'Cash', 'POS', 'Cheque'].includes(payment_method)) {
      return NextResponse.json({ error: 'Missing required receipt fields' }, { status: 400 });
    }

    const receipt = await db.updateReceipt({
      id,
      paymentDate: payment_date,
      amount: paymentAmount,
      paymentMethod: payment_method,
    });
    return NextResponse.json(receipt);
  } catch (error) {
    if (error.code === 'RECEIPT_NOT_FOUND') {
      return NextResponse.json({ error: 'Receipt not found.' }, { status: 404 });
    }
    if (error.code === 'INVALID_RECEIPT') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
