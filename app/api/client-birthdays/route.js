import { NextResponse } from 'next/server';
import { requireAuthentication } from '@/lib/auth';
const db = require('@/lib/db');
const { normalizeNigeriaPhone } = require('@/lib/phone');

const VALID_ROLES = new Set(['DIRECTOR', 'PROPRIETOR', 'TRUSTEE', 'TRUSTEE_SECRETARY']);

export async function GET(request) {
  const unauthorized = requireAuthentication(request);
  if (unauthorized) return unauthorized;

  try {
    return NextResponse.json(await db.getBirthdayContacts());
  } catch (error) {
    console.error('Unable to load birthday contacts:', error);
    return NextResponse.json({ error: 'Unable to load birthday contacts.' }, { status: 500 });
  }
}

export async function POST(request) {
  const unauthorized = requireAuthentication(request);
  if (unauthorized) return unauthorized;

  try {
    const body = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'A valid birthday contact is required.' }, { status: 400 });
    }
    const currentYear = new Date().getFullYear();
    const birthMonth = Number(body.birth_month);
    const birthYear = Number(body.birth_year);

    if (typeof body.client_id !== 'string' || !body.client_id ||
        typeof body.person_name !== 'string' || !body.person_name.trim() ||
        body.person_name.trim().length > 200 ||
        !VALID_ROLES.has(body.role) ||
        !Number.isInteger(birthMonth) || birthMonth < 1 || birthMonth > 12 ||
        !Number.isInteger(birthYear) || birthYear < 1900 || birthYear > currentYear) {
      return NextResponse.json({ error: 'A client, contact name, role, birth month, and valid birth year are required.' }, { status: 400 });
    }

    if (body.email && (typeof body.email !== 'string' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email))) {
      return NextResponse.json({ error: 'Enter a valid contact email address.' }, { status: 400 });
    }
    if (body.phone && typeof body.phone !== 'string') {
      return NextResponse.json({ error: 'Enter a valid contact phone number.' }, { status: 400 });
    }
    const phone = normalizeNigeriaPhone(body.phone);
    if (body.phone && !/^\+?\d{10,15}$/.test(phone)) {
      return NextResponse.json({ error: 'Enter a valid contact phone number.' }, { status: 400 });
    }

    const clients = await db.getClients();
    if (!clients.some(client => client.id === body.client_id)) {
      return NextResponse.json({ error: 'Client not found.' }, { status: 404 });
    }

    const birthday = await db.addBirthdayContact({
      client_id: body.client_id,
      person_name: body.person_name,
      role: body.role,
      birth_month: birthMonth,
      birth_year: birthYear,
      email: body.email || '',
      phone,
      source_document: typeof body.source_document === 'string' ? body.source_document.slice(0, 500) : '',
    });
    return NextResponse.json(birthday, { status: 201 });
  } catch (error) {
    if (error.code === 'BIRTHDAY_CONTACT_EXISTS') {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error('Unable to save birthday contact:', error);
    return NextResponse.json({ error: 'Unable to save birthday contact.' }, { status: 500 });
  }
}

export async function PUT(request) {
  const unauthorized = requireAuthentication(request);
  if (unauthorized) return unauthorized;

  try {
    const body = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'A valid birthday contact update is required.' }, { status: 400 });
    }
    const wishedYear = Number(body.wished_year);
    if (typeof body.id !== 'string' || !body.id ||
        !Number.isInteger(wishedYear) || wishedYear < 1900 || wishedYear > new Date().getFullYear()) {
      return NextResponse.json({ error: 'A birthday contact and valid wished year are required.' }, { status: 400 });
    }

    const birthday = await db.updateBirthdayContact(body.id, { wished_year: wishedYear });
    if (!birthday) return NextResponse.json({ error: 'Birthday contact not found.' }, { status: 404 });
    return NextResponse.json(birthday);
  } catch (error) {
    console.error('Unable to update birthday contact:', error);
    return NextResponse.json({ error: 'Unable to update birthday contact.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const unauthorized = requireAuthentication(request);
  if (unauthorized) return unauthorized;

  try {
    const body = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'A valid birthday contact ID is required.' }, { status: 400 });
    }
    if (typeof body.id !== 'string' || !body.id) {
      return NextResponse.json({ error: 'A birthday contact ID is required.' }, { status: 400 });
    }
    await db.deleteBirthdayContact(body.id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Unable to delete birthday contact:', error);
    return NextResponse.json({ error: 'Unable to delete birthday contact.' }, { status: 500 });
  }
}
