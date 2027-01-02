const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');
const { Pool } = require('@neondatabase/serverless');
const { toCurrency } = require('./accounting');
const { normalizeNigeriaPhone } = require('./phone');

// Choose DB connection based on environment variables
const hasPg = !!process.env.DATABASE_URL;
let pool = null;

if (hasPg) {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });
}

const FILE_DB_PATH = path.join(process.cwd(), 'db.json');

// Default Seed Data
const DEFAULT_CLIENTS = [
  { id: 'c1', name: 'Lightspeech Consult', email: 'info@lightspeech.com', phone: '2348012345678', address: '12 Lagos Way, Ikeja, Lagos', registration_type: 'Business Name', registration_date: '2024-10-15', annual_returns_due_date: '2026-04-15', annual_returns_status: 'pending' },
  { id: 'c2', name: 'ABC Ventures', email: 'contact@abcventures.com', phone: '2348098765432', address: '45 Port Harcourt Cres, Wuse II, Abuja', registration_type: 'Limited Company', registration_date: '2025-07-01', annual_returns_due_date: '2026-07-01', annual_returns_status: 'pending' },
  { id: 'c3', name: 'Titobiloba Ventures', email: 'tito@titobiloba.com', phone: '2349011223344', address: '78 Ring Road, Ibadan, Oyo', registration_type: 'NGO', registration_date: '2026-01-01', annual_returns_due_date: '2027-01-01', annual_returns_status: 'pending' }
];

const DEFAULT_SERVICES = [
  { id: 's1', name: 'CAC Registration', price: 58000, description: 'Company registration with Corporate Affairs Commission' },
  { id: 's2', name: 'Tax Consultation', price: 25000, description: 'Annual tax filing and planning consultation' },
  { id: 's3', name: 'Business Plan Development', price: 150000, description: 'Complete business plan for grants and loans' },
  { id: 's4', name: 'Financial Audit', price: 85000, description: 'Internal financial auditing and reporting' }
];

// Generate dynamic transactions matching user's requested trends
const DEFAULT_TRANSACTIONS = [
  // Jan 2026
  { id: 't1', type: 'income', category: 'Service Revenue', amount: 250000, date: '2026-01-15', description: 'CAC Registration and Tax consulting', account: 'Bank', client_id: 'c1', service_id: 's1' },
  { id: 't2', type: 'expense', category: 'Transport', amount: 35000, date: '2026-01-18', description: 'Fuel and logistics for client visit', account: 'Cash' },
  { id: 't3', type: 'expense', category: 'Internet', amount: 15000, date: '2026-01-20', description: 'Monthly internet subscription', account: 'Bank' },

  // Feb 2026
  { id: 't4', type: 'income', category: 'Service Revenue', amount: 400000, date: '2026-02-10', description: 'Business Plan Development', account: 'Bank', client_id: 'c2', service_id: 's3' },
  { id: 't5', type: 'expense', category: 'Marketing', amount: 60000, date: '2026-02-14', description: 'Social media ads', account: 'Bank' },
  { id: 't6', type: 'expense', category: 'Transport', amount: 40000, date: '2026-02-18', description: 'Courier and logistics fees', account: 'Cash' },

  // Mar 2026
  { id: 't7', type: 'income', category: 'Service Revenue', amount: 700000, date: '2026-03-05', description: 'Multiple CAC Registrations', account: 'Bank', client_id: 'c3', service_id: 's1' },
  { id: 't8', type: 'expense', category: 'Office Supplies', amount: 25000, date: '2026-03-12', description: 'Stationery and printing papers', account: 'Cash' },
  { id: 't9', type: 'expense', category: 'Internet', amount: 15000, date: '2026-03-20', description: 'Monthly internet subscription', account: 'Bank' },

  // Apr 2026 (High Sales)
  { id: 't10', type: 'income', category: 'Service Revenue', amount: 1200000, date: '2026-04-05', description: 'Consolidated services - CAC & Audit', account: 'Bank', client_id: 'c1', service_id: 's4' },
  { id: 't11', type: 'expense', category: 'Marketing', amount: 100000, date: '2026-04-12', description: 'Google Ads & flyers', account: 'Bank' },
  { id: 't12', type: 'expense', category: 'Transport', amount: 80000, date: '2026-04-15', description: 'Travel logistics to Abuja client', account: 'Bank' },
  
  // Seed massive sales to match the user's specific text: "CAC Registration: 42 Sales, ₦2,450,000 Revenue"
  // Let's spread these out across Jan-May 2026
  ...Array.from({ length: 38 }, (_, i) => ({
    id: `t-cac-${i}`,
    type: 'income',
    category: 'Service Revenue',
    amount: 58000,
    date: `2026-0${Math.floor(i / 8) + 1}-${(i % 25) + 1}`,
    description: `CAC Registration - Batch Client #${i + 4}`,
    account: 'Bank',
    client_id: i % 2 === 0 ? 'c2' : 'c3',
    service_id: 's1'
  })),

  // Some extra expenses to make totals match realistic counts
  { id: 't-exp-1', type: 'expense', category: 'Transport', amount: 125000, date: '2026-04-20', description: 'Logistics and flight transport', account: 'Bank' },
  { id: 't-exp-2', type: 'expense', category: 'Marketing', amount: 95000, date: '2026-04-22', description: 'Brand materials and ads', account: 'Bank' },
  { id: 't-exp-3', type: 'expense', category: 'Internet', amount: 35000, date: '2026-04-25', description: 'Router installation', account: 'Bank' }
];

const DEFAULT_INVOICES = [
  { id: 'inv1', invoice_number: 'TCL-2026-001', client_id: 'c1', issue_date: '2026-04-01', due_date: '2026-04-15', status: 'paid', discount: 5000, tax: 7.5, total: 60250, amount_paid: 60250, bank_details: 'Sterling Bank - 0011223344', notes: 'Thank you for your business!' },
  { id: 'inv2', invoice_number: 'TCL-2026-002', client_id: 'c2', issue_date: '2026-04-10', due_date: '2026-04-24', status: 'paid', discount: 0, tax: 7.5, total: 161250, amount_paid: 161250, bank_details: 'Sterling Bank - 0011223344', notes: 'Due upon receipt' },
  { id: 'inv3', invoice_number: 'TCL-2026-003', client_id: 'c3', issue_date: '2026-04-28', due_date: '2026-05-15', status: 'unpaid', discount: 0, tax: 0, total: 450000, amount_paid: 0, bank_details: 'Sterling Bank - 0011223344', notes: 'Outstanding balance for Business Plan & Consult' }
];

const DEFAULT_INVOICE_ITEMS = [
  { id: 'ii1', invoice_id: 'inv1', service_id: 's1', description: 'CAC Registration with Certificate', quantity: 1, unit_price: 58000, amount: 58000 },
  { id: 'ii2', invoice_id: 'inv2', service_id: 's3', description: 'Business Plan Development (Grant focused)', quantity: 1, unit_price: 150000, amount: 150000 },
  { id: 'ii3', invoice_id: 'inv3', service_id: 's3', description: 'Corporate Business Plan Suite', quantity: 3, unit_price: 150000, amount: 450000 }
];

