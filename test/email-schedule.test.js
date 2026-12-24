const test = require('node:test');
const assert = require('node:assert/strict');
const {
  getScheduledEmails,
  isValidScheduledEmailAddress,
} = require('../lib/email-schedule');

test('schedules annual-return emails 7 days before, on the due date, and weekly while overdue', () => {
  const clients = [
    { id: 'pre-due', name: 'Pre Due', email: 'pre@example.com', annual_returns_due_date: '2026-12-23', annual_returns_status: 'pending' },
    { id: 'due-today', name: 'Due Today', email: 'today@example.com', annual_returns_due_date: '2026-12-16', annual_returns_status: 'pending' },
    { id: 'overdue-week', name: 'Overdue Week', email: 'week@example.com', annual_returns_due_date: '2026-12-09', annual_returns_status: 'pending' },
    { id: 'overdue-fortnight', name: 'Overdue Fortnight', email: 'fortnight@example.com', annual_returns_due_date: '2026-12-02', annual_returns_status: 'pending' },
    { id: 'overdue-six-days', name: 'Overdue Six Days', email: 'six@example.com', annual_returns_due_date: '2026-12-10', annual_returns_status: 'pending' },
    { id: 'future', name: 'Future', email: 'future@example.com', annual_returns_due_date: '2026-12-24', annual_returns_status: 'pending' },
    { id: 'filed', name: 'Filed', email: 'filed@example.com', annual_returns_due_date: '2026-12-16', annual_returns_status: 'complete' },
    { id: 'invalid-date', name: 'Invalid Date', email: 'invalid@example.com', annual_returns_due_date: '2026-02-31', annual_returns_status: 'pending' },
  ];

  const emails = getScheduledEmails(clients, [], '2026-12-16');

  assert.deepEqual(emails.map(email => email.key), [
    'annual-returns:pre-due:2026-12-23:seven-days',
    'annual-returns:due-today:2026-12-16:due-today',
    'annual-returns:overdue-week:2026-12-09:overdue-week-1',
    'annual-returns:overdue-fortnight:2026-12-02:overdue-week-2',
  ]);
});

test('schedules registered-person birthday emails on the first day of their birth month only', () => {
  const contacts = [
    { id: 'ada', client_id: 'client-a', client_name: 'Example Ltd', client_email: 'office@example.com', person_name: 'Ada Example', birth_month: 12, birth_year: 1995, email: 'ada@example.com', wished_year: null },
    { id: 'tunde', client_id: 'client-a', client_name: 'Example Ltd', client_email: 'office@example.com', person_name: 'Tunde Example', birth_month: 12, birth_year: 1988, email: '', wished_year: 2026 },
    { id: 'bola', client_id: 'client-b', client_name: 'Other Ltd', client_email: 'other@example.com', person_name: 'Bola Example', birth_month: 11, birth_year: 1990, email: 'bola@example.com', wished_year: null },
  ];

  const firstDay = getScheduledEmails([], contacts, '2026-12-01');
  assert.equal(firstDay.length, 1);
  assert.equal(firstDay[0].key, 'birthday:ada:2026');
  assert.equal(firstDay[0].recipientEmail, 'ada@example.com');

  assert.deepEqual(getScheduledEmails([], contacts, '2026-12-02'), []);
});

test('accepts only email addresses in a form suitable for automated delivery', () => {
  assert.equal(isValidScheduledEmailAddress('person@example.com'), true);
  assert.equal(isValidScheduledEmailAddress('person@example'), false);
  assert.equal(isValidScheduledEmailAddress('not-an-email'), false);
});
