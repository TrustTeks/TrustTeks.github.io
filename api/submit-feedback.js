const { validateSessionToken } = require('./lib/session');
const { validateFeedback, sendFeedbackEmail } = require('./lib/mail');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    const token = req.headers['x-staff-token'];
    if (!validateSessionToken(token)) {
      return res.status(401).json({ ok: false, error: '登入已過期，請重新輸入密碼' });
    }

    const { category, content, needReply, replyEmail } = req.body || {};
    const validationError = validateFeedback({ category, content, needReply, replyEmail });
    if (validationError) {
      return res.status(400).json({ ok: false, error: validationError });
    }

    await sendFeedbackEmail({ category, content, needReply, replyEmail });

    return res.status(200).json({
      ok: true,
      message: '意見已送出，感謝您的回饋',
    });
  } catch (error) {
    console.error('submit-feedback failed:', error);
    return res.status(500).json({ ok: false, error: '送出失敗，請稍後再試或聯絡管理員' });
  }
};
