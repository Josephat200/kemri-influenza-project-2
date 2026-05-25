KEMRI Influenza Digital Data Collection

This repository is structured as a small monorepo with a canonical TypeScript stack:

- `backend/` contains the Express API, store abstraction, Prisma integration, and tests
- `frontend/` contains the React/Vite client, pages, shared components, and API client
- `docker-compose.yml` runs PostgreSQL, the backend, and the frontend together
- `run.js` is a legacy single-file prototype and not the primary application path

Architecture notes:

- The frontend talks to the API at `VITE_API_URL=/api/v1`
- The backend serves both `/api/v1` and `/api` for compatibility, but `/api/v1` is the canonical base
- Login, screening, enrolment, delivery, and closeout are separated into distinct frontend pages and backend routes

Local run:

```bash
cd backend
npm install
npm test
npm run dev
```

Frontend development:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` during frontend development, or use Docker for the production-style setup.

Demo users:

- `admin / admin123` for `DATA_MANAGER`
- `field / field123` for `FIELD_TECHNICIAN`

Docker:

```bash
docker compose up --build
```

The app uses an in-memory store for local tests and development. The Prisma schema and Docker wiring are in place for PostgreSQL-backed production integration next.
