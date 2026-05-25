"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const app_1 = require("../src/app");
const memoryStore_1 = require("../src/memoryStore");
async function createServer() {
    const store = new memoryStore_1.MemoryStore();
    await store.ensureSeedData();
    const app = (0, app_1.createApp)({ store });
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    if (!address || typeof address === 'string')
        throw new Error('No address');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    return { server, baseUrl };
}
async function login(baseUrl) {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'admin', password: 'admin123' }),
    });
    strict_1.default.equal(response.status, 200);
    return response.json();
}
(0, node_test_1.default)('authenticates seeded users', async () => {
    const { server, baseUrl } = await createServer();
    try {
        const payload = await login(baseUrl);
        strict_1.default.ok(payload.token.length > 10);
    }
    finally {
        server.close();
    }
});
(0, node_test_1.default)('creates workflow records in order', async () => {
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
        strict_1.default.equal(screening.status, 201);
        const enrolment = await fetch(`${baseUrl}/api/enrolments`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ screeningId: 'SCR-100' }),
        });
        strict_1.default.equal(enrolment.status, 201);
        const delivery = await fetch(`${baseUrl}/api/deliveries`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ screeningId: 'SCR-100' }),
        });
        strict_1.default.equal(delivery.status, 201);
        const closeout = await fetch(`${baseUrl}/api/closeouts`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ screeningId: 'SCR-100', status: 'Completed study visits' }),
        });
        strict_1.default.equal(closeout.status, 201);
        const summary = await fetch(`${baseUrl}/api/summary`, { headers: { Authorization: `Bearer ${token}` } });
        const payload = await summary.json();
        strict_1.default.equal(payload.screenings, 1);
        strict_1.default.equal(payload.enrolments, 1);
        strict_1.default.equal(payload.deliveries, 1);
        strict_1.default.equal(payload.closeouts, 1);
    }
    finally {
        server.close();
    }
});
