import assert from 'node:assert/strict';
import test from 'node:test';
import { Pool } from 'pg';

const baseUrl = process.env.TEST_BASE_URL ?? 'http://127.0.0.1:3000/api/v1';
const databaseUrl = process.env.DATABASE_URL;
assert.ok(databaseUrl, 'DATABASE_URL is required for operations integration tests');

async function request(path: string, init?: RequestInit) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  });
  const body = await response.json().catch(() => null);
  return { response, body };
}

test('authorized operations can manage aircraft and flights from PostgreSQL data', async () => {
  const pool = new Pool({ connectionString: databaseUrl });
  const suffix = String(Date.now()).slice(-6);
  const email = `phase4-${suffix}@example.test`;
  const password = 'Phase4SecurePassword9';
  const origin = `T${suffix.slice(0, 2)}`;
  const destination = `D${suffix.slice(0, 2)}`;
  const registration = `DA-${suffix}`;

  try {
    await pool.query(`INSERT INTO airports (iata_code, name, city, country_code) VALUES ($1, 'Test Origin', 'Test City', 'TS'), ($2, 'Test Destination', 'Destination City', 'TS')`, [origin, destination]);
    const registered = await request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password, displayName: 'Phase Four Operations User' }) });
    assert.equal(registered.response.status, 201);
    const user = await pool.query<{ id: string }>('SELECT id FROM users WHERE email = $1', [email]);
    await pool.query(`INSERT INTO user_roles (user_id, role_id) SELECT $1, id FROM roles WHERE code = 'airline_admin' ON CONFLICT DO NOTHING`, [user.rows[0].id]);
    const login = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    assert.equal(login.response.status, 201);
    const auth = { authorization: `Bearer ${login.body.accessToken}` };

    const aircraft = await request('/aircraft', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ registration, model: 'Test Aircraft', seatCapacity: 180 }),
    });
    assert.equal(aircraft.response.status, 201);

    const departureAt = new Date(Date.now() + 86_400_000).toISOString();
    const arrivalAt = new Date(Date.now() + 90_000_000).toISOString();
    const flight = await request('/flights', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ flightNumber: `DA${suffix}`, originIata: origin, destinationIata: destination, aircraftId: aircraft.body.id, departureAt, arrivalAt }),
    });
    assert.equal(flight.response.status, 201);

    const search = await request(`/flights?originIata=${origin}&destinationIata=${destination}`, { headers: auth });
    assert.equal(search.response.status, 200);
    assert.equal(search.body.length, 1);

    const updated = await request(`/flights/${flight.body.id}/status`, {
      method: 'PATCH',
      headers: auth,
      body: JSON.stringify({ status: 'delayed' }),
    });
    assert.equal(updated.response.status, 200);
    assert.equal(updated.body.status, 'delayed');
  } finally {
    await pool.end();
  }
});
