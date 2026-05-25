import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { AuthenticatedUser, Role, UserRecord } from './types';
import { unauthorized } from './errors';

export function hashPassword(password: string) {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, passwordHash: string) {
  return bcrypt.compareSync(password, passwordHash);
}

export function signToken(user: AuthenticatedUser, secret: string, expiresIn: string) {
  return jwt.sign(user, secret, { subject: user.id, expiresIn: expiresIn as jwt.SignOptions['expiresIn'] });
}

export function decodeToken(token: string, secret: string) {
  const decoded = jwt.verify(token, secret) as AuthenticatedUser & jwt.JwtPayload;
  return {
    id: decoded.id,
    username: decoded.username,
    role: decoded.role,
    initials: decoded.initials,
  } satisfies AuthenticatedUser;
}

export function requireRole(user: AuthenticatedUser | null, allowed: Role[]) {
  if (!user) throw unauthorized();
  if (!allowed.includes(user.role)) {
    throw unauthorized('Insufficient permissions');
  }
}

export function mapUser(user: UserRecord): AuthenticatedUser {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    initials: user.initials,
  };
}