const crypto = require('crypto');

const SESSION_HOURS = 8;

function createSessionToken() {
  const secret = process.env.STAFF_ACCESS_PASSWORD;
  if (!secret) {
    throw new Error('STAFF_ACCESS_PASSWORD is not configured');
  }

  const expiry = Date.now() + SESSION_HOURS * 60 * 60 * 1000;
  const payload = expiry.toString();
  const signature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');

  return `${payload}.${signature}`;
}

function validateSessionToken(token) {
  if (!token || typeof token !== 'string') {
    return false;
  }

  const secret = process.env.STAFF_ACCESS_PASSWORD;
  if (!secret) {
    return false;
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return false;
  }

  const [payload, signature] = parts;
  const expiry = Number.parseInt(payload, 10);
  if (!Number.isFinite(expiry) || Date.now() > expiry) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expected, 'hex')
    );
  } catch {
    return false;
  }
}

function isValidPassword(password) {
  const expected = process.env.STAFF_ACCESS_PASSWORD;
  if (!expected || typeof password !== 'string') {
    return false;
  }

  if (password.length !== expected.length) {
    return false;
  }

  try {
    return crypto.timingSafeEqual(
      Buffer.from(password),
      Buffer.from(expected)
    );
  } catch {
    return false;
  }
}

module.exports = {
  createSessionToken,
  validateSessionToken,
  isValidPassword,
};
