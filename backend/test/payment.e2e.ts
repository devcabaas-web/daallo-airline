import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import test from 'node:test';
import { Pool } from 'pg';

const baseUrl = process.env.TEST_BASE_URL ?? 'http://127.0.0.1:3000/api/v1';
const databaseUrl = process.env.DATABASE_URL;
const webhookSecret = process.env.PAYMENT_WEBHOOK_SECRET;
assert.ok(databaseUrl, 'DATABASE_URL is required for payment integration tests');
assert.ok(webhookSecret, 'PAYMENT_WEBHOOK_SECRET is required for payment integration tests');

async function request(path: string, init?: RequestInit) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  });
  const body = await response.json().catch(() => null);
  return { response, body };
}

function signature(eventId: string, paymentId: string, status: string, providerReference: string, amountMinor: number, currency: string) {
  return createHmac('sha256', webhookSecret!).update([eventId, paymentId, status, providerReference, amountMinor, currency].join('.')).digest('hex');
}

test('payment intents are idempotent and signed capture events issue one ticket', async () => {
  const pool = new Pool({ connectionString: databaseUrl });
  const suffix = String(Date.now()).slice(-6);
  const email = `phase6-${suffix}@example.test`;
  const password = 'Phase6SecurePassword9';
  const origin = 'PZX';
  const destination = 'QZX';

  try {
    await pool.query(`INSERT INTO airports (iata_code, name, city, country_code) VALUES ($1, 'Payment Origin', 'Payment City', 'PS'), ($2, 'Payment Destination', 'Destination City', 'PS')`, [origin, destination]);
    const registered = await request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password, displayName: 'Phase Six Payment User' }) });
    assert.equal(registered.response.status, 201);
    const user = await pool.query<{ id: string }>('SELECT id FROM users WHERE email = $1', [email]);
    await pool.query(`INSERT INTO user_roles (user_id, role_id) SELECT $1, id FROM roles WHERE code = 'airline_admin' ON CONFLICT DO NOTHING`, [user.rows[0].id]);
    const login = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    assert.equal(login.response.status, 201);
    const auth = { authorization: `Bearer ${login.body.accessToken}` };

    const aircraft = await request('/aircraft', { method: 'POST', headers: auth, body: JSON.stringify({ registration: `DA-${suffix}`, model: 'Phase 6 Payment Aircraft', seatCapacity: 1 }) });
    assert.equal(aircraft.response.status, 201, JSON.stringify(aircraft.body));
    const seat = await request(`/aircraft/${aircraft.body.id}/seats`, { method: 'POST', headers: auth, body: JSON.stringify({ seatNumber: '2A', cabinClass: 'economy' }) });
    assert.equal(seat.response.status, 201, JSON.stringify(seat.body));
    const flight = await request('/flights', { method: 'POST', headers: auth, body: JSON.stringify({ flightNumber: `DA${suffix}`, originIata: origin, destinationIata: destination, aircraftId: aircraft.body.id, departureAt: new Date(Date.now() + 86_400_000).toISOString(), arrivalAt: new Date(Date.now() + 90_000_000).toISOString() }) });
    assert.equal(flight.response.status, 201, JSON.stringify(flight.body));
    const fare = await request(`/flights/${flight.body.id}/fares`, { method: 'POST', headers: auth, body: JSON.stringify({ cabinClass: 'economy', amountMinor: 5000, currency: 'USD' }) });
    assert.equal(fare.response.status, 201, JSON.stringify(fare.body));
    const reservation = await request('/reservations', { method: 'POST', headers: auth, body: JSON.stringify({ flightId: flight.body.id, cabinClass: 'economy', seatNumbers: ['2A'], passengers: [{ givenName: 'Asha', familyName: 'Mohamed' }] }) });
    assert.equal(reservation.response.status, 201, JSON.stringify(reservation.body));

    const idempotencyKey = `phase6-${suffix}`;
    const firstIntent = await request(`/reservations/${reservation.body.id}/payments`, { method: 'POST', headers: { ...auth, 'idempotency-key': idempotencyKey }, body: JSON.stringify({ provider: 'external-provider' }) });
    assert.equal(firstIntent.response.status, 201, JSON.stringify(firstIntent.body));
    assert.equal(firstIntent.body.status, 'pending');
    const secondIntent = await request(`/reservations/${reservation.body.id}/payments`, { method: 'POST', headers: { ...auth, 'idempotency-key': idempotencyKey }, body: JSON.stringify({ provider: 'external-provider' }) });
    assert.equal(secondIntent.response.status, 201);
    assert.equal(secondIntent.body.id, firstIntent.body.id);

    const providerReference = `provider-${suffix}`;
    const event = { eventId: `evt-${suffix}`, paymentId: firstIntent.body.id, status: 'captured', providerReference, amountMinor: 5000, currency: 'USD' };
    const webhook = await request('/payments/webhooks/external-provider', { method: 'POST', headers: { 'x-daallo-payment-signature': signature(event.eventId, event.paymentId, event.status, event.providerReference, event.amountMinor, event.currency) }, body: JSON.stringify(event) });
    assert.equal(webhook.response.status, 201, JSON.stringify(webhook.body));
    assert.equal(webhook.body.status, 'captured');
    const duplicateWebhook = await request('/payments/webhooks/external-provider', { method: 'POST', headers: { 'x-daallo-payment-signature': signature(event.eventId, event.paymentId, event.status, event.providerReference, event.amountMinor, event.currency) }, body: JSON.stringify(event) });
    assert.equal(duplicateWebhook.response.status, 201);
    assert.equal(duplicateWebhook.body.duplicate, true);

    const tickets = await request(`/reservations/${reservation.body.id}/tickets`, { headers: auth });
    assert.equal(tickets.response.status, 200, JSON.stringify(tickets.body));
    assert.equal(tickets.body.length, 1);
    const confirmed = await pool.query<{ status: string }>('SELECT status FROM reservations WHERE id = $1', [reservation.body.id]);
    assert.equal(confirmed.rows[0].status, 'confirmed');
  } finally {
    await pool.end();
  }
});
