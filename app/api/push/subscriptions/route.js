import { NextResponse } from 'next/server';
import { requireAuthentication } from '@/lib/auth';
const db = require('@/lib/db');

function isValidEndpoint(value) {
  if (typeof value !== 'string' || value.length > 2048) return false;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === 'https:' && (
      host === 'fcm.googleapis.com' ||
      host === 'web.push.apple.com' ||
      host === 'updates.push.services.mozilla.com' ||
      host.endsWith('.notify.windows.com')
    );
  } catch {
    return false;
  }
}

export async function POST(request) {
  const unauthorized = requireAuthentication(request);
  if (unauthorized) return unauthorized;

  let subscription;
  try {
    subscription = await request.json();
  } catch {
    return NextResponse.json({ error: 'A valid push subscription is required.' }, { status: 400 });
  }

  const keys = subscription?.keys;
  if (!isValidEndpoint(subscription?.endpoint) ||
      typeof keys?.p256dh !== 'string' || !/^[A-Za-z0-9_-]{16,255}$/.test(keys.p256dh) ||
      typeof keys?.auth !== 'string' || !/^[A-Za-z0-9_-]{16,255}$/.test(keys.auth)) {
    return NextResponse.json({ error: 'The push subscription is invalid.' }, { status: 400 });
  }

  try {
    await db.savePushSubscription(subscription);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Unable to save push subscription:', error);
    return NextResponse.json({ error: 'Unable to save this device for push notifications.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const unauthorized = requireAuthentication(request);
  if (unauthorized) return unauthorized;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'A valid push subscription endpoint is required.' }, { status: 400 });
  }
  if (!isValidEndpoint(body?.endpoint)) {
    return NextResponse.json({ error: 'The push subscription endpoint is invalid.' }, { status: 400 });
  }

  try {
    await db.deletePushSubscription(body.endpoint);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Unable to delete push subscription:', error);
    return NextResponse.json({ error: 'Unable to disable push notifications on this device.' }, { status: 500 });
  }
}
