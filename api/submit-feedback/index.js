const { validateSessionToken } = require('../lib/session');
const { validateFeedback, sendFeedbackEmail } = require('../lib/mail');

module.exports = async function (context, req) {
  try {
    const token = req.headers['x-staff-token'];
    if (!validateSessionToken(token)) {
      context.res = {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
        body: { ok: false, error: '登入已過期，請重新輸入密碼' },
      };
      return;
    }

    const { category, content, needReply, replyEmail } = req.body || {};
    const validationError = validateFeedback({ category, content, needReply, replyEmail });
    if (validationError) {
      context.res = {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
        body: { ok: false, error: validationError },
      };
      return;
    }

    await sendFeedbackEmail({ category, content, needReply, replyEmail });

    context.res = {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: { ok: true, message: '意見已送出，感謝您的回饋' },
    };
  } catch (error) {
    context.log.error('submit-feedback failed:', error);
    context.res = {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
      body: { ok: false, error: '送出失敗，請稍後再試或聯絡管理員' },
    };
  }
};
