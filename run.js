const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const port = 4000;
const dataDir = path.join(__dirname, '.data');
const dataFile = path.join(dataDir, 'kemri-influenza.json');

const users = [
  { username: 'admin', password: 'admin123', initials: 'AD', role: 'DATA_MANAGER' },
  { username: 'field', password: 'field123', initials: 'FT', role: 'FIELD_TECHNICIAN' },
];

const defaultStore = {
  screenings: [],
  enrolments: [],
  deliveries: [],
  closeouts: [],
};

function loadStore() {
  try {
    const raw = fs.readFileSync(dataFile, 'utf8');
    return { ...defaultStore, ...JSON.parse(raw) };
  } catch (error) {
    return { ...defaultStore };
  }
}

function saveStore() {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(dataFile, JSON.stringify(db, null, 2));
}

const db = loadStore();

function nowIso() {
  return new Date().toISOString();
}

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function send(res, status, payload, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
  res.end(JSON.stringify(payload));
}

function sendError(res, status, message, details) {
  return send(res, status, { error: message, details });
}

function addSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'geolocation=()');
}

function serveHtml(res) {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>KEMRI Influenza Program</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 0; background: #f6f7fb; color: #1f2937; }
    header { background: #0f172a; color: white; padding: 20px 24px; }
    main { max-width: 1100px; margin: 0 auto; padding: 24px; }
    .card { background: white; border-radius: 16px; padding: 20px; margin-bottom: 20px; box-shadow: 0 10px 30px rgba(15,23,42,.08); }
    .grid { display: grid; grid-template-columns: repeat(auto-fit,minmax(240px,1fr)); gap: 12px; }
    input, select, button { width: 100%; padding: 10px 12px; margin-top: 6px; border: 1px solid #cbd5e1; border-radius: 10px; box-sizing: border-box; }
    button { background: #0f172a; color: white; cursor: pointer; border: 0; }
    button.secondary { background: #334155; }
    nav button { width: auto; margin-right: 8px; }
    .hidden { display: none; }
    .row { display:flex; gap:12px; flex-wrap:wrap; }
    .pill { display:inline-block; background:#e2e8f0; padding:4px 10px; border-radius:999px; margin-right:6px; }
    pre { background:#0b1120; color:#d1fae5; padding:12px; border-radius:12px; overflow:auto; }
  </style>
</head>
<body>
  <header>
    <h1 style="margin:0">KEMRI - CGHR: Influenza Program</h1>
    <p style="margin:6px 0 0">Runnable zero-dependency local prototype</p>
  </header>
  <main>
    <div class="card" id="authCard">
      <h2>Login</h2>
      <div class="grid">
        <div><label>Username<input id="username" value="admin"></label></div>
        <div><label>Password<input id="password" type="password" value="admin123"></label></div>
      </div>
      <div style="margin-top:12px"><button onclick="login()">Sign in</button></div>
      <p id="authMsg"></p>
      <p>Demo users: <span class="pill">admin / admin123</span><span class="pill">field / field123</span></p>
    </div>

    <div class="card hidden" id="appCard">
      <div class="row" style="align-items:center; justify-content:space-between;">
        <div>
          <strong id="whoami"></strong>
          <span class="pill" id="rolePill"></span>
        </div>
        <nav>
          <button class="secondary" onclick="showPage('screening')">Screening</button>
          <button class="secondary" onclick="showPage('enrolment')">Enrolment</button>
          <button class="secondary" onclick="showPage('delivery')">Delivery</button>
          <button class="secondary" onclick="showPage('closeout')">Closeout</button>
        </nav>
      </div>
      <hr />
      <section id="screeningPage">
        <h2>Screening</h2>
        <div class="grid">
          <div><label>Screening ID<input id="screeningId"></label></div>
          <div><label>Health Facility<select id="healthFacility"><option>Bondo</option><option>Siaya</option><option>Kuoyo</option><option>Lumumba</option></select></label></div>
          <div><label>Date of interview<input id="dateInterview" type="date"></label></div>
        </div>
        <div style="margin-top:12px"><button onclick="saveScreening()">Save Screening</button></div>
      </section>

      <section id="enrolmentPage" class="hidden">
        <h2>Enrolment</h2>
        <div class="grid">
          <div><label>Eligible Screening ID<select id="enrolScreeningId"></select></label></div>
          <div><label>Consent given<select id="consent"><option value="yes">Yes</option><option value="no">No</option></select></label></div>
        </div>
        <div style="margin-top:12px"><button onclick="saveEnrolment()">Save Enrolment</button></div>
      </section>

      <section id="deliveryPage" class="hidden">
        <h2>Delivery</h2>
        <div class="grid">
          <div><label>Enrolled Screening ID<select id="deliveryScreeningId"></select></label></div>
          <div><label>Mode<select id="deliveryMode"><option>Normal</option><option>C-section</option><option>Vacuum</option><option>Forceps</option></select></label></div>
        </div>
        <div style="margin-top:12px"><button onclick="saveDelivery()">Save Delivery</button></div>
      </section>

      <section id="closeoutPage" class="hidden">
        <h2>Closeout</h2>
        <div class="grid">
          <div><label>Screening ID<input id="closeoutScreeningId" list="screeningIds"></label></div>
          <div><label>Status<select id="closeoutStatus"><option>Completed study visits</option><option>Participation terminated prior to completion of study visits</option><option>Screen failure before enrolment</option></select></label></div>
        </div>
        <div style="margin-top:12px"><button onclick="saveCloseout()">Save Closeout</button></div>
      </section>
    </div>

    <div class="card">
      <h2>Summary</h2>
      <div id="summary"></div>
      <datalist id="screeningIds"></datalist>
      <pre id="dataDump">{}</pre>
    </div>
  </main>

  <script>
    let currentUser = null;

    function authHeaders() {
      return currentUser ? { 'x-user': currentUser.username } : {};
    }

    function updateSummary(payload) {
      document.getElementById('summary').innerHTML =
        '<span class="pill">Screenings: ' + payload.screenings + '</span>' +
        '<span class="pill">Enrolments: ' + payload.enrolments + '</span>' +
        '<span class="pill">Deliveries: ' + payload.deliveries + '</span>' +
        '<span class="pill">Closeouts: ' + payload.closeouts + '</span>';
    }

    async function refresh() {
      const res = await fetch('/api/summary', { headers: authHeaders() });
      const payload = await res.json();
      updateSummary(payload);
      document.getElementById('dataDump').textContent = JSON.stringify(payload.data, null, 2);

      const screenings = payload.data.screenings || [];
      const eligible = screenings.filter(s => s.consent === 'yes');
      const enrolledIds = (payload.data.enrolments || []).map(e => e.screeningId);
      const enrolledOnly = enrolledIds.map(id => ({ id }));

      document.getElementById('screeningIds').innerHTML = screenings.map(s => '<option value="' + s.screeningId + '"></option>').join('');
      document.getElementById('enrolScreeningId').innerHTML = eligible.map(s => '<option value="' + s.screeningId + '">' + s.screeningId + '</option>').join('');
      document.getElementById('deliveryScreeningId').innerHTML = enrolledOnly.map(s => '<option value="' + s.id + '">' + s.id + '</option>').join('');
    }

    function showPage(page) {
      for (const id of ['screening','enrolment','delivery','closeout']) {
        document.getElementById(id + 'Page').classList.toggle('hidden', id !== page);
      }
    }

    async function login() {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.value, password: password.value }),
      });
      const payload = await res.json();
      if (!res.ok) {
        authMsg.textContent = payload.error || 'Login failed';
        return;
      }
      currentUser = payload.user;
      authMsg.textContent = '';
      whoami.textContent = payload.user.initials + ' / ' + payload.user.username;
      rolePill.textContent = payload.user.role;
      authCard.classList.add('hidden');
      appCard.classList.remove('hidden');
      await refresh();
    }

    async function saveScreening() {
      const res = await fetch('/api/screenings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ screeningId: screeningId.value, healthFacility: healthFacility.value, dateInterview: dateInterview.value, consent: 'yes' }),
      });
      alert((await res.json()).message || 'Saved');
      await refresh();
    }

    async function saveEnrolment() {
      const res = await fetch('/api/enrolments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ screeningId: enrolScreeningId.value, consent: consent.value }),
      });
      alert((await res.json()).message || 'Saved');
      await refresh();
    }

    async function saveDelivery() {
      const res = await fetch('/api/deliveries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ screeningId: deliveryScreeningId.value, mode: deliveryMode.value }),
      });
      alert((await res.json()).message || 'Saved');
      await refresh();
    }

    async function saveCloseout() {
      const res = await fetch('/api/closeouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ screeningId: closeoutScreeningId.value, status: closeoutStatus.value }),
      });
      alert((await res.json()).message || 'Saved');
      await refresh();
    }
  </script>
