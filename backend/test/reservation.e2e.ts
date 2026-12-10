import assert from 'node:assert/strict';
import test from 'node:test';
import { Pool } from 'pg';

const baseUrl = process.env.TEST_BASE_URL ?? 'http://127.0.0.1:3000/api/v1';
const databaseUrl = process.env.DATABASE_URL;
assert.ok(databaseUrl, 'DATABASE_URL is required for reservation integration tests');

async function request(path: string, init?: RequestInit) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  });
  const body = await response.json().catch(() => null);
  return { response, body };
}

test('reservations allocate seats atomically and cancellation releases them', async () => {
  const pool = new Pool({ connectionString: databaseUrl });
  const suffix = String(Date.now()).slice(-6);
  const email = `phase5-${suffix}@example.test`;
  const password = 'Phase5SecurePassword9';
  const origin = `R${suffix.slice(-2)}`;
  const destination = `S${suffix.slice(-2)}`;

  try {
    await pool.query(`INSERT INTO airports (iata_code, name, city, country_code) VALUES ($1, 'Reservation Origin', 'Reservation City', 'RS'), ($2, 'Reservation Destination', 'Destination City', 'RS')`, [origin, destination]);
    const registered = await request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password, displayName: 'Phase Five Reservation User' }) });
    assert.equal(registered.response.status, 201);
    const user = await pool.query<{ id: string }>('SELECT id FROM users WHERE email = $1', [email]);
    await pool.query(`INSERT INTO user_roles (user_id, role_id) SELECT $1, id FROM roles WHERE code = 'airline_admin' ON CONFLICT DO NOTHING`, [user.rows[0].id]);
    const login = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    assert.equal(login.response.status, 201);
    const auth = { authorization: `Bearer ${login.body.accessToken}` };

    const aircraft = await request('/aircraft', { method: 'POST', headers: auth, body: JSON.stringify({ registration: `DA-${suffix}`, model: 'Phase 5 Test Aircraft', seatCapacity: 2 }) });
    assert.equal(aircraft.response.status, 201, JSON.stringify(aircraft.body));
    for (const seatNumber of ['1A', '1B']) {
      const seat = await request(`/aircraft/${aircraft.body.id}/seats`, { method: 'POST', headers: auth, body: JSON.stringify({ seatNumber, cabinClass: 'economy' }) });
      assert.equal(seat.response.status, 201, JSON.stringify(seat.body));
    }

    const flight = await request('/flights', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({
        flightNumber: `DA${suffix}`,
        originIata: origin,
        destinationIata: destination,
        aircraftId: aircraft.body.id,
        departureAt: new Date(Date.now() + 86_400_000).toISOString(),
        arrivalAt: new Date(Date.now() + 90_000_000).toISOString(),
      }),
    });
    assert.equal(flight.response.status, 201, JSON.stringify(flight.body));

    const fare = await request(`/flights/${flight.body.id}/fares`, { method: 'POST', headers: auth, body: JSON.stringify({ cabinClass: 'economy', amountMinor: 12500, currency: 'USD' }) });
    assert.equal(fare.response.status, 201, JSON.stringify(fare.body));
    const seatsBefore = await request(`/flights/${flight.body.id}/seats`, { headers: auth });
    assert.equal(seatsBefore.response.status, 200);
    assert.equal(seatsBefore.body.length, 2);

    const reservation = await request('/reservations', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ flightId: flight.body.id, cabinClass: 'economy', seatNumbers: ['1A'], passengers: [{ givenName: 'Ayaan', familyName: 'Hassan' }] }),
    });
    assert.equal(reservation.response.status, 201, JSON.stringify(reservation.body));
    assert.equal(reservation.body.amount, '125.00');

    const duplicate = await request('/reservations', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ flightId: flight.body.id, cabinClass: 'economy', seatNumbers: ['1A'], passengers: [{ givenName: 'Bilan', familyName: 'Ali' }] }),
    });
    assert.equal(duplicate.response.status, 400, JSON.stringify(duplicate.body));
    const afterDuplicate = await pool.query<{ count: string }>('SELECT count(*) FROM reservations WHERE flight_id = $1', [flight.body.id]);
    assert.equal(afterDuplicate.rows[0].count, '1');

    const invalidSecondSeat = await request('/reservations', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ flightId: flight.body.id, cabinClass: 'economy', seatNumbers: ['1B', '9Z'], passengers: [{ givenName: 'Hodan', familyName: 'Omar' }, { givenName: 'Sahal', familyName: 'Nur' }] }),
    });
    assert.equal(invalidSecondSeat.response.status, 400, JSON.stringify(invalidSecondSeat.body));
    const afterRollback = await pool.query<{ count: string }>('SELECT count(*) FROM reservations WHERE flight_id = $1', [flight.body.id]);
    assert.equal(afterRollback.rows[0].count, '1');

    const cancelled = await request(`/reservations/${reservation.body.id}/cancel`, { method: 'PATCH', headers: auth });
    assert.equal(cancelled.response.status, 200, JSON.stringify(cancelled.body));
    assert.equal(cancelled.body.status, 'cancelled');
    const seatsAfterCancel = await request(`/flights/${flight.body.id}/seats`, { headers: auth });
    assert.equal(seatsAfterCancel.body.length, 2);
  } finally {
    await pool.end();
  }
});
