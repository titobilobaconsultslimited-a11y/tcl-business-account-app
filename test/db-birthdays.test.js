const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const originalDirectory = process.cwd();
const originalDatabaseUrl = process.env.DATABASE_URL;
const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'tcl-birthdays-test-'));
delete process.env.DATABASE_URL;
process.chdir(temporaryDirectory);
const db = require('../lib/db');

test.after(() => {
  process.chdir(originalDirectory);
  fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  if (originalDatabaseUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = originalDatabaseUrl;
});

test('stores multiple people per business, normalizes phones, and rejects duplicate birthdays', async () => {
  const client = await db.addClient({ name: 'Birthday test business' });
  const first = await db.addBirthdayContact({
    client_id: client.id,
    person_name: 'Ada Example',
    role: 'DIRECTOR',
    birth_month: 12,
    birth_year: 1995,
    phone: '08031234567',
  });
  await db.addBirthdayContact({
    client_id: client.id,
    person_name: 'Tunde Example',
    role: 'DIRECTOR',
    birth_month: 6,
    birth_year: 1988,
  });

  assert.equal(first.phone, '+2348031234567');
  assert.equal((await db.getBirthdayContacts()).length, 2);
  await assert.rejects(
    db.addBirthdayContact({
      client_id: client.id,
      person_name: 'ada example',
      role: 'DIRECTOR',
      birth_month: 12,
      birth_year: 1995,
    }),
    error => error.code === 'BIRTHDAY_CONTACT_EXISTS'
  );

  await db.updateBirthdayContact(first.id, { wished_year: 2026 });
  assert.equal((await db.getBirthdayContacts()).find(item => item.id === first.id).wished_year, 2026);
  await db.deleteBirthdayContact(first.id);
  assert.equal((await db.getBirthdayContacts()).length, 1);
});

test('claims scheduled email events once and releases failed deliveries for retry', async () => {
  const eventKey = 'annual-returns:test-client:2026-12-24:due-today';

  assert.equal(await db.claimScheduledEmailEvent(eventKey), true);
  assert.equal(await db.claimScheduledEmailEvent(eventKey), false);
  await db.releaseScheduledEmailEvent(eventKey);
  assert.equal(await db.claimScheduledEmailEvent(eventKey), true);
});
