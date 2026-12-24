const { getDaysUntil } = require('./push-schedule');

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function getScheduledEmails(clients, birthdayContacts, today) {
  if (!isValidIsoDate(today)) return [];

  const emails = [];
  const currentYear = Number(today.slice(0, 4));
  const currentMonth = Number(today.slice(5, 7));

  for (const client of clients) {
    if (client.annual_returns_status !== 'pending' ||
        !client.id ||
        !isValidIsoDate(client.annual_returns_due_date)) {
      continue;
    }

    const daysUntil = getDaysUntil(client.annual_returns_due_date, today);
    let reminder;
    if (daysUntil === 7) reminder = 'seven-days';
    else if (daysUntil === 0) reminder = 'due-today';
    else if (daysUntil < 0 && Math.abs(daysUntil) % 7 === 0) {
      reminder = `overdue-week-${Math.abs(daysUntil) / 7}`;
    }
    if (!reminder) continue;

    emails.push({
      key: `annual-returns:${client.id}:${client.annual_returns_due_date}:${reminder}`,
      type: 'annual-returns',
      reminder,
      client,
      recipientEmail: client.email || '',
    });
  }

  if (today.slice(8, 10) === '01') {
    for (const contact of birthdayContacts) {
      if (Number(contact.birth_month) !== currentMonth ||
          Number(contact.wished_year) === currentYear ||
          !contact.id ||
          !contact.client_id) {
        continue;
      }

      emails.push({
        key: `birthday:${contact.id}:${currentYear}`,
        type: 'birthday',
        birthdayContact: contact,
        client: {
          id: contact.client_id,
          name: contact.client_name,
          email: contact.client_email,
        },
        recipientEmail: contact.email || contact.client_email || '',
      });
    }
  }

  return emails;
}

function isValidScheduledEmailAddress(value) {
  return typeof value === 'string' && EMAIL_PATTERN.test(value);
}

module.exports = {
  getScheduledEmails,
  isValidScheduledEmailAddress,
};
