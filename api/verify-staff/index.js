const { createSessionToken, isValidPassword } = require('../lib/session');
const {
  getClientIp,
  getLockoutStatus,
  recordFailedAttempt,
  clearAttempts,
} = require('../lib/rate-limit');

function buildAttemptBody(status, error) {
  return {
    ok: false,
    error,
    failedAttempts: status.failedCount,
    remainingAttempts: status.remainingAttempts,
    maxAttempts: status.maxAttempts,
  };
}

module.exports = async function (context, req) {
  try {
    const clientIp = getClientIp(req);
    const lockoutStatus = getLockoutStatus(clientIp);

    if (lockoutStatus.locked) {
      context.res = {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
        body: buildAttemptBody(
          lockoutStatus,
          `登入失敗次數過多（已錯誤 ${lockoutStatus.failedCount} 次），請 ${lockoutStatus.retryAfterMinutes} 分鐘後再試`
        ),
      };
      return;
    }

    const password = req.body && req.body.password;

    if (!isValidPassword(password)) {
      const failure = recordFailedAttempt(clientIp);
      if (failure.locked) {
        context.res = {
          status: 429,
          headers: { 'Content-Type': 'application/json' },
          body: buildAttemptBody(
            failure,
            `登入失敗次數過多（已錯誤 ${failure.failedCount} 次），請 ${failure.retryAfterMinutes} 分鐘後再試`
          ),
        };
        return;
      }

      context.res = {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
        body: buildAttemptBody(
          failure,
          `密碼錯誤（已錯誤 ${failure.failedCount} 次，尚可嘗試 ${failure.remainingAttempts} 次）`
        ),
      };
      return;
    }

    clearAttempts(clientIp);

    context.res = {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: {
        ok: true,
        token: createSessionToken(),
      },
    };
  } catch (error) {
    context.log.error('verify-staff failed:', error);
    context.res = {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
      body: { ok: false, error: '伺服器設定錯誤，請聯絡管理員' },
    };
  }
};
