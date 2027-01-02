const ENTITY_TYPES = ['Business Name', 'Limited Company', 'NGO'];

const POST_INCORPORATION_PRESETS = [
  'Change of Directors',
  'Change of Name',
  'Change of Address',
  'Change of Secretary',
  'Increase in Share Capital',
  'Allotment of Shares',
  'Status Report',
  'Certified True Copy (CTC)',
  'Removal/Resignation of Trustee',
  'Other Post-Incorporation Service',
];

const DEFAULT_SUBTYPE_PRICES = {
  new_registration: {
    'Business Name': 40000,
    'Limited Company': 100000,
    'NGO': 150000,
  },
  annual_returns: {
    'Business Name': 8500,
    'Limited Company': 8500,
    'NGO': 13000,
  },
};

function getYearFromDate(dateStr) {
  if (typeof dateStr !== 'string' || dateStr.length < 4) return null;
  const yearStr = dateStr.slice(0, 4);
  if (!/^\d{4}$/.test(yearStr)) return null;
  return Number(yearStr);
}

function getMonthIndexFromDate(dateStr) {
  if (typeof dateStr !== 'string' || dateStr.length < 7) return null;
  const match = /^\d{4}-(\d{2})/.exec(dateStr);
  if (!match) return null;
  const month = Number(match[1]);
  if (month < 1 || month > 12) return null;
  return month - 1;
}

function normalizeEntityType(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!text) return null;

  if (/^business\s*name$/i.test(text) || /\bbusiness\s*name\b/i.test(text) || /\benterprise\b/i.test(text)) {
    return 'Business Name';
  }
  if (/^limited\s*company$/i.test(text) || /\blimited\s*company\b/i.test(text) || /\blimited\b/i.test(text) || /\bltd\.?\b/i.test(text) || /\bllc\b/i.test(text) || /\bplc\b/i.test(text)) {
    return 'Limited Company';
  }
  if (/^ngo$/i.test(text) || /\bngo\b/i.test(text) || /\bincorporated\s*trustees?\b/i.test(text) || /\bfoundation\b/i.test(text)) {
    return 'NGO';
  }
  return null;
}

function isPostIncorporationText(text) {
  return /post[\s-]*incorp|change\s+of|director|secretary|share\s*capital|allotment|status\s*report|certified\s*true|\bctc\b|trustee|amendment|alteration|re-?activation|name\s*change|address\s*change|upgrade|conversion|winding/i.test(text);
}

function isAnnualReturnsText(text) {
  return /\bannual\s*returns?\b/i.test(text);
}

function isNewRegistrationText(text) {
  if (isAnnualReturnsText(text) || isPostIncorporationText(text)) return false;
  return /\bcac\s*reg|\bnew\s*reg|\bcompany\s*reg|\bbusiness\s*(?:name\s*)?reg|\bngo\s*reg|\bincorporation\b/i.test(text);
}

function cleanOtherServiceLabel(description, serviceName) {
  const raw = (description || serviceName || 'Other Service').trim();
  const stripped = raw.replace(/^post[\s-]*incorporation\s*[:\-–]\s*/i, '').trim();
  return stripped || 'Other Service';
}

function classifyInvoiceItem(item, serviceName = '') {
  const description = String(item?.description || '').trim();
  const subtype = String(item?.subtype || '').trim();
  const srvName = String(serviceName || '').trim();
  const combined = `${srvName} ${description}`.trim();

  if (isAnnualReturnsText(combined)) {
    const entityType = normalizeEntityType(subtype) || normalizeEntityType(description) || normalizeEntityType(srvName) || 'Unspecified';
    return {
      group: 'annual_returns',
      entityType,
      label: `Annual Returns (${entityType})`,
    };
  }

  if (isNewRegistrationText(combined)) {
    const entityType = normalizeEntityType(subtype) || normalizeEntityType(description) || normalizeEntityType(srvName) || 'Unspecified';
    return {
      group: 'new_registration',
      entityType,
      label: `New Registration (${entityType})`,
    };
  }

  const label = cleanOtherServiceLabel(description, srvName);
  const isPostIncorporation = isPostIncorporationText(combined);
  return {
    group: 'other_services',
    serviceLabel: label,
    isPostIncorporation,
    label,
  };
}

