import { NextResponse } from 'next/server';
import { requireAuthentication } from '@/lib/auth';

export async function GET(request) {
  const unauthorized = requireAuthentication(request);
  if (unauthorized) return unauthorized;

  if (!process.env.VAPID_PUBLIC_KEY ||
      !process.env.VAPID_PRIVATE_KEY ||
      !process.env.VAPID_SUBJECT) {
    return NextResponse.json({ error: 'Push notifications are not configured on this server.' }, { status: 503 });
  }
  return NextResponse.json({ publicKey: process.env.VAPID_PUBLIC_KEY });
}
