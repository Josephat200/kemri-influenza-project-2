import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app';
import { MemoryStore } from '../src/memoryStore';
import { config } from '../src/config';

async function createServer() {
  const store = new MemoryStore();
  await store.ensureSeedData();
  const app = createApp({ store });
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No address');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  return { server, baseUrl };
}

async function login(baseUrl: string) {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin123' }),
  });
  assert.equal(response.status, 200);
  return response.json() as Promise<{ token: string }>;
}

test('authenticates seeded users', async () => {
  const { server, baseUrl } = await createServer();
  try {
    const payload = await login(baseUrl);
    assert.ok(payload.token.length > 10);
  } finally {
    server.close();
  }
});

test('creates workflow records in order', async () => {
  const { server, baseUrl } = await createServer();
  try {
    const { token } = await login(baseUrl);
    const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

    const screening = await fetch(`${baseUrl}/api/screenings`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        screeningId: 'SCR-100',
        dateInterview: new Date().toISOString(),
        healthFacility: 'Bondo',
        studyEligibility: true,
        consented: true,
      }),
    });
    assert.equal(screening.status, 201);

    const enrolment = await fetch(`${baseUrl}/api/enrolments`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ screeningId: 'SCR-100' }),
    });
    assert.equal(enrolment.status, 201);

    const delivery = await fetch(`${baseUrl}/api/deliveries`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ screeningId: 'SCR-100' }),
    });
    assert.equal(delivery.status, 201);

    const closeout = await fetch(`${baseUrl}/api/closeouts`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ screeningId: 'SCR-100', status: 'Completed study visits' }),
    });
    assert.equal(closeout.status, 201);

    const summary = await fetch(`${baseUrl}/api/summary`, { headers: { Authorization: `Bearer ${token}` } });
    const payload = await summary.json() as { screenings: number; enrolments: number; deliveries: number; closeouts: number };
    assert.equal(payload.screenings, 1);
    assert.equal(payload.enrolments, 1);
    assert.equal(payload.deliveries, 1);
    assert.equal(payload.closeouts, 1);
  } finally {
    server.close();
  }
});
