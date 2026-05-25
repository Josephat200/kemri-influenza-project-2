import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { config } from './config';
import { decodeToken, mapUser, signToken, verifyPassword } from './auth';
import { badRequest, conflict, forbidden, HttpError, unauthorized } from './errors';
import { closeoutSchema, deliverySchema, enrolmentSchema, loginSchema, screeningSchema } from './schemas';
import type { Store } from './store';
import type { AuthenticatedUser, Role } from './types';
import { logError, logInfo } from './logger';

export interface AppDependencies {
  store: Store;
}

function parseAuthHeader(req: express.Request): AuthenticatedUser | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  try {
    return decodeToken(token, config.jwtSecret);
  } catch {
    return null;
  }
}

function requireAuth(req: express.Request): AuthenticatedUser {
  const user = parseAuthHeader(req);
  if (!user) throw unauthorized();
  return user;
}

function requireRole(user: AuthenticatedUser, allowed: Role[]) {
  if (!allowed.includes(user.role)) throw forbidden('Insufficient permissions');
}

function sanitizeId(value: string) {
  return value.trim().toUpperCase();
}

function renderFrontendIfAvailable(res: express.Response) {
  const frontendIndex = path.resolve(process.cwd(), '../frontend/dist/index.html');
  if (config.frontendDist && fs.existsSync(path.join(config.frontendDist, 'index.html'))) {
    return res.sendFile(path.join(config.frontendDist, 'index.html'));
  }
  if (fs.existsSync(frontendIndex)) {
    return res.sendFile(frontendIndex);
  }
  return res.status(404).json({ error: 'Frontend not built' });
}

