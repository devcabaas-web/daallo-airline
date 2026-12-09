import assert from 'node:assert/strict';
import test from 'node:test';

const baseUrl = process.env.TEST_BASE_URL ?? 'http://127.0.0.1:3000/api/v1';
const email = `phase3-${Date.now()}@example.test`;
const password = 'Phase3SecurePassword9';

async function request(path: string, init?: RequestInit) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  });
  const body = await response.json().catch(() => null);
  return { response, body };
}

test('database-backed authentication and authorization flow', async () => {
  const registered = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, displayName: 'Phase Three Passenger' }),
  });
  assert.equal(registered.response.status, 201);
  assert.ok(registered.body.accessToken);
  assert.ok(registered.body.refreshToken);
  const firstRefreshToken = registered.body.refreshToken as string;

  const me = await request('/auth/me', { headers: { authorization: `Bearer ${registered.body.accessToken}` } });
  assert.equal(me.response.status, 200);
  assert.equal(me.body.email, email);
  assert.deepEqual(me.body.roles, ['passenger']);

  const admin = await request('/admin/authorization-check', { headers: { authorization: `Bearer ${registered.body.accessToken}` } });
  assert.equal(admin.response.status, 403);

  const refreshed = await request('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken: firstRefreshToken }),
  });
  assert.equal(refreshed.response.status, 201);
  assert.notEqual(refreshed.body.refreshToken, firstRefreshToken);

  const loggedOut = await request('/auth/logout', {
    method: 'POST',
    body: JSON.stringify({ refreshToken: refreshed.body.refreshToken }),
  });
  assert.equal(loggedOut.response.status, 201);
  assert.equal(loggedOut.body.revoked, true);

  const revokedRefresh = await request('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken: refreshed.body.refreshToken }),
  });
  assert.equal(revokedRefresh.response.status, 401);
});