const DEFAULT_RECEIPTS = [
  { id: 'r1', receipt_number: 'RCT-2026-001', invoice_id: 'inv1', payment_date: '2026-04-12', amount: 60250, payment_method: 'Bank Transfer' },
  { id: 'r2', receipt_number: 'RCT-2026-002', invoice_id: 'inv2', payment_date: '2026-04-14', amount: 161250, payment_method: 'Bank Transfer' }
];

const DEFAULT_SETTINGS = {
  theme: 'dark',
  senderEmail: 'titobilobaconsultslimited@gmail.com',
  companyName: 'Titobiloba Consults Limited',
  companyAddress: '78, Aina Road, Agiliti, Mile 12, Kosofe, Lagos State, Nigeria.',
  companyPhone: '2347012660971',
  bankDetails: 'Access Bank - Titobiloba Consults Ltd - 0123456789'
};

// HELPER: Read file DB
function readFileDb() {
  if (!fs.existsSync(FILE_DB_PATH)) {
    const initialDb = {
      clients: DEFAULT_CLIENTS,
      services: DEFAULT_SERVICES,
      transactions: DEFAULT_TRANSACTIONS,
      invoices: DEFAULT_INVOICES,
      invoice_items: DEFAULT_INVOICE_ITEMS,
      receipts: DEFAULT_RECEIPTS,
      client_birthdays: [],
      push_subscriptions: [],
      push_notification_events: [],
      scheduled_email_events: [],
      settings: DEFAULT_SETTINGS
    };
    writeFileDb(initialDb);
    return initialDb;
  }
  try {
    const data = JSON.parse(fs.readFileSync(FILE_DB_PATH, 'utf-8'));
    if (data.settings) {
      let migrated = false;
      for (const key of ['smtpHost', 'smtpPort', 'smtpUser', 'smtpPass', 'smtpSecure']) {
        if (Object.hasOwn(data.settings, key)) {
          delete data.settings[key];
          migrated = true;
        }
      }
      if (migrated) writeFileDb(data);
    }
    if (Array.isArray(data.invoices)) {
      let migrated = false;
      data.invoices = data.invoices.map(invoice => {
        if (invoice.status === 'paid' && Number(invoice.amount_paid || 0) === 0 && Number(invoice.total) > 0) {
          migrated = true;
          return { ...invoice, amount_paid: Number(invoice.total) };
        }
        return invoice;
      });
      if (migrated) writeFileDb(data);
    }
    if (Array.isArray(data.clients)) {
      let migrated = false;
      data.clients = data.clients.map(client => {
        const phone = normalizeNigeriaPhone(client.phone);
        if (phone !== (client.phone || '')) migrated = true;
        return { ...client, phone };
      });
      if (migrated) writeFileDb(data);
    }
    let pushDataMigrated = false;
    if (!Array.isArray(data.push_subscriptions)) {
      data.push_subscriptions = [];
      pushDataMigrated = true;
    }
    if (!Array.isArray(data.push_notification_events)) {
      data.push_notification_events = [];
      pushDataMigrated = true;
    }
    if (!Array.isArray(data.client_birthdays)) {
      data.client_birthdays = [];
      pushDataMigrated = true;
    }
    if (!Array.isArray(data.scheduled_email_events)) {
      data.scheduled_email_events = [];
      pushDataMigrated = true;
    }
    if (pushDataMigrated) writeFileDb(data);
    return data;
  } catch (error) {
    throw new Error(`Unable to read the local database at ${FILE_DB_PATH}. The file was left unchanged.`, { cause: error });
  }
}

