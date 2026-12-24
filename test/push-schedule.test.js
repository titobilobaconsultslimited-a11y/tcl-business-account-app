const test = require('node:test');
const assert = require('node:assert/strict');
const {
  getLagosDate,
  getPreviousDate,
  getScheduledNotifications,
} = require('../lib/push-schedule');

test('uses Lagos time when deriving the scheduled notification date', () => {
  assert.equal(getLagosDate(new Date('2026-12-15T23:30:00.000Z')), '2026-12-16');
  assert.equal(getPreviousDate('2026-12-16'), '2026-12-15');
});

test('builds reminders only for selected annual-return dates and unwished birthdays', () => {
  const clients = [
    { name: 'Soon', annual_returns_due_date: '2026-12-23', annual_returns_status: 'pending' },
    { name: 'Today', annual_returns_due_date: '2026-12-16', annual_returns_status: 'pending' },
    { name: 'Late', annual_returns_due_date: '2026-12-15', annual_returns_status: 'pending' },
    { name: 'Later', annual_returns_due_date: '2026-12-24', annual_returns_status: 'pending' },
    { name: 'Filed', annual_returns_due_date: '2026-12-16', annual_returns_status: 'complete' },
    { name: 'Birthday', birthday: '12-16', birthday_wished: false },
    { name: 'Already wished', birthday: '12-16', birthday_wished: true },
  ];

  const notifications = getScheduledNotifications(clients, [], '2026-12-16');
  const annual = notifications.find(item => item.key.startsWith('annual-returns:'));
  const birthdays = notifications.find(item => item.key.startsWith('birthdays:'));

  assert.match(annual.body, /Soon due in 7 days/);
  assert.match(annual.body, /Today due today/);
  assert.match(annual.body, /Late overdue/);
  assert.doesNotMatch(annual.body, /Later|Filed/);
  assert.equal(birthdays.body, 'Birthday');
});

test('uses one monthly notification key for unwished registered-person birthdays', () => {
  const contacts = [
    { person_name: 'Ada', client_name: 'Example Ltd', birth_month: 12, wished_year: null },
    { person_name: 'Tunde', client_name: 'Example Ltd', birth_month: 12, wished_year: 2026 },
    { person_name: 'Bola', client_name: 'Other Ltd', birth_month: 11, wished_year: null },
  ];

  const firstDay = getScheduledNotifications([], [], '2026-12-01', contacts);
  const birthdays = firstDay.find(item => item.key === 'birthday-month:2026-12');
  assert.equal(birthdays.body, 'Ada (Example Ltd)');
  const secondDay = getScheduledNotifications([], [], '2026-12-02', contacts);
  assert.equal(secondDay.find(item => item.key === 'birthday-month:2026-12').body, birthdays.body);
});

test('summarizes the previous Lagos day and excludes current-day transactions', () => {
  const notifications = getScheduledNotifications([], [
    { date: '2026-12-15', type: 'income', amount: 125000 },
    { date: '2026-12-15', type: 'expense', amount: 25000 },
    { date: '2026-12-16', type: 'income', amount: 90000 },
  ], '2026-12-16');
  const summary = notifications.find(item => item.key.startsWith('daily-summary:'));

  assert.match(summary.body, /2026-12-15/);
  assert.match(summary.body, /₦125,000 income/);
  assert.match(summary.body, /₦25,000 expenses/);
  assert.match(summary.body, /2 transactions/);
  assert.doesNotMatch(summary.body, /₦90,000/);
});
