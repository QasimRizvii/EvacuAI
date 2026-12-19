/**
 * Prototype Authentication & Role-Based Access Service
 * Uses salted scrypt password hashing and HMAC-SHA256 signed tokens.
 * Note: For production deployments, set EVACUAI_AUTH_SECRET in the environment
 * and persist users in a secure database.
 */
const crypto = require('crypto');
const auditService = require('./audit.service');
const logger = require('../utils/logger');

const RUNTIME_SECRET = process.env.EVACUAI_AUTH_SECRET || crypto.randomBytes(32).toString('hex');
if (!process.env.EVACUAI_AUTH_SECRET) {
  logger.warn('[AuthService] EVACUAI_AUTH_SECRET not set; using ephemeral runtime signing key.');
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, stored) {
  const [salt, keyHex] = String(stored || '').split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function base64url(input) {
  return Buffer.from(input).toString('base64url');
}

function signToken(payload) {
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64url(
    JSON.stringify({
      ...payload,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
    })
  );
  const sig = crypto
    .createHmac('sha256', RUNTIME_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = crypto
    .createHmac('sha256', RUNTIME_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  if (sig.length !== expected.length) return null;
  const valid = crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  if (!valid) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

class AuthService {
  constructor() {
    this.users = new Map();
    this.emailIndex = new Map();
  }

  register({ name, email, phone = '', password, role = 'owner' }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!name || !normalizedEmail || !password || String(password).length < 6) {
      const err = new Error('Name, valid email, and password (min 6 chars) are required.');
      err.statusCode = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }
    if (this.emailIndex.has(normalizedEmail)) {
      const err = new Error('An account with this email already exists.');
      err.statusCode = 409;
      err.code = 'EMAIL_EXISTS';
      throw err;
    }

    const allowedRoles = ['owner', 'admin', 'responder', 'occupant'];
    const safeRole = allowedRoles.includes(role) ? role : 'owner';
    const user = {
      id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: String(name).trim(),
      email: normalizedEmail,
      phone: String(phone || '').trim(),
      role: safeRole,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    this.users.set(user.id, user);
    this.emailIndex.set(normalizedEmail, user.id);

    auditService.record({
      actor: user.email,
      role: user.role,
      action: 'USER_REGISTERED',
      resourceType: 'user',
      resourceId: user.id,
      details: { name: user.name },
    });

    const token = signToken({ sub: user.id, email: user.email, role: user.role, name: user.name });
    return { user: this.publicUser(user), token };
  }

  login({ email, password }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const userId = this.emailIndex.get(normalizedEmail);
    const user = userId ? this.users.get(userId) : null;
    if (!user || !verifyPassword(password, user.passwordHash)) {
      const err = new Error('Invalid email or password.');
      err.statusCode = 401;
      err.code = 'INVALID_CREDENTIALS';
      throw err;
    }

    auditService.record({
      actor: user.email,
      role: user.role,
      action: 'USER_LOGIN',
      resourceType: 'user',
      resourceId: user.id,
    });

    const token = signToken({ sub: user.id, email: user.email, role: user.role, name: user.name });
    return { user: this.publicUser(user), token };
  }

  authenticateHeader(authHeader) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const payload = verifyToken(authHeader.slice(7));
    if (!payload) return null;
    return this.users.get(payload.sub) ? this.publicUser(this.users.get(payload.sub)) : null;
  }

  publicUser(u) {
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      createdAt: u.createdAt,
    };
  }
}

module.exports = new AuthService();