</body>
</html>`);
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (error) { reject(error); }
    });
    req.on('error', reject);
  });
}

function requireUser(req, res) {
  const username = req.headers['x-user'];
  const user = users.find((candidate) => candidate.username === username);
  if (!user) {
    send(res, 401, { error: 'Unauthorized' });
    return null;
  }
  return user;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'GET' && url.pathname === '/') return serveHtml(res);

  if (req.method === 'GET' && url.pathname === '/api/summary') {
    if (!requireUser(req, res)) return;
    return send(res, 200, {
      screenings: db.screenings.length,
      enrolments: db.enrolments.length,
      deliveries: db.deliveries.length,
      closeouts: db.closeouts.length,
      data: db,
    });
  }

  if (req.method === 'POST' && url.pathname === '/api/login') {
    const body = await parseBody(req).catch(() => ({}));
    const username = normalizeText(body.username);
    const password = normalizeText(body.password);
    const user = users.find((candidate) => candidate.username === username && candidate.password === password);
    if (!user) return send(res, 401, { error: 'Invalid credentials' });
    return send(res, 200, { user: { username: user.username, initials: user.initials, role: user.role } });
  }

  if (req.method === 'POST' && url.pathname === '/api/screenings') {
    const user = requireUser(req, res); if (!user) return;
    if (user.role !== 'DATA_MANAGER') return send(res, 403, { error: 'Forbidden' });
    const body = await parseBody(req).catch(() => ({}));
    const screeningId = normalizeText(body.screeningId);
    const healthFacility = normalizeText(body.healthFacility);
    if (!screeningId) return sendError(res, 400, 'screeningId is required');
    if (db.screenings.some((item) => item.screeningId === screeningId)) return sendError(res, 409, 'Screening ID already exists');
    db.screenings.push({
      screeningId,
      healthFacility,
      dateInterview: normalizeText(body.dateInterview) || nowIso(),
      consent: normalizeText(body.consent) || 'yes',
      createdBy: user.initials,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });
    saveStore();
    return send(res, 201, { message: 'Screening saved' });
  }

  if (req.method === 'POST' && url.pathname === '/api/enrolments') {
    const user = requireUser(req, res); if (!user) return;
    if (user.role !== 'DATA_MANAGER') return send(res, 403, { error: 'Forbidden' });
    const body = await parseBody(req).catch(() => ({}));
    const screeningId = normalizeText(body.screeningId);
    const consent = normalizeText(body.consent);
    const screening = db.screenings.find((item) => item.screeningId === screeningId);
    if (!screening) return sendError(res, 400, 'Eligible screening not found');
    if (consent !== 'yes') return sendError(res, 400, 'Consent must be yes');
    if (db.enrolments.some((item) => item.screeningId === screeningId)) return sendError(res, 409, 'Already enrolled');
    db.enrolments.push({ screeningId, consent, createdBy: user.initials, createdAt: nowIso(), updatedAt: nowIso() });
    saveStore();
    return send(res, 201, { message: 'Enrolment saved' });
  }

  if (req.method === 'POST' && url.pathname === '/api/deliveries') {
    const user = requireUser(req, res); if (!user) return;
    if (user.role !== 'DATA_MANAGER') return send(res, 403, { error: 'Forbidden' });
    const body = await parseBody(req).catch(() => ({}));
    const screeningId = normalizeText(body.screeningId);
    const mode = normalizeText(body.mode) || 'Normal';
    if (!db.enrolments.some((item) => item.screeningId === screeningId)) return sendError(res, 400, 'Enrolment required');
    if (db.deliveries.some((item) => item.screeningId === screeningId)) return sendError(res, 409, 'Already delivered');
    db.deliveries.push({ screeningId, mode, createdBy: user.initials, createdAt: nowIso(), updatedAt: nowIso() });
    saveStore();
    return send(res, 201, { message: 'Delivery saved' });
  }

  if (req.method === 'POST' && url.pathname === '/api/closeouts') {
    const user = requireUser(req, res); if (!user) return;
    const body = await parseBody(req).catch(() => ({}));
    const screeningId = normalizeText(body.screeningId);
    const status = normalizeText(body.status) || 'Completed study visits';
    if (!screeningId) return sendError(res, 400, 'screeningId is required');
    if (db.closeouts.some((item) => item.screeningId === screeningId)) return sendError(res, 409, 'Already closed out');
    db.closeouts.push({ screeningId, status, createdBy: user.initials, createdAt: nowIso(), updatedAt: nowIso() });
    saveStore();
    return send(res, 201, { message: 'Closeout saved' });
  }

  send(res, 404, { error: 'Not found' });
});

server.on('clientError', (_err, socket) => {
  socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
});

server.listen(port, () => {
  console.log(`KEMRI Influenza system running at http://localhost:${port}`);
});