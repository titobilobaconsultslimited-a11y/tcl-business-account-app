import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
const db = require('@/lib/db');
const { getLagosDate, getScheduledNotifications } = require('@/lib/push-schedule');
const { sendPushNotification } = require('@/lib/push');
const { getScheduledEmails, isValidScheduledEmailAddress } = require('@/lib/email-schedule');
const { getBirthdayGreeting } = require('@/lib/birthday');
const { sendGmailMail } = require('@/lib/mailer');

export const runtime = 'nodejs';

function isAuthorizedCronRequest(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const provided = Buffer.from(request.headers.get('authorization') || '');
  return expected.length === provided.length && timingSafeEqual(expected, provided);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function getScheduledEmailContent(email, today) {
  if (email.type === 'birthday') {
    const monthName = new Intl.DateTimeFormat('en', {
      month: 'long',
      timeZone: 'Africa/Lagos',
    }).format(new Date(`${today.slice(0, 7)}-15T12:00:00.000Z`));
    const contact = email.birthdayContact;
    return {
      subject: 'Birthday wishes from Titobiloba Consults Limited',
      html: `<p>${escapeHtml(getBirthdayGreeting(
        contact.person_name,
        contact.birth_year,
        monthName,
        Number(today.slice(0, 4))
      ))}</p><p>Kind regards,<br>Titobiloba Consults Limited</p>`,
    };
  }

  const client = email.client;
  const dueDate = new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Lagos',
  }).format(new Date(`${client.annual_returns_due_date}T12:00:00.000Z`));
  const timing = email.reminder === 'seven-days'
    ? 'Your annual returns filing is due in 7 days.'
    : email.reminder === 'due-today'
      ? 'Your annual returns filing is due today.'
      : 'Your annual returns filing is overdue.';
  return {
    subject: `Annual returns reminder: ${client.name}`,
    html: `<p>Dear ${escapeHtml(client.name)},</p>
      <p>This is a friendly reminder from <strong>Titobiloba Consults Limited</strong>. ${timing}</p>
      ${client.registration_type ? `<p>Entity type: ${escapeHtml(client.registration_type)}</p>` : ''}
      ${client.registration_number ? `<p>Registration number: ${escapeHtml(client.registration_number)}</p>` : ''}
      <p>Filing due date: <strong>${escapeHtml(dueDate)}</strong></p>
      <p>Please contact us to arrange your filing and avoid any applicable penalties.</p>
      <p>Kind regards,<br>Titobiloba Consults Limited</p>`,
  };
}

async function sendScheduledEmails(emails, today) {
  const outcomes = [];
  for (const email of emails) {
    if (!isValidScheduledEmailAddress(email.recipientEmail)) {
      const reason = 'No valid recipient email address is available.';
      console.warn(`Scheduled email skipped (${email.key}): ${reason}`);
      outcomes.push({ key: email.key, skipped: reason });
      continue;
    }

    let claimed = false;
    let delivered = false;
    try {
      claimed = await db.claimScheduledEmailEvent(email.key);
      if (!claimed) {
        outcomes.push({ key: email.key, duplicate: true });
        continue;
      }

      const content = getScheduledEmailContent(email, today);
      const result = await sendGmailMail({
        to: email.recipientEmail,
        ...content,
      });
      delivered = true;

      if (email.type === 'birthday') {
        const updatedContact = await db.updateBirthdayContact(email.birthdayContact.id, {
          wished_year: Number(today.slice(0, 4)),
        });
        if (!updatedContact) {
          throw new Error('Birthday contact was removed after its email was sent.');
        }
      }

      outcomes.push({ key: email.key, sent: true, messageId: result.messageId });
    } catch (error) {
      if (claimed && !delivered) {
        try {
          await db.releaseScheduledEmailEvent(email.key);
        } catch (releaseError) {
          console.error(`Unable to release failed scheduled email (${email.key}):`, releaseError);
        }
      }
      console.error(`Scheduled email failed (${email.key}):`, error);
      outcomes.push({ key: email.key, error: error.message, delivered });
    }
  }
  return outcomes;
}

export async function GET(request) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Scheduled notifications and emails are not configured.' }, { status: 503 });
  }
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  try {
    const today = getLagosDate();
    const [clients, transactions, birthdays] = await Promise.all([
      db.getClients(),
      db.getTransactions(),
      db.getBirthdayContacts(),
    ]);
    const notifications = getScheduledNotifications(clients, transactions, today, birthdays);
    const scheduledEmails = getScheduledEmails(clients, birthdays, today);
    const outcomes = await Promise.all(notifications.map(async notification => {
      try {
        const result = await sendPushNotification(notification);
        return { key: notification.key, ...result };
      } catch (error) {
        console.error(`Scheduled push notification failed (${notification.key}):`, error);
        return { key: notification.key, error: error.message };
      }
    }));

    const emailOutcomes = await sendScheduledEmails(scheduledEmails, today);
    const failures = outcomes.some(outcome => outcome.error) ||
      emailOutcomes.some(outcome => outcome.error);
    if (failures) {
      return NextResponse.json({
        date: today,
        outcomes,
        emailOutcomes,
        error: 'One or more scheduled notifications or emails failed.',
      }, { status: 500 });
    }
    return NextResponse.json({ date: today, outcomes, emailOutcomes });
  } catch (error) {
    console.error('Unable to run scheduled push notifications:', error);
    return NextResponse.json({ error: 'Unable to run scheduled notifications.' }, { status: 500 });
  }
}
