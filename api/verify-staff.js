const { createSessionToken, isValidPassword } = require('./lib/session');
const {
  getClientIp,
  getLockoutStatus,
  recordFailedAttempt,
  clearAttempts,
} = require('./lib/rate-limit');

function buildAttemptBody(status, error) {
  return {
    ok: false,
    error,
    failedAttempts: status.failedCount,
    remainingAttempts: status.remainingAttempts,
    maxAttempts: status.maxAttempts,
  };
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    const clientIp = getClientIp(req);
    const lockoutStatus = getLockoutStatus(clientIp);

    if (lockoutStatus.locked) {
      return res.status(429).json(
        buildAttemptBody(
          lockoutStatus,
          `登入失敗次數過多（已錯誤 ${lockoutStatus.failedCount} 次），請 ${lockoutStatus.retryAfterMinutes} 分鐘後再試`
        )
      );
    }

    const password = req.body && req.body.password;

    if (!isValidPassword(password)) {
      const failure = recordFailedAttempt(clientIp);
      if (failure.locked) {
        return res.status(429).json(
          buildAttemptBody(
            failure,
            `登入失敗次數過多（已錯誤 ${failure.failedCount} 次），請 ${failure.retryAfterMinutes} 分鐘後再試`
          )
        );
      }

      return res.status(401).json(
        buildAttemptBody(
          failure,
          `密碼錯誤（已錯誤 ${failure.failedCount} 次，尚可嘗試 ${failure.remainingAttempts} 次）`
        )
      );
    }

    clearAttempts(clientIp);
    return res.status(200).json({
      ok: true,
      token: createSessionToken(),
    });
  } catch (error) {
    console.error('verify-staff failed:', error);
    return res.status(500).json({ ok: false, error: '伺服器設定錯誤，請聯絡管理員' });
  }
};
