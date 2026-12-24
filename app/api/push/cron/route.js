import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
const db = require('@/lib/db');
const { getLagosDate, getScheduledNotifications } = require('@/lib/push-schedule');
const { sendPushNotification } = require('@/lib/push');

export const runtime = 'nodejs';

function isAuthorizedCronRequest(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const provided = Buffer.from(request.headers.get('authorization') || '');
  return expected.length === provided.length && timingSafeEqual(expected, provided);
}

export async function GET(request) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Scheduled push notifications are not configured.' }, { status: 503 });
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
    const outcomes = await Promise.all(notifications.map(async notification => {
      try {
        const result = await sendPushNotification(notification);
        return { key: notification.key, ...result };
      } catch (error) {
        console.error(`Scheduled push notification failed (${notification.key}):`, error);
        return { key: notification.key, error: error.message };
      }
    }));

    const failures = outcomes.filter(outcome => outcome.error);
    if (failures.length > 0) {
      return NextResponse.json({ date: today, outcomes, error: 'One or more notifications failed.' }, { status: 500 });
    }
    return NextResponse.json({ date: today, outcomes });
  } catch (error) {
    console.error('Unable to run scheduled push notifications:', error);
    return NextResponse.json({ error: 'Unable to run scheduled notifications.' }, { status: 500 });
  }
}