// HELPER: Write file DB
function writeFileDb(data) {
  const temporaryPath = `${FILE_DB_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(temporaryPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(temporaryPath, FILE_DB_PATH);
}

function createReceiptNumber(invoiceNumber) {
  const safeInvoiceNumber = String(invoiceNumber).replace(/[^A-Za-z0-9-]/g, '-');
  return `RCT-${safeInvoiceNumber}-${Date.now()}-${randomUUID().slice(0, 8)}`;
}

// SQL Queries for Tables Creation in Postgres
const CREATE_TABLES_SQL = `
  CREATE TABLE IF NOT EXISTS clients (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS client_birthdays (
    id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    person_name TEXT NOT NULL,
    role TEXT NOT NULL,
    birth_month INTEGER NOT NULL CHECK (birth_month BETWEEN 1 AND 12),
    birth_year INTEGER NOT NULL CHECK (birth_year BETWEEN 1900 AND 2100),
    email TEXT,
    phone TEXT,
    source_document TEXT,
    wished_year INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS services (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    price NUMERIC DEFAULT 0,
    description TEXT
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    category TEXT NOT NULL,
    amount NUMERIC NOT NULL,
    date TEXT NOT NULL,
    description TEXT,
    account TEXT NOT NULL,
    client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
    service_id TEXT REFERENCES services(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY,
    invoice_number TEXT UNIQUE NOT NULL,
    client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
    issue_date TEXT NOT NULL,
    due_date TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('paid', 'unpaid', 'overdue')),
    discount NUMERIC DEFAULT 0,
    tax NUMERIC DEFAULT 0,
    total NUMERIC NOT NULL,
    bank_details TEXT,
    notes TEXT,
    amount_paid NUMERIC DEFAULT 0,
    cost_price NUMERIC DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS invoice_items (
    id TEXT PRIMARY KEY,
    invoice_id TEXT REFERENCES invoices(id) ON DELETE CASCADE,
    service_id TEXT REFERENCES services(id) ON DELETE SET NULL,
    description TEXT,
    quantity NUMERIC NOT NULL DEFAULT 1,
    unit_price NUMERIC NOT NULL,
    amount NUMERIC NOT NULL,
    subtype TEXT,
    cost_price NUMERIC DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS receipts (
    id TEXT PRIMARY KEY,
    receipt_number TEXT UNIQUE NOT NULL,
    invoice_id TEXT REFERENCES invoices(id) ON DELETE SET NULL,
    payment_date TEXT NOT NULL,
    amount NUMERIC NOT NULL,
    payment_method TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS settings (
    id VARCHAR(50) PRIMARY KEY,
    theme TEXT DEFAULT 'dark',
    smtp_host TEXT,
    smtp_port TEXT,
    smtp_user TEXT,
    smtp_pass TEXT,
    smtp_secure TEXT,
    sender_email TEXT,
    company_name TEXT,
    company_address TEXT,
    company_phone TEXT,
    bank_details TEXT
  );

  CREATE TABLE IF NOT EXISTS push_subscriptions (
    endpoint TEXT PRIMARY KEY,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS push_notification_events (
    event_key TEXT PRIMARY KEY,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS scheduled_email_events (
    event_key TEXT PRIMARY KEY,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
`;

// Self-healing function for Postgres initialization
async function initPgDb() {
  if (!hasPg) return;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Serialize schema setup across concurrent serverless cold starts.
    await client.query('SELECT pg_advisory_xact_lock($1::bigint)', [731204162]);
    // Run creation scripts
    await client.query(CREATE_TABLES_SQL);

    // Apply migrations for new columns
    await client.query(`
      ALTER TABLE invoices ADD COLUMN IF NOT EXISTS amount_paid NUMERIC DEFAULT 0;
      ALTER TABLE invoices ADD COLUMN IF NOT EXISTS cost_price NUMERIC DEFAULT 0;
      ALTER TABLE invoice_items ADD COLUMN IF NOT EXISTS subtype TEXT;
      ALTER TABLE invoice_items ADD COLUMN IF NOT EXISTS cost_price NUMERIC DEFAULT 0;
      ALTER TABLE clients ADD COLUMN IF NOT EXISTS registration_type TEXT;
      ALTER TABLE clients ADD COLUMN IF NOT EXISTS registration_number TEXT;
      ALTER TABLE clients ADD COLUMN IF NOT EXISTS registration_date TEXT;
      ALTER TABLE clients ADD COLUMN IF NOT EXISTS director_name TEXT;
      ALTER TABLE clients ADD COLUMN IF NOT EXISTS annual_returns_due_date TEXT;
      ALTER TABLE clients ADD COLUMN IF NOT EXISTS annual_returns_status TEXT DEFAULT 'pending';
      ALTER TABLE clients ADD COLUMN IF NOT EXISTS birthday TEXT;
      ALTER TABLE clients ADD COLUMN IF NOT EXISTS birthday_wished BOOLEAN DEFAULT FALSE;
    `);
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS client_birthdays_person_unique
      ON client_birthdays (client_id, lower(trim(person_name)), birth_month, birth_year)
    `);
    await client.query(`
      UPDATE invoices
      SET amount_paid = total
      WHERE status = 'paid' AND COALESCE(amount_paid, 0) = 0 AND total > 0
    `);
    const clientsWithPhones = await client.query("SELECT id, phone FROM clients WHERE phone IS NOT NULL AND phone <> ''");
    for (const clientRow of clientsWithPhones.rows) {
      const phone = normalizeNigeriaPhone(clientRow.phone);
      if (phone !== clientRow.phone) {
        await client.query('UPDATE clients SET phone = $1 WHERE id = $2', [phone, clientRow.id]);
      }
    }

    // Sync current company details in settings
    await client.query(`
      UPDATE settings
      SET smtp_host = NULL,
          smtp_port = NULL,
          smtp_user = NULL,
          smtp_pass = NULL,
          smtp_secure = NULL
      WHERE id = 'main'
    `);

    // Check if empty and seed
    const checkClients = await client.query('SELECT COUNT(*) FROM clients');
    if (parseInt(checkClients.rows[0].count) === 0) {
      console.log('Seeding initial PostgreSQL database tables...');
      
      // Seed clients
      for (const c of DEFAULT_CLIENTS) {
        await client.query('INSERT INTO clients (id, name, email, phone, address, registration_type, registration_date, annual_returns_due_date, annual_returns_status) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)', 
          [c.id, c.name, c.email, normalizeNigeriaPhone(c.phone), c.address, c.registration_type, c.registration_date, c.annual_returns_due_date, c.annual_returns_status]);
      }
      
      // Seed services
      for (const s of DEFAULT_SERVICES) {
        await client.query('INSERT INTO services (id, name, price, description) VALUES ($1, $2, $3, $4)', [s.id, s.name, s.price, s.description]);
      }
      
      // Seed transactions
      for (const t of DEFAULT_TRANSACTIONS) {
        await client.query('INSERT INTO transactions (id, type, category, amount, date, description, account, client_id, service_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)', 
          [t.id, t.type, t.category, t.amount, t.date, t.description, t.account, t.client_id || null, t.service_id || null]);
      }

      // Seed invoices
      for (const inv of DEFAULT_INVOICES) {
        await client.query('INSERT INTO invoices (id, invoice_number, client_id, issue_date, due_date, status, discount, tax, total, bank_details, notes, amount_paid) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)',
          [inv.id, inv.invoice_number, inv.client_id, inv.issue_date, inv.due_date, inv.status, inv.discount, inv.tax, inv.total, inv.bank_details, inv.notes, inv.amount_paid]);
      }

      // Seed invoice items
      for (const item of DEFAULT_INVOICE_ITEMS) {
        await client.query('INSERT INTO invoice_items (id, invoice_id, service_id, description, quantity, unit_price, amount) VALUES ($1, $2, $3, $4, $5, $6, $7)',
          [item.id, item.invoice_id, item.service_id, item.description, item.quantity, item.unit_price, item.amount]);
      }

      // Seed receipts
      for (const r of DEFAULT_RECEIPTS) {
        await client.query('INSERT INTO receipts (id, receipt_number, invoice_id, payment_date, amount, payment_method) VALUES ($1, $2, $3, $4, $5, $6)',
          [r.id, r.receipt_number, r.invoice_id, r.payment_date, r.amount, r.payment_method]);
      }

      // Seed settings
      const s = DEFAULT_SETTINGS;
      await client.query('INSERT INTO settings (id, theme, sender_email, company_name, company_address, company_phone, bank_details) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        ['main', s.theme, s.senderEmail, s.companyName, s.companyAddress, s.companyPhone, s.bankDetails]);
    }
    await client.query('COMMIT');
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      console.error('Unable to roll back PostgreSQL initialization:', rollbackError);
    }
    console.error('Error initializing PostgreSQL tables:', error);
    throw error;
  } finally {
    client.release();
  }
}

let initializationPromise = Promise.resolve();
if (hasPg) {
  initializationPromise = initPgDb();
  initializationPromise.catch(() => {});
} else {
  readFileDb();
}

// EXPORTED DATA ACCESS METHODS
const dataAccess = {
  dbType: hasPg ? 'PostgreSQL' : 'Local File',

  // --- CLIENTS ---
  async getClients() {
    if (hasPg) {
      const res = await pool.query('SELECT * FROM clients ORDER BY name ASC');
      return res.rows;
    } else {
      const db = readFileDb();
      return db.clients.sort((a, b) => a.name.localeCompare(b.name));
    }
  },

  async addClient(client) {
    const id = 'c_' + Date.now() + '_' + randomUUID().slice(0, 6);
    const newClient = { 
      id, 
      name: client.name,
      director_name: client.director_name || '',
      email: client.email || '',
      phone: normalizeNigeriaPhone(client.phone),
      address: client.address || '',
      registration_type: client.registration_type || null,
      registration_number: client.registration_number || '',
      registration_date: client.registration_date || null,
      annual_returns_due_date: client.annual_returns_due_date || null,
      annual_returns_status: client.annual_returns_status || 'pending',
      birthday: client.birthday || null,
      birthday_wished: false
    };
    if (hasPg) {
      await pool.query('INSERT INTO clients (id, name, director_name, email, phone, address, registration_type, registration_number, registration_date, annual_returns_due_date, annual_returns_status, birthday, birthday_wished) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)', 
        [newClient.id, newClient.name, newClient.director_name, newClient.email, newClient.phone, newClient.address, newClient.registration_type, newClient.registration_number, newClient.registration_date, newClient.annual_returns_due_date, newClient.annual_returns_status, newClient.birthday, newClient.birthday_wished]);
      return newClient;
    } else {
      const db = readFileDb();
      db.clients.push(newClient);
      writeFileDb(db);
      return newClient;
    }
  },

  async updateClient(id, client) {
    if (hasPg) {
      await pool.query(
        'UPDATE clients SET name = $1, director_name = $2, email = $3, phone = $4, address = $5, registration_type = $6, registration_number = $7, registration_date = $8, annual_returns_due_date = $9, annual_returns_status = $10, birthday = $11, birthday_wished = $12 WHERE id = $13',
        [client.name, client.director_name || '', client.email, client.phone, client.address, client.registration_type, client.registration_number || '', client.registration_date, client.annual_returns_due_date, client.annual_returns_status, client.birthday || null, client.birthday_wished || false, id]
      );
      return { id, ...client };
    } else {
      const db = readFileDb();
      const idx = db.clients.findIndex(c => c.id === id);
      if (idx !== -1) {
        db.clients[idx] = { ...db.clients[idx], ...client };
        writeFileDb(db);
        return db.clients[idx];
      }
      return null;
    }
  },

  async deleteClient(id) {
    if (hasPg) {
      await pool.query('DELETE FROM clients WHERE id = $1', [id]);
    } else {
      const db = readFileDb();
      db.clients = db.clients.filter(c => c.id !== id);
      db.client_birthdays = db.client_birthdays.filter(birthday => birthday.client_id !== id);
      // Clean transactions reference
      db.transactions = db.transactions.map(t => t.client_id === id ? { ...t, client_id: null } : t);
      // Clean invoices reference
      db.invoices = db.invoices.map(inv => inv.client_id === id ? { ...inv, client_id: null } : inv);
      writeFileDb(db);
    }
    return true;
  },

  async getBirthdayContacts() {
    if (hasPg) {
      const result = await pool.query(`
        SELECT birthdays.*, clients.name AS client_name, clients.email AS client_email,
          clients.phone AS client_phone
        FROM client_birthdays AS birthdays
        JOIN clients ON clients.id = birthdays.client_id
        ORDER BY birthdays.birth_month, birthdays.birth_year, birthdays.person_name
      `);
      return result.rows;
    }

    const data = readFileDb();
    const clientsById = new Map(data.clients.map(client => [client.id, client]));
    return data.client_birthdays
      .filter(birthday => clientsById.has(birthday.client_id))
      .map(birthday => {
        const client = clientsById.get(birthday.client_id);
        return {
          ...birthday,
          client_name: client.name,
          client_email: client.email,
          client_phone: client.phone,
        };
      })
      .sort((a, b) => a.birth_month - b.birth_month ||
        a.birth_year - b.birth_year ||
        a.person_name.localeCompare(b.person_name));
  },

  async addBirthdayContact(contact) {
    const birthday = {
      id: `bday_${randomUUID()}`,
      client_id: contact.client_id,
      person_name: contact.person_name.trim(),
      role: contact.role,
      birth_month: Number(contact.birth_month),
      birth_year: Number(contact.birth_year),
      email: contact.email || '',
      phone: normalizeNigeriaPhone(contact.phone),
      source_document: contact.source_document || '',
      wished_year: null,
    };

    if (hasPg) {
      try {
        const result = await pool.query(
          `INSERT INTO client_birthdays
           (id, client_id, person_name, role, birth_month, birth_year, email, phone, source_document, wished_year)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           RETURNING *`,
          [birthday.id, birthday.client_id, birthday.person_name, birthday.role,
            birthday.birth_month, birthday.birth_year, birthday.email, birthday.phone,
            birthday.source_document, birthday.wished_year]
        );
        return result.rows[0];
      } catch (error) {
        if (error.code === '23505') {
          const duplicateError = new Error('This person’s birthday is already recorded for this client.');
          duplicateError.code = 'BIRTHDAY_CONTACT_EXISTS';
          throw duplicateError;
        }
        throw error;
      }
    }

    const data = readFileDb();
    const exists = data.client_birthdays.some(existing =>
      existing.client_id === birthday.client_id &&
      existing.person_name.trim().toLocaleLowerCase() === birthday.person_name.toLocaleLowerCase() &&
      existing.birth_month === birthday.birth_month &&
      existing.birth_year === birthday.birth_year
    );
    if (exists) {
      const duplicateError = new Error('This person’s birthday is already recorded for this client.');
      duplicateError.code = 'BIRTHDAY_CONTACT_EXISTS';
      throw duplicateError;
    }

    data.client_birthdays.push(birthday);
    writeFileDb(data);
    return birthday;
  },

  async updateBirthdayContact(id, updates) {
    if (hasPg) {
      const result = await pool.query(
        'UPDATE client_birthdays SET wished_year = $1 WHERE id = $2 RETURNING *',
        [updates.wished_year, id]
      );
      return result.rows[0] || null;
    }

    const data = readFileDb();
    const birthday = data.client_birthdays.find(item => item.id === id);
    if (!birthday) return null;
    birthday.wished_year = updates.wished_year;
    writeFileDb(data);
    return birthday;
  },

  async deleteBirthdayContact(id) {
    if (hasPg) {
      await pool.query('DELETE FROM client_birthdays WHERE id = $1', [id]);
      return;
    }

    const data = readFileDb();
    data.client_birthdays = data.client_birthdays.filter(item => item.id !== id);
    writeFileDb(data);
  },

  // --- SERVICES ---
  async getServices() {
    if (hasPg) {
      const res = await pool.query('SELECT * FROM services ORDER BY name ASC');
      return res.rows;
    } else {
      const db = readFileDb();
      return db.services.sort((a, b) => a.name.localeCompare(b.name));
    }
  },

  async addService(service) {
    const id = 's_' + Date.now();
    const newService = { id, ...service };
    if (hasPg) {
      await pool.query('INSERT INTO services (id, name, price, description) VALUES ($1, $2, $3, $4)', 
        [newService.id, newService.name, newService.price, newService.description]);
      return newService;
    } else {
      const db = readFileDb();
      db.services.push(newService);
      writeFileDb(db);
      return newService;
    }
  },

  async updateService(id, service) {
    if (hasPg) {
      await pool.query('UPDATE services SET name = $1, price = $2, description = $3 WHERE id = $4',
        [service.name, service.price, service.description, id]);
      return { id, ...service };
    } else {
      const db = readFileDb();
      const idx = db.services.findIndex(s => s.id === id);
      if (idx !== -1) {
        db.services[idx] = { ...db.services[idx], ...service };
        writeFileDb(db);
        return db.services[idx];
      }
      return null;
    }
  },

  async deleteService(id) {
    if (hasPg) {
      await pool.query('DELETE FROM services WHERE id = $1', [id]);
    } else {
      const db = readFileDb();
      db.services = db.services.filter(s => s.id !== id);
      writeFileDb(db);
    }
    return true;
  },

  // --- TRANSACTIONS ---
  async getTransactions() {
    if (hasPg) {
      const res = await pool.query('SELECT * FROM transactions ORDER BY date DESC, created_at DESC');
      return res.rows;
    } else {
      const db = readFileDb();
      return db.transactions.sort((a, b) => b.date.localeCompare(a.date));
    }
  },

  async addTransaction(tx) {
    const id = 't_' + Date.now();
    const newTx = { id, ...tx };
    if (hasPg) {
      await pool.query('INSERT INTO transactions (id, type, category, amount, date, description, account, client_id, service_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)', 
        [newTx.id, newTx.type, newTx.category, newTx.amount, newTx.date, newTx.description || '', newTx.account, newTx.client_id || null, newTx.service_id || null]);
      return newTx;
    } else {
      const db = readFileDb();
      db.transactions.unshift(newTx);
      writeFileDb(db);
      return newTx;
    }
  },

  async deleteTransaction(id) {
    if (hasPg) {
      await pool.query('DELETE FROM transactions WHERE id = $1', [id]);
    } else {
      const db = readFileDb();
      db.transactions = db.transactions.filter(t => t.id !== id);
      writeFileDb(db);
    }
    return true;
  },

  // --- INVOICES & ITEMS ---
  async getInvoices() {
    if (hasPg) {
      const invoicesRes = await pool.query('SELECT * FROM invoices ORDER BY invoice_number DESC');
      const itemsRes = await pool.query('SELECT * FROM invoice_items');
      const invoices = invoicesRes.rows;
      const items = itemsRes.rows;
      
      return invoices.map(inv => ({
        ...inv,
        items: items.filter(item => item.invoice_id === inv.id)
      }));
    } else {
      const db = readFileDb();
      return db.invoices.map(inv => ({
        ...inv,
        items: db.invoice_items.filter(item => item.invoice_id === inv.id)
      })).sort((a, b) => b.invoice_number.localeCompare(a.invoice_number));
    }
  },

  async updateInvoice(invoice, items) {
    const updateInvoiceRecord = (existing, nextItems, db) => {
      const amountPaid = Number(existing.amount_paid || 0);
      if (invoice.total < amountPaid) {
        const error = new Error(`The invoice total cannot be less than the amount already paid (${amountPaid}).`);
        error.code = 'INVALID_INVOICE';
        throw error;
      }

      const updatedInvoice = {
        ...existing,
        client_id: invoice.client_id,
        issue_date: invoice.issue_date,
        due_date: invoice.due_date,
        discount: invoice.discount,
        tax: invoice.tax,
        total: invoice.total,
        status: amountPaid >= invoice.total ? 'paid' : 'unpaid',
        bank_details: invoice.bank_details,
        notes: invoice.notes,
        cost_price: invoice.cost_price,
      };
      const updatedItems = nextItems.map(item => ({
        id: `ii_${randomUUID()}`,
        invoice_id: existing.id,
        ...item,
      }));

      if (db) {
        db.invoices = db.invoices.map(item => item.id === existing.id ? updatedInvoice : item);
        db.invoice_items = db.invoice_items.filter(item => item.invoice_id !== existing.id);
        db.invoice_items.push(...updatedItems);

        const paymentDescription = `Payment for Invoice ${existing.invoice_number}`;
        db.transactions = db.transactions.map(transaction =>
          transaction.type === 'income' && transaction.description === paymentDescription
            ? { ...transaction, client_id: invoice.client_id }
            : transaction
        );

        const costDescription = `Fulfillment Cost for Invoice ${existing.invoice_number}`;
        const costIndex = db.transactions.findIndex(transaction =>
          transaction.type === 'expense' && transaction.description === costDescription
        );
        if (invoice.cost_price > 0) {
          const costTransaction = {
            type: 'expense',
            category: 'Direct Service Cost',
            amount: invoice.cost_price,
            date: invoice.issue_date,
            description: costDescription,
            account: 'Bank',
            client_id: invoice.client_id,
            service_id: null,
          };
          if (costIndex === -1) db.transactions.unshift({ id: `t_${randomUUID()}`, ...costTransaction });
          else db.transactions[costIndex] = { ...db.transactions[costIndex], ...costTransaction };
        } else if (costIndex !== -1) {
          db.transactions.splice(costIndex, 1);
        }
      }

      return { ...updatedInvoice, items: updatedItems };
    };

    if (hasPg) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await client.query('SELECT * FROM invoices WHERE id = $1 FOR UPDATE', [invoice.id]);
        if (result.rows.length === 0) {
          const error = new Error('Invoice not found.');
          error.code = 'INVOICE_NOT_FOUND';
          throw error;
        }
        const existing = result.rows[0];
        const updated = updateInvoiceRecord(existing, items);
        await client.query(
          'UPDATE invoices SET client_id = $1, issue_date = $2, due_date = $3, status = $4, discount = $5, tax = $6, total = $7, bank_details = $8, notes = $9, cost_price = $10 WHERE id = $11',
          [updated.client_id, updated.issue_date, updated.due_date, updated.status, updated.discount, updated.tax, updated.total, updated.bank_details, updated.notes, updated.cost_price, updated.id]
        );
        await client.query('DELETE FROM invoice_items WHERE invoice_id = $1', [updated.id]);
        for (const item of updated.items) {
          await client.query(
            'INSERT INTO invoice_items (id, invoice_id, service_id, description, quantity, unit_price, amount, subtype, cost_price) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
            [item.id, item.invoice_id, item.service_id || null, item.description, item.quantity, item.unit_price, item.amount, item.subtype || null, item.cost_price || 0]
          );
        }

        const paymentDescription = `Payment for Invoice ${existing.invoice_number}`;
        await client.query(
          'UPDATE transactions SET client_id = $1 WHERE type = $2 AND description = $3',
          [updated.client_id, 'income', paymentDescription]
        );
        const costDescription = `Fulfillment Cost for Invoice ${existing.invoice_number}`;
        if (updated.cost_price > 0) {
          const costResult = await client.query(
            'UPDATE transactions SET amount = $1, date = $2, client_id = $3 WHERE type = $4 AND description = $5 RETURNING id',
            [updated.cost_price, updated.issue_date, updated.client_id, 'expense', costDescription]
          );
          if (costResult.rows.length === 0) {
            await client.query(
              'INSERT INTO transactions (id, type, category, amount, date, description, account, client_id, service_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
              [`t_${randomUUID()}`, 'expense', 'Direct Service Cost', updated.cost_price, updated.issue_date, costDescription, 'Bank', updated.client_id, null]
            );
          }
        } else {
          await client.query(
            'DELETE FROM transactions WHERE type = $1 AND category = $2 AND description = $3',
            ['expense', 'Direct Service Cost', costDescription]
          );
        }
        await client.query('COMMIT');
        return updated;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }

    const db = readFileDb();
    const existing = db.invoices.find(item => item.id === invoice.id);
    if (!existing) {
      const error = new Error('Invoice not found.');
      error.code = 'INVOICE_NOT_FOUND';
      throw error;
    }
    const updated = updateInvoiceRecord(existing, items, db);
    writeFileDb(db);
    return updated;
  },

  async addInvoice(invoice, items, initialPayment = {}, options = {}) {
    const id = `inv_${randomUUID()}`;
    let createdClient = null;
    if (options.newClient && options.newClient.name) {
      createdClient = {
        id: 'c_' + Date.now() + '_' + randomUUID().slice(0, 6),
        name: String(options.newClient.name).trim(),
        director_name: String(options.newClient.director_name || '').trim(),
        email: String(options.newClient.email || '').trim(),
        phone: normalizeNigeriaPhone(options.newClient.phone),
        address: String(options.newClient.address || '').trim(),
        registration_type: options.newClient.registration_type || null,
        registration_number: String(options.newClient.registration_number || '').trim(),
        registration_date: options.newClient.registration_date || null,
        annual_returns_due_date: options.newClient.annual_returns_due_date || null,
        annual_returns_status: options.newClient.annual_returns_status || 'pending',
        birthday: options.newClient.birthday || null,
        birthday_wished: false,
      };
    }

    const newInvoice = { id, ...invoice, client_id: createdClient ? createdClient.id : (invoice.client_id || null) };
    const amountPaid = Number(newInvoice.amount_paid || 0);
    const costPrice = Number(newInvoice.cost_price || 0);
    const initialReceipt = amountPaid > 0 ? {
      id: `r_${randomUUID()}`,
      receipt_number: createReceiptNumber(newInvoice.invoice_number),
      invoice_id: newInvoice.id,
      payment_date: initialPayment.paymentDate || newInvoice.issue_date,
      amount: amountPaid,
      payment_method: initialPayment.paymentMethod || 'Bank Transfer',
    } : null;
    const initialPaymentTransaction = amountPaid > 0 ? {
      id: `t_${randomUUID()}`,
      type: 'income',
      category: 'Service Revenue',
      amount: amountPaid,
      date: initialPayment.paymentDate || newInvoice.issue_date,
      description: `Payment for Invoice ${newInvoice.invoice_number}`,
      account: initialPayment.account || 'Bank',
      client_id: newInvoice.client_id || null,
      service_id: null,
    } : null;
    const costTransaction = costPrice > 0 ? {
      id: `t_${randomUUID()}`,
      type: 'expense',
      category: 'Direct Service Cost',
      amount: costPrice,
      date: newInvoice.issue_date,
      description: `Fulfillment Cost for Invoice ${newInvoice.invoice_number}`,
      account: 'Bank',
      client_id: newInvoice.client_id || null,
      service_id: null,
    } : null;
    
    if (hasPg) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        if (createdClient) {
          await client.query(
            'INSERT INTO clients (id, name, director_name, email, phone, address, registration_type, registration_number, registration_date, annual_returns_due_date, annual_returns_status, birthday, birthday_wished) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)',
            [createdClient.id, createdClient.name, createdClient.director_name, createdClient.email, createdClient.phone, createdClient.address, createdClient.registration_type, createdClient.registration_number, createdClient.registration_date, createdClient.annual_returns_due_date, createdClient.annual_returns_status, createdClient.birthday, createdClient.birthday_wished]
          );
        }
        await client.query('INSERT INTO invoices (id, invoice_number, client_id, issue_date, due_date, status, discount, tax, total, bank_details, notes, amount_paid, cost_price) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)',
          [newInvoice.id, newInvoice.invoice_number, newInvoice.client_id, newInvoice.issue_date, newInvoice.due_date, newInvoice.status, newInvoice.discount, newInvoice.tax, newInvoice.total, newInvoice.bank_details, newInvoice.notes, newInvoice.amount_paid || 0, newInvoice.cost_price || 0]);
        
        const insertedItems = [];
        for (const item of items) {
          const item_id = `ii_${randomUUID()}`;
          const newItem = { id: item_id, invoice_id: newInvoice.id, ...item };
          await client.query('INSERT INTO invoice_items (id, invoice_id, service_id, description, quantity, unit_price, amount, subtype, cost_price) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
            [newItem.id, newItem.invoice_id, newItem.service_id || null, newItem.description, newItem.quantity, newItem.unit_price, newItem.amount, newItem.subtype || null, newItem.cost_price || 0]);
          insertedItems.push(newItem);
        }
        if (initialReceipt) {
          await client.query(
            'INSERT INTO receipts (id, receipt_number, invoice_id, payment_date, amount, payment_method) VALUES ($1, $2, $3, $4, $5, $6)',
            [initialReceipt.id, initialReceipt.receipt_number, initialReceipt.invoice_id, initialReceipt.payment_date, initialReceipt.amount, initialReceipt.payment_method]
          );
        }
        for (const tx of [initialPaymentTransaction, costTransaction].filter(Boolean)) {
          await client.query(
            'INSERT INTO transactions (id, type, category, amount, date, description, account, client_id, service_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
            [tx.id, tx.type, tx.category, tx.amount, tx.date, tx.description, tx.account, tx.client_id, tx.service_id]
          );
        }
        await client.query('COMMIT');
        const result = { ...newInvoice, items: insertedItems };
        if (options.includeCreated) {
          result.client = createdClient;
          result.receipt = initialReceipt;
        }
        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } else {
      const db = readFileDb();
      if (db.invoices.some(invoice => invoice.invoice_number === newInvoice.invoice_number)) {
        const error = new Error('That invoice number is already in use.');
        error.code = 'INVOICE_NUMBER_TAKEN';
        throw error;
      }
      if (createdClient) {
        db.clients.push(createdClient);
      }
      db.invoices.unshift(newInvoice);
      const insertedItems = items.map(item => {
        const item_id = `ii_${randomUUID()}`;
        const newItem = { id: item_id, invoice_id: newInvoice.id, ...item };
        db.invoice_items.push(newItem);
        return newItem;
      });
      if (initialReceipt) db.receipts.unshift(initialReceipt);
      if (initialPaymentTransaction) db.transactions.unshift(initialPaymentTransaction);
      if (costTransaction) db.transactions.unshift(costTransaction);
      writeFileDb(db);
      const result = { ...newInvoice, items: insertedItems };
      if (options.includeCreated) {
        result.client = createdClient;
        result.receipt = initialReceipt;
      }
      return result;
    }
  },

  async recordInvoicePayment({ invoiceId, amount, paymentDate, paymentMethod, account }) {
    const createPaymentRecords = (invoice, paymentAmount) => {
      paymentAmount = toCurrency(paymentAmount);
      const previouslyPaid = Number(invoice.amount_paid || 0);
      const total = Number(invoice.total);
      const paidAmount = invoice.status === 'paid' ? Math.max(previouslyPaid, total) : previouslyPaid;
      const balance = total - paidAmount;

      if (invoice.status === 'paid' || balance <= 0) {
        const error = new Error('This invoice is already fully paid.');
        error.code = 'INVOICE_ALREADY_PAID';
        throw error;
      }
      if (!Number.isFinite(paymentAmount) || paymentAmount <= 0 || paymentAmount > balance) {
        const error = new Error('Payment must be positive and no greater than the remaining invoice balance.');
        error.code = 'INVALID_PAYMENT';
        throw error;
      }

      const newAmountPaid = Math.round((paidAmount + paymentAmount) * 100) / 100;
      const newStatus = newAmountPaid >= total ? 'paid' : 'unpaid';
      const receipt = {
        id: `r_${randomUUID()}`,
        receipt_number: createReceiptNumber(invoice.invoice_number),
        invoice_id: invoice.id,
        payment_date: paymentDate,
        amount: paymentAmount,
        payment_method: paymentMethod,
      };
      const transaction = {
        id: `t_${randomUUID()}`,
        type: 'income',
        category: 'Service Revenue',
        amount: paymentAmount,
        date: paymentDate,
        description: `Payment for Invoice ${invoice.invoice_number}`,
        account,
        client_id: invoice.client_id || null,
        service_id: null,
      };
      return {
        paidAmount,
        newAmountPaid,
        newStatus,
        receipt,
        transaction,
        invoice: { ...invoice, amount_paid: newAmountPaid, status: newStatus },
      };
    };

    if (hasPg) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await client.query('SELECT * FROM invoices WHERE id = $1 FOR UPDATE', [invoiceId]);
        if (result.rows.length === 0) {
          const error = new Error('Invoice not found.');
          error.code = 'INVOICE_NOT_FOUND';
          throw error;
        }
        const invoice = result.rows[0];
        const paid = Number(invoice.amount_paid || 0);
        const resolvedAmount = amount === null ? Number(invoice.total) - paid : amount;
        const payment = createPaymentRecords(invoice, resolvedAmount);

        await client.query('UPDATE invoices SET amount_paid = $1, status = $2 WHERE id = $3',
          [payment.newAmountPaid, payment.newStatus, invoiceId]);
        await client.query(
          'INSERT INTO receipts (id, receipt_number, invoice_id, payment_date, amount, payment_method) VALUES ($1, $2, $3, $4, $5, $6)',
          [payment.receipt.id, payment.receipt.receipt_number, invoiceId, payment.receipt.payment_date, payment.receipt.amount, payment.receipt.payment_method]
        );
        await client.query(
          'INSERT INTO transactions (id, type, category, amount, date, description, account, client_id, service_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
          [payment.transaction.id, payment.transaction.type, payment.transaction.category, payment.transaction.amount, payment.transaction.date, payment.transaction.description, payment.transaction.account, payment.transaction.client_id, payment.transaction.service_id]
        );
        await client.query('COMMIT');
        return { receipt: payment.receipt, invoice: payment.invoice };
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }

    const db = readFileDb();
    const invoice = db.invoices.find(item => item.id === invoiceId);
    if (!invoice) {
      const error = new Error('Invoice not found.');
      error.code = 'INVOICE_NOT_FOUND';
      throw error;
    }
    const previouslyPaid = Number(invoice.amount_paid || 0);
    const resolvedAmount = amount === null
      ? Number(invoice.total) - (invoice.status === 'paid' ? Number(invoice.total) : previouslyPaid)
      : amount;
    const payment = createPaymentRecords(invoice, resolvedAmount);
    db.invoices = db.invoices.map(item => item.id === invoiceId ? payment.invoice : item);
    db.receipts.unshift(payment.receipt);
    db.transactions.unshift(payment.transaction);
    writeFileDb(db);
    return { receipt: payment.receipt, invoice: payment.invoice };
  },

  async deleteInvoice(id) {
    if (hasPg) {
      await pool.query('DELETE FROM invoices WHERE id = $1', [id]);
    } else {
      const db = readFileDb();
      db.invoices = db.invoices.filter(inv => inv.id !== id);
      db.invoice_items = db.invoice_items.filter(item => item.invoice_id !== id);
      db.receipts = db.receipts.map(receipt =>
        receipt.invoice_id === id ? { ...receipt, invoice_id: null } : receipt
      );
      writeFileDb(db);
    }
    return true;
  },

  // --- RECEIPTS ---
  async getReceipts() {
    if (hasPg) {
      const res = await pool.query('SELECT * FROM receipts ORDER BY receipt_number DESC');
      return res.rows;
    } else {
      const db = readFileDb();
      return db.receipts.sort((a, b) => b.receipt_number.localeCompare(a.receipt_number));
    }
  },

  async updateReceipt({ id, paymentDate, amount, paymentMethod }) {
    const paymentAmount = toCurrency(amount);
    if (paymentAmount === null || paymentAmount <= 0) {
      const error = new Error('Receipt amount must be greater than zero.');
      error.code = 'INVALID_RECEIPT';
      throw error;
    }

    if (hasPg) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const receiptResult = await client.query('SELECT * FROM receipts WHERE id = $1 FOR UPDATE', [id]);
        if (receiptResult.rows.length === 0) {
          const error = new Error('Receipt not found.');
          error.code = 'RECEIPT_NOT_FOUND';
          throw error;
        }
        const oldReceipt = receiptResult.rows[0];
        if (!oldReceipt.invoice_id) {
          await client.query(
            'UPDATE receipts SET payment_date = $1, amount = $2, payment_method = $3 WHERE id = $4',
            [paymentDate, paymentAmount, paymentMethod, id]
          );
          await client.query('COMMIT');
          return { ...oldReceipt, payment_date: paymentDate, amount: paymentAmount, payment_method: paymentMethod };
        }

        const invoiceResult = await client.query('SELECT * FROM invoices WHERE id = $1', [oldReceipt.invoice_id]);
        if (invoiceResult.rows.length === 0) {
          const error = new Error('Related invoice not found.');
          error.code = 'INVALID_RECEIPT';
          throw error;
        }
        const invoice = invoiceResult.rows[0];
        const receiptsResult = await client.query(
          'SELECT amount FROM receipts WHERE invoice_id = $1 AND id <> $2',
          [oldReceipt.invoice_id, id]
        );
        const newAmountPaid = toCurrency(
          receiptsResult.rows.reduce((sum, receipt) => sum + Number(receipt.amount), paymentAmount)
        );
        const invoiceTotal = Number(invoice.total);
        if (newAmountPaid > invoiceTotal) {
          const error = new Error(`Receipts cannot exceed the invoice total of ${invoiceTotal}.`);
          error.code = 'INVALID_RECEIPT';
          throw error;
        }

        await client.query(
          'UPDATE receipts SET payment_date = $1, amount = $2, payment_method = $3 WHERE id = $4',
          [paymentDate, paymentAmount, paymentMethod, id]
        );
        await client.query(
          'UPDATE invoices SET amount_paid = $1, status = $2 WHERE id = $3',
          [newAmountPaid, newAmountPaid >= invoiceTotal ? 'paid' : 'unpaid', oldReceipt.invoice_id]
        );

        const account = paymentMethod === 'Cash' ? 'Cash' : 'Bank';
        const description = `Payment for Invoice ${invoice.invoice_number}`;
        const transactionResult = await client.query(
          'SELECT id FROM transactions WHERE description = $1 AND amount = $2 AND date = $3 ORDER BY created_at DESC LIMIT 1',
          [description, oldReceipt.amount, oldReceipt.payment_date]
        );
        if (transactionResult.rows.length > 0) {
          await client.query(
            'UPDATE transactions SET amount = $1, date = $2, account = $3 WHERE id = $4',
            [paymentAmount, paymentDate, account, transactionResult.rows[0].id]
          );
        }
        await client.query('COMMIT');
        return { ...oldReceipt, payment_date: paymentDate, amount: paymentAmount, payment_method: paymentMethod };
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }

    const db = readFileDb();
    const receiptIndex = db.receipts.findIndex(receipt => receipt.id === id);
    if (receiptIndex === -1) {
      const error = new Error('Receipt not found.');
      error.code = 'RECEIPT_NOT_FOUND';
      throw error;
    }
    const oldReceipt = db.receipts[receiptIndex];
    db.receipts[receiptIndex] = {
      ...oldReceipt,
      payment_date: paymentDate,
      amount: paymentAmount,
      payment_method: paymentMethod,
    };

    if (oldReceipt.invoice_id) {
      const invoice = db.invoices.find(item => item.id === oldReceipt.invoice_id);
      if (!invoice) {
        const error = new Error('Related invoice not found.');
        error.code = 'INVALID_RECEIPT';
        throw error;
      }
      const newAmountPaid = toCurrency(
        db.receipts
          .filter(receipt => receipt.invoice_id === oldReceipt.invoice_id)
          .reduce((sum, receipt) => sum + Number(receipt.amount), 0)
      );
      if (newAmountPaid > Number(invoice.total)) {
        db.receipts[receiptIndex] = oldReceipt;
        const error = new Error(`Receipts cannot exceed the invoice total of ${invoice.total}.`);
        error.code = 'INVALID_RECEIPT';
        throw error;
      }
      db.invoices = db.invoices.map(item => item.id === oldReceipt.invoice_id
        ? { ...item, amount_paid: newAmountPaid, status: newAmountPaid >= Number(item.total) ? 'paid' : 'unpaid' }
        : item);

      const description = `Payment for Invoice ${invoice.invoice_number}`;
      const transactionIndex = db.transactions.findIndex(transaction =>
        transaction.description === description &&
        Number(transaction.amount) === Number(oldReceipt.amount) &&
        transaction.date === oldReceipt.payment_date
      );
      if (transactionIndex !== -1) {
        db.transactions[transactionIndex] = {
          ...db.transactions[transactionIndex],
          amount: paymentAmount,
          date: paymentDate,
          account: paymentMethod === 'Cash' ? 'Cash' : 'Bank',
        };
      }
    }
    writeFileDb(db);
    return db.receipts[receiptIndex];
  },

  async getPushSubscriptions() {
    if (hasPg) {
      const result = await pool.query('SELECT endpoint, p256dh, auth FROM push_subscriptions');
      return result.rows;
    }
    return readFileDb().push_subscriptions;
  },

  async savePushSubscription(subscription) {
    if (hasPg) {
      await pool.query(
        `INSERT INTO push_subscriptions (endpoint, p256dh, auth)
         VALUES ($1, $2, $3)
         ON CONFLICT (endpoint) DO UPDATE SET p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth`,
        [subscription.endpoint, subscription.keys.p256dh, subscription.keys.auth]
      );
      return;
    }

    const data = readFileDb();
    const savedSubscription = {
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
    };
    const existingIndex = data.push_subscriptions.findIndex(
      item => item.endpoint === savedSubscription.endpoint
    );
    if (existingIndex === -1) data.push_subscriptions.push(savedSubscription);
    else data.push_subscriptions[existingIndex] = savedSubscription;
    writeFileDb(data);
  },

  async deletePushSubscription(endpoint) {
    if (hasPg) {
      await pool.query('DELETE FROM push_subscriptions WHERE endpoint = $1', [endpoint]);
      return;
    }

    const data = readFileDb();
    data.push_subscriptions = data.push_subscriptions.filter(
      item => item.endpoint !== endpoint
    );
    writeFileDb(data);
  },

  async claimPushNotificationEvent(eventKey) {
    if (hasPg) {
      const result = await pool.query(
        `INSERT INTO push_notification_events (event_key)
         VALUES ($1)
         ON CONFLICT (event_key) DO NOTHING
         RETURNING event_key`,
        [eventKey]
      );
      return result.rowCount === 1;
    }

    const data = readFileDb();
    if (data.push_notification_events.includes(eventKey)) return false;
    data.push_notification_events.push(eventKey);
    writeFileDb(data);
    return true;
  },

  async releasePushNotificationEvent(eventKey) {
    if (hasPg) {
      await pool.query('DELETE FROM push_notification_events WHERE event_key = $1', [eventKey]);
      return;
    }

    const data = readFileDb();
    data.push_notification_events = data.push_notification_events.filter(
      key => key !== eventKey
    );
    writeFileDb(data);
  },

  async claimScheduledEmailEvent(eventKey) {
    if (hasPg) {
      const result = await pool.query(
        `INSERT INTO scheduled_email_events (event_key)
         VALUES ($1)
         ON CONFLICT (event_key) DO NOTHING
         RETURNING event_key`,
        [eventKey]
      );
      return result.rowCount === 1;
    }

    const data = readFileDb();
    if (data.scheduled_email_events.includes(eventKey)) return false;
    data.scheduled_email_events.push(eventKey);
    writeFileDb(data);
    return true;
  },

  async releaseScheduledEmailEvent(eventKey) {
    if (hasPg) {
      await pool.query('DELETE FROM scheduled_email_events WHERE event_key = $1', [eventKey]);
      return;
    }

    const data = readFileDb();
    data.scheduled_email_events = data.scheduled_email_events.filter(key => key !== eventKey);
    writeFileDb(data);
  },

  async addReceipt(receipt) {
    const id = 'r_' + Date.now();
    const newReceipt = { id, ...receipt };
    if (hasPg) {
      await pool.query('INSERT INTO receipts (id, receipt_number, invoice_id, payment_date, amount, payment_method) VALUES ($1, $2, $3, $4, $5, $6)',
        [newReceipt.id, newReceipt.receipt_number, newReceipt.invoice_id, newReceipt.payment_date, newReceipt.amount, newReceipt.payment_method]);
      return newReceipt;
    } else {
      const db = readFileDb();
      db.receipts.unshift(newReceipt);
      writeFileDb(db);
      return newReceipt;
    }
  },

  // --- SETTINGS ---
  async getSettings() {
    const dbType = hasPg ? 'PostgreSQL' : 'Local File';
    if (hasPg) {
      const res = await pool.query('SELECT * FROM settings WHERE id = $1', ['main']);
      if (res.rows.length > 0) {
        const row = res.rows[0];
        return {
          dbType,
          theme: row.theme,
          senderEmail: process.env.GMAIL_USER || row.sender_email || '',
          companyName: row.company_name || 'Titobiloba Consults Limited',
          companyAddress: row.company_address || '',
          companyPhone: row.company_phone || '',
          smtpConfigured: Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD),
          bankDetails: row.bank_details || ''
        };
      }
      return { ...DEFAULT_SETTINGS, dbType };
    } else {
      const db = readFileDb();
      const settings = { ...(db.settings || DEFAULT_SETTINGS) };
      for (const key of ['smtpHost', 'smtpPort', 'smtpUser', 'smtpPass', 'smtpSecure']) delete settings[key];
      return {
        ...settings,
        senderEmail: process.env.GMAIL_USER || settings.senderEmail || '',
        smtpConfigured: Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD),
        dbType,
      };
    }
  },

  async updateSettings(s) {
    const fields = ['theme', 'senderEmail', 'companyName', 'companyAddress', 'companyPhone', 'bankDetails'];
    const updates = Object.fromEntries(fields.filter(field => Object.hasOwn(s, field)).map(field => [field, s[field]]));
    if (hasPg) {
      await pool.query(
        `INSERT INTO settings (id, theme, sender_email, company_name, company_address, company_phone, bank_details)
         VALUES ('main', COALESCE($1, 'dark'), COALESCE($2, ''), COALESCE($3, 'Titobiloba Consults Limited'), COALESCE($4, ''), COALESCE($5, ''), COALESCE($6, ''))
         ON CONFLICT (id) DO UPDATE SET
           theme = COALESCE($1, settings.theme),
           sender_email = COALESCE($2, settings.sender_email),
           company_name = COALESCE($3, settings.company_name),
           company_address = COALESCE($4, settings.company_address),
           company_phone = COALESCE($5, settings.company_phone),
           bank_details = COALESCE($6, settings.bank_details)`,
        [updates.theme ?? null, updates.senderEmail ?? null, updates.companyName ?? null, updates.companyAddress ?? null, updates.companyPhone ?? null, updates.bankDetails ?? null]
      );
    } else {
      const db = readFileDb();
      db.settings = { ...db.settings, ...updates };
      writeFileDb(db);
    }
    return this.getSettings();
  }
};

module.exports = new Proxy(dataAccess, {
  get(target, property, receiver) {
    const value = Reflect.get(target, property, receiver);
    if (typeof value !== 'function') return value;
    return async (...args) => {
      await initializationPromise;
      return value.apply(target, args);
    };
  },
});