function detectInvoiceItemKind(item, services = []) {
  const serviceName = services.find(s => s.id === item?.service_id)?.name || '';
  const combined = `${serviceName} ${item?.description || ''}`;
  if (isAnnualReturnsText(combined)) return 'annual_returns';
  if (isNewRegistrationText(combined)) return 'new_registration';
  if (isPostIncorporationText(combined)) return 'post_incorp';
  return 'other';
}

function getAvailableDashboardYears({ transactions = [], invoices = [], receipts = [], currentYear = new Date().getFullYear() }) {
  const yearSet = new Set([currentYear, currentYear - 1]);

  const addYear = (dateStr) => {
    const yr = getYearFromDate(dateStr);
    if (yr !== null && yr >= 2020 && yr <= currentYear + 1) {
      yearSet.add(yr);
    }
  };

  transactions.forEach(tx => addYear(tx.date));
  invoices.forEach(inv => addYear(inv.issue_date));
  receipts.forEach(rct => addYear(rct.payment_date));

  return Array.from(yearSet).sort((a, b) => b - a);
}

function getNextInvoiceNumberForYear(invoices = [], issueDate = '') {
  const year = getYearFromDate(issueDate) ?? new Date().getFullYear();
  const prefix = `TCL-${year}-`;
  let maxSeq = 0;

  invoices.forEach(inv => {
    const num = String(inv.invoice_number || '');
    if (num.startsWith(prefix)) {
      const suffix = num.slice(prefix.length);
      if (/^\d+$/.test(suffix)) {
        maxSeq = Math.max(maxSeq, Number(suffix));
      }
    }
  });

  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

function calculateAnnualReturnsDueDate(registrationType, registrationDate) {
  if (!registrationType || typeof registrationDate !== 'string') return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(registrationDate.trim());
  if (!match) return '';

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthsToAdd = registrationType === 'Business Name' ? 18 : 12;

  const targetTotalMonths = year * 12 + monthIndex + monthsToAdd;
  const targetYear = Math.floor(targetTotalMonths / 12);
  const targetMonthIndex = targetTotalMonths % 12;
  const daysInTargetMonth = new Date(Date.UTC(targetYear, targetMonthIndex + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, daysInTargetMonth);

  return `${targetYear}-${String(targetMonthIndex + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

function computeYearFinancials({ year, transactions = [], invoices = [] }) {
  const targetYear = Number(year);
  const yearEnd = `${targetYear}-12-31`;

  const yearTransactions = transactions.filter(tx => getYearFromDate(tx.date) === targetYear);
  const yearInvoices = invoices.filter(inv => getYearFromDate(inv.issue_date) === targetYear);

  let revenue = 0;
  let expenses = 0;
  const monthlyIncome = Array(12).fill(0);
  const monthlyExpenses = Array(12).fill(0);
  const expenseCategories = {};
  const accountYearMovement = { Bank: 0, Cash: 0, 'Mobile Money': 0 };

  yearTransactions.forEach(tx => {
    const amt = Number(tx.amount) || 0;
    const monthIndex = getMonthIndexFromDate(tx.date);
    const acc = tx.account || 'Bank';

    if (tx.type === 'income') {
      revenue += amt;
      if (monthIndex !== null) monthlyIncome[monthIndex] += amt;
      accountYearMovement[acc] = (accountYearMovement[acc] || 0) + amt;
    } else if (tx.type === 'expense') {
      expenses += amt;
      if (monthIndex !== null) monthlyExpenses[monthIndex] += amt;
      const cat = tx.category || 'Others';
      expenseCategories[cat] = (expenseCategories[cat] || 0) + amt;
      accountYearMovement[acc] = (accountYearMovement[acc] || 0) - amt;
    }
  });

  const accountBalances = { Bank: 0, Cash: 0, 'Mobile Money': 0 };
  transactions.forEach(tx => {
    if (typeof tx.date === 'string' && tx.date <= yearEnd) {
      const amt = Number(tx.amount) || 0;
      const acc = tx.account || 'Bank';
      if (tx.type === 'income') accountBalances[acc] = (accountBalances[acc] || 0) + amt;
      else if (tx.type === 'expense') accountBalances[acc] = (accountBalances[acc] || 0) - amt;
    }
  });

  const netProfit = revenue - expenses;
  const profitMargin = revenue > 0 ? (netProfit / revenue) * 100 : 0;

  const unpaidInvoices = yearInvoices.filter(inv => inv.status === 'unpaid');
  const outstandingPayments = unpaidInvoices.reduce(
    (sum, inv) => sum + Math.max(0, Number(inv.total || 0) - Number(inv.amount_paid || 0)),
    0
  );

  return {
    year: targetYear,
    transactions: yearTransactions,
    invoices: yearInvoices,
    revenue,
    expenses,
    netProfit,
    profitMargin,
    outstandingPayments,
    unpaidInvoicesCount: unpaidInvoices.length,
    totalInvoicesCount: yearInvoices.length,
    monthlyIncome,
    monthlyExpenses,
    expenseCategories,
    accountBalances,
    accountYearMovement,
    hasData: yearTransactions.length > 0 || yearInvoices.length > 0,
  };
}

function computeReceiptServiceStats({ year, receipts = [], invoices = [], clients = [], services = [] }) {
  const targetYear = Number(year);
  const yearReceipts = receipts.filter(r => getYearFromDate(r.payment_date) === targetYear);

  const invoicesById = new Map(invoices.map(inv => [inv.id, inv]));
  const clientsById = new Map(clients.map(c => [c.id, c]));
  const servicesById = new Map(services.map(s => [s.id, s]));

  // Deduplicate counted invoice items per invoice_id (so partial payments don't double-count a registration or return)
  const receiptsByInvoiceId = new Map();
  const standaloneReceipts = [];
  let totalReceiptsAmount = 0;

  yearReceipts.forEach(receipt => {
    totalReceiptsAmount += Number(receipt.amount) || 0;
    const invId = receipt.invoice_id || receipt.invoice?.id || null;
    if (invId && invoicesById.has(invId)) {
      if (!receiptsByInvoiceId.has(invId)) receiptsByInvoiceId.set(invId, []);
      receiptsByInvoiceId.get(invId).push(receipt);
    } else if (receipt.invoice && Array.isArray(receipt.invoice.items)) {
      if (!invoicesById.has(receipt.invoice.id)) {
        invoicesById.set(receipt.invoice.id, receipt.invoice);
      }
      if (!receiptsByInvoiceId.has(receipt.invoice.id)) receiptsByInvoiceId.set(receipt.invoice.id, []);
      receiptsByInvoiceId.get(receipt.invoice.id).push(receipt);
    } else {
      standaloneReceipts.push(receipt);
    }
  });

  const annualReturns = {
    total: 0,
    businessName: 0,
    limitedCompany: 0,
    ngo: 0,
    unspecified: 0,
    records: [],
  };

  const newRegistrations = {
    total: 0,
    businessName: 0,
    limitedCompany: 0,
    ngo: 0,
    unspecified: 0,
    records: [],
  };

  const otherServicesMap = new Map();
  const otherServices = {
    total: 0,
    postIncorporationTotal: 0,
    otherTotal: 0,
    breakdown: [],
    records: [],
  };

  const incrementEntityCount = (bucket, entityType, qty) => {
    bucket.total += qty;
    if (entityType === 'Business Name') bucket.businessName += qty;
    else if (entityType === 'Limited Company') bucket.limitedCompany += qty;
    else if (entityType === 'NGO') bucket.ngo += qty;
    else bucket.unspecified += qty;
  };

  for (const [invoiceId, invReceipts] of receiptsByInvoiceId.entries()) {
    const invoice = invoicesById.get(invoiceId);
    const client = clientsById.get(invoice.client_id);
    const clientName = client?.name || 'Walk-in / Unknown Client';

    const sortedDates = invReceipts
      .map(r => r.payment_date)
      .filter(Boolean)
      .sort();
    const latestDate = sortedDates[sortedDates.length - 1] || invoice.issue_date || '';
    const receiptNumbers = invReceipts.map(r => r.receipt_number).filter(Boolean);

    const items = Array.isArray(invoice.items) ? invoice.items : [];
    items.forEach(item => {
      const qtyRaw = Number(item.quantity);
      const qty = Number.isFinite(qtyRaw) && qtyRaw > 0 ? qtyRaw : 1;
      const serviceName = servicesById.get(item.service_id)?.name || '';
      const classification = classifyInvoiceItem(item, serviceName);

      if (classification.group === 'annual_returns') {
        incrementEntityCount(annualReturns, classification.entityType, qty);
        annualReturns.records.push({
          id: `${invoiceId}-${item.id || annualReturns.records.length}`,
          invoiceId,
          invoiceNumber: invoice.invoice_number,
          clientName,
          entityType: classification.entityType,
          description: item.description || classification.label,
          quantity: qty,
          date: latestDate,
          receiptNumbers,
        });
      } else if (classification.group === 'new_registration') {
        incrementEntityCount(newRegistrations, classification.entityType, qty);
        newRegistrations.records.push({
          id: `${invoiceId}-${item.id || newRegistrations.records.length}`,
          invoiceId,
          invoiceNumber: invoice.invoice_number,
          clientName,
          entityType: classification.entityType,
          description: item.description || classification.label,
          quantity: qty,
          date: latestDate,
          receiptNumbers,
        });
      } else {
        otherServices.total += qty;
        if (classification.isPostIncorporation) otherServices.postIncorporationTotal += qty;
        else otherServices.otherTotal += qty;

        const key = classification.serviceLabel.toLowerCase();
        const existing = otherServicesMap.get(key) || {
          label: classification.serviceLabel,
          count: 0,
          isPostIncorporation: classification.isPostIncorporation,
        };
        existing.count += qty;
        if (classification.isPostIncorporation) existing.isPostIncorporation = true;
        otherServicesMap.set(key, existing);

        otherServices.records.push({
          id: `${invoiceId}-${item.id || otherServices.records.length}`,
          invoiceId,
          invoiceNumber: invoice.invoice_number,
          clientName,
          label: classification.serviceLabel,
          isPostIncorporation: classification.isPostIncorporation,
          quantity: qty,
          date: latestDate,
          receiptNumbers,
        });
      }
    });
  }

  // Standalone receipts with no linked invoice items
  if (standaloneReceipts.length > 0) {
    standaloneReceipts.forEach(receipt => {
      otherServices.total += 1;
      otherServices.otherTotal += 1;
      const key = 'unlinked receipt';
      const existing = otherServicesMap.get(key) || {
        label: 'Unlinked Receipt',
        count: 0,
        isPostIncorporation: false,
      };
      existing.count += 1;
      otherServicesMap.set(key, existing);
      otherServices.records.push({
        id: receipt.id,
        invoiceId: null,
        invoiceNumber: 'Unlinked',
        clientName: 'Unlinked Receipt',
        label: 'Unlinked Receipt',
        isPostIncorporation: false,
        quantity: 1,
        date: receipt.payment_date || '',
        receiptNumbers: [receipt.receipt_number].filter(Boolean),
      });
    });
  }

  const byDateDesc = (a, b) => String(b.date || '').localeCompare(String(a.date || ''));
  annualReturns.records.sort(byDateDesc);
  newRegistrations.records.sort(byDateDesc);
  otherServices.records.sort(byDateDesc);
  otherServices.breakdown = Array.from(otherServicesMap.values()).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  return {
    year: targetYear,
    totalReceiptsCount: yearReceipts.length,
    totalReceiptsAmount,
    uniqueInvoicesCount: receiptsByInvoiceId.size,
    annualReturns,
    newRegistrations,
    otherServices,
  };
}

module.exports = {
  ENTITY_TYPES,
  POST_INCORPORATION_PRESETS,
  DEFAULT_SUBTYPE_PRICES,
  getYearFromDate,
  getMonthIndexFromDate,
  normalizeEntityType,
  classifyInvoiceItem,
  detectInvoiceItemKind,
  getAvailableDashboardYears,
  getNextInvoiceNumberForYear,
  calculateAnnualReturnsDueDate,
  computeYearFinancials,
  computeReceiptServiceStats,
};
