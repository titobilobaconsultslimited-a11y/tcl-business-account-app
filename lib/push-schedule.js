function getLagosDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function getPreviousDate(date) {
  const previous = new Date(`${date}T00:00:00.000Z`);
  previous.setUTCDate(previous.getUTCDate() - 1);
  return previous.toISOString().slice(0, 10);
}

function getDaysUntil(dueDate, today) {
  const dueTime = Date.parse(`${dueDate}T00:00:00.000Z`);
  const todayTime = Date.parse(`${today}T00:00:00.000Z`);
  if (!Number.isFinite(dueTime) || !Number.isFinite(todayTime)) return null;
  return Math.round((dueTime - todayTime) / 86_400_000);
}

function describeNames(records, getName) {
  const names = records.slice(0, 3).map(getName);
  if (records.length > names.length) names.push(`and ${records.length - names.length} more`);
  return names.join(', ');
}

function formatNaira(amount) {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(amount);
}

function getScheduledNotifications(clients, transactions, today, birthdayContacts = []) {
  const notifications = [];
  const annualReturns = clients
    .filter(client =>
      client.annual_returns_status === 'pending' &&
      typeof client.annual_returns_due_date === 'string'
    )
    .map(client => ({
      client,
      daysUntil: getDaysUntil(client.annual_returns_due_date, today),
    }))
    .filter(item => item.daysUntil !== null && (item.daysUntil === 7 || item.daysUntil <= 0));

  if (annualReturns.length > 0) {
    const groups = [
      { daysUntil: 7, label: 'due in 7 days' },
      { daysUntil: 0, label: 'due today' },
    ];
    const summary = groups
      .map(({ daysUntil, label }) => {
        const group = annualReturns.filter(item => item.daysUntil === daysUntil);
        if (group.length === 0) return null;
        return `${describeNames(group, item => item.client.name)} ${label}`;
      })
      .filter(Boolean);
    const overdue = annualReturns.filter(item => item.daysUntil < 0);
    if (overdue.length > 0) {
      summary.push(`${describeNames(overdue, item => item.client.name)} overdue`);
    }

    notifications.push({
      key: `annual-returns:${today}`,
      title: 'Annual returns reminder',
      body: summary.join('; ').slice(0, 200),
      url: '/',
    });
  }

  const birthdayClients = clients.filter(client =>
    client.birthday === today.slice(5) && client.birthday_wished !== true
  );
  if (birthdayClients.length > 0) {
    notifications.push({
      key: `birthdays:${today}`,
      title: 'Client birthdays today',
      body: describeNames(birthdayClients, client => client.name).slice(0, 200),
      url: '/',
    });
  }

  const [year, month] = today.split('-').map(Number);
  const birthdaysThisMonth = birthdayContacts.filter(contact =>
    Number(contact.birth_month) === month && Number(contact.wished_year) !== year
  );
  if (birthdaysThisMonth.length > 0) {
    notifications.push({
      key: `birthday-month:${today.slice(0, 7)}`,
      title: 'Client birthdays this month',
      body: describeNames(birthdaysThisMonth, contact => `${contact.person_name} (${contact.client_name})`).slice(0, 200),
      url: '/',
    });
  }

  const summaryDate = getPreviousDate(today);
  const dailyTransactions = transactions.filter(transaction => transaction.date === summaryDate);
  const income = dailyTransactions
    .filter(transaction => transaction.type === 'income')
    .reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0);
  const expenses = dailyTransactions
    .filter(transaction => transaction.type === 'expense')
    .reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0);
  const summaryBody = dailyTransactions.length === 0
    ? `No transactions were recorded on ${summaryDate}.`
    : `${summaryDate}: ${formatNaira(income)} income, ${formatNaira(expenses)} expenses across ${dailyTransactions.length} transaction${dailyTransactions.length === 1 ? '' : 's'}.`;

  notifications.push({
    key: `daily-summary:${today}`,
    title: 'Daily business summary',
    body: summaryBody,
    url: '/',
  });

  return notifications;
}

module.exports = {
  getDaysUntil,
  getLagosDate,
  getPreviousDate,
  getScheduledNotifications,
};
