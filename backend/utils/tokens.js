import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      org: user.organization ? user.organization.toString() : null,
    },
    env.jwt.accessSecret,
    { expiresIn: env.jwt.accessExpiresIn }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwt.accessSecret);
}

export function generateRefreshTokenValue() {
  return crypto.randomBytes(48).toString('hex');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateRandomToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function refreshTokenExpiry(rememberMe = false) {
  const duration = rememberMe ? env.jwt.refreshExpiresInRememberMe : env.jwt.refreshExpiresIn;
  const match = /^(\d+)([smhd])$/.exec(duration);
  const ms = match
    ? Number(match[1]) * { s: 1000, m: 60000, h: 3600000, d: 86400000 }[match[2]]
    : 7 * 86400000;
  return new Date(Date.now() + ms);
}