export function createApp({ store }: AppDependencies) {
  const app = express();
  const api = express.Router();

  app.disable('x-powered-by');
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: '1mb' }));

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  api.get('/health', async (_req, res) => {
    const summary = await store.getSummary();
    res.json({ ok: true, summary });
  });

  api.post('/auth/login', async (req, res, next) => {
    try {
      const input = loginSchema.parse(req.body);
      const user = await store.findUserByUsername(input.username);
      if (!user || !user.active || !verifyPassword(input.password, user.passwordHash)) {
        throw unauthorized('Invalid credentials');
      }
      const payload = mapUser(user);
      const token = signToken(payload, config.jwtSecret, config.jwtExpiresIn);
      res.json({ token, user: payload });
    } catch (error) {
      next(error);
    }
  });

  api.get('/auth/me', async (req, res, next) => {
    try {
      const user = requireAuth(req);
      res.json({ user });
    } catch (error) {
      next(error);
    }
  });

  api.get('/summary', async (req, res, next) => {
    try {
      requireAuth(req);
      res.json(await store.getSummary());
    } catch (error) {
      next(error);
    }
  });

  api.get('/screenings', async (req, res, next) => {
    try {
      requireAuth(req);
      res.json(await store.listScreenings());
    } catch (error) {
      next(error);
    }
  });

  api.get('/screenings/eligible', async (req, res, next) => {
    try {
      requireAuth(req);
      const screenings = await store.listScreenings();
      res.json(screenings.filter((item) => item.studyEligibility && item.consented));
    } catch (error) {
      next(error);
    }
  });

  api.get('/screenings/enrolled', async (req, res, next) => {
    try {
      requireAuth(req);
      const enrolments = await store.listEnrolments();
      res.json(enrolments.map((item) => item.screeningId));
    } catch (error) {
      next(error);
    }
  });

  api.post('/screenings', async (req, res, next) => {
    try {
      const user = requireAuth(req);
      requireRole(user, ['DATA_MANAGER']);
      const input = screeningSchema.parse(req.body);
      const screeningId = sanitizeId(input.screeningId);
      if (await store.findScreeningByScreeningId(screeningId)) throw conflict('Screening ID already exists');
      const record = await store.createScreening({
        screeningId,
        dateInterview: input.dateInterview ? new Date(input.dateInterview) : new Date(),
        healthFacility: input.healthFacility,
        dob: input.dob ? new Date(input.dob) : null,
        ageYears: input.ageYears ?? null,
        ageMonths: input.ageMonths ?? null,
        studyEligibility: input.studyEligibility ?? false,
        consented: input.consented ?? false,
        notes: input.notes ?? null,
        createdBy: user.initials,
        updatedBy: user.initials,
      });
      logInfo('screening.created', { screeningId: record.screeningId, actor: user.username });
      res.status(201).json(record);
    } catch (error) {
      next(error);
    }
  });

  api.post('/enrolments', async (req, res, next) => {
    try {
      const user = requireAuth(req);
      requireRole(user, ['DATA_MANAGER']);
      const input = enrolmentSchema.parse(req.body);
      const screening = await store.findScreeningByScreeningId(sanitizeId(input.screeningId));
      if (!screening) throw badRequest('Eligible screening not found');
      if (!(screening.studyEligibility && screening.consented)) throw badRequest('Screening is not eligible');
      if (await store.findEnrolmentByScreeningId(screening.screeningId)) throw conflict('Already enrolled');
      const record = await store.createEnrolment({
        screeningId: screening.screeningId,
        demographics: input.demographics ?? null,
        createdBy: user.initials,
        updatedBy: user.initials,
      });
      logInfo('enrolment.created', { screeningId: screening.screeningId, actor: user.username });
      res.status(201).json(record);
    } catch (error) {
      next(error);
    }
  });

  api.post('/deliveries', async (req, res, next) => {
    try {
      const user = requireAuth(req);
      requireRole(user, ['DATA_MANAGER']);
      const input = deliverySchema.parse(req.body);
      const screening = await store.findScreeningByScreeningId(sanitizeId(input.screeningId));
      if (!screening) throw badRequest('Screening not found');
      const enrolment = await store.findEnrolmentByScreeningId(screening.screeningId);
      if (!enrolment) throw badRequest('Enrolment required before delivery');
      if (await store.findDeliveryByScreeningId(screening.screeningId)) throw conflict('Already delivered');
      const record = await store.createDelivery({
        enrolmentId: enrolment.id,
        deliveryData: input.deliveryData ?? null,
        createdBy: user.initials,
        updatedBy: user.initials,
      });
      logInfo('delivery.created', { screeningId: screening.screeningId, actor: user.username });
      res.status(201).json(record);
    } catch (error) {
      next(error);
    }
  });

  api.post('/closeouts', async (req, res, next) => {
    try {
      const user = requireAuth(req);
      requireRole(user, ['DATA_MANAGER', 'FIELD_TECHNICIAN']);
      const input = closeoutSchema.parse(req.body);
      const screening = await store.findScreeningByScreeningId(sanitizeId(input.screeningId));
      if (!screening) throw badRequest('Screening not found');
      if (await store.findCloseoutByScreeningId(screening.screeningId)) throw conflict('Already closed out');
      const record = await store.createCloseout({
        screeningId: screening.screeningId,
        status: input.status,
        closeoutData: input.closeoutData ?? null,
        createdBy: user.initials,
        updatedBy: user.initials,
      });
      logInfo('closeout.created', { screeningId: screening.screeningId, actor: user.username });
      res.status(201).json(record);
    } catch (error) {
      next(error);
    }
  });

  app.use(['/api', '/api/v1'], api);

  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (error instanceof HttpError) {
      res.status(error.status).json({ error: error.message });
      return;
    }
    if (error instanceof Error) {
      logError(error.message, { stack: error.stack });
      res.status(500).json({ error: 'Internal server error' });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  });

  app.get('*', (_req, res) => {
    if (config.frontendDist) {
      const indexPath = path.join(config.frontendDist, 'index.html');
      if (fs.existsSync(indexPath)) return res.sendFile(indexPath);
    }
    res.json({ ok: true, service: 'kemri-influenza-api' });
  });

  return app;
}