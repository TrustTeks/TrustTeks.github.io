const MAX_ATTEMPTS = Number.parseInt(process.env.STAFF_LOGIN_MAX_ATTEMPTS || '5', 10);
const LOCKOUT_MS = Number.parseInt(process.env.STAFF_LOGIN_LOCKOUT_MINUTES || '15', 10) * 60 * 1000;

const attempts = new Map();

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }

  if (typeof req.headers['x-client-ip'] === 'string' && req.headers['x-client-ip'].trim()) {
    return req.headers['x-client-ip'].trim();
  }

  return 'unknown';
}

function cleanupExpired() {
  const now = Date.now();
  for (const [key, record] of attempts.entries()) {
    if (record.lockedUntil && record.lockedUntil <= now && record.count === 0) {
      attempts.delete(key);
    }
  }
}

function getLockoutStatus(ip) {
  cleanupExpired();
  const record = attempts.get(ip);
  const now = Date.now();

  if (!record) {
    return {
      locked: false,
      failedCount: 0,
      remainingAttempts: MAX_ATTEMPTS,
      maxAttempts: MAX_ATTEMPTS,
    };
  }

  if (record.lockedUntil && record.lockedUntil > now) {
    const retryAfterMinutes = Math.ceil((record.lockedUntil - now) / 60000);
    return {
      locked: true,
      retryAfterMinutes,
      failedCount: record.count,
      remainingAttempts: 0,
      maxAttempts: MAX_ATTEMPTS,
    };
  }

  if (record.lockedUntil && record.lockedUntil <= now) {
    attempts.delete(ip);
    return {
      locked: false,
      failedCount: 0,
      remainingAttempts: MAX_ATTEMPTS,
      maxAttempts: MAX_ATTEMPTS,
    };
  }

  return {
    locked: false,
    failedCount: record.count,
    remainingAttempts: Math.max(0, MAX_ATTEMPTS - record.count),
    maxAttempts: MAX_ATTEMPTS,
  };
}

function recordFailedAttempt(ip) {
  cleanupExpired();
  const now = Date.now();
  const record = attempts.get(ip) || { count: 0, lockedUntil: null };
  record.count += 1;

  if (record.count >= MAX_ATTEMPTS) {
    record.lockedUntil = now + LOCKOUT_MS;
    attempts.set(ip, record);
    return {
      locked: true,
      retryAfterMinutes: Math.ceil(LOCKOUT_MS / 60000),
      failedCount: record.count,
      remainingAttempts: 0,
      maxAttempts: MAX_ATTEMPTS,
    };
  }

  attempts.set(ip, record);
  return {
    locked: false,
    failedCount: record.count,
    remainingAttempts: MAX_ATTEMPTS - record.count,
    maxAttempts: MAX_ATTEMPTS,
  };
}

function clearAttempts(ip) {
  attempts.delete(ip);
}

module.exports = {
  getClientIp,
  getLockoutStatus,
  recordFailedAttempt,
  clearAttempts,
};
