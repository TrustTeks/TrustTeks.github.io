const { validateSessionToken } = require('./lib/session');
const {
  getPublicQuiz,
  parseExcludeIds,
  validateSubmission,
  gradeSubmission,
  sendQuizEmail,
} = require('./lib/quiz');

module.exports = async (req, res) => {
  if (!validateSessionToken(req.headers['x-staff-token'])) {
    return res.status(401).json({ ok: false, error: '登入已過期，請重新輸入密碼' });
  }

  if (req.method === 'GET') {
    const exclude = new URL(req.url, 'http://localhost').searchParams.get('exclude');
    return res.status(200).json({ ok: true, quiz: getPublicQuiz(parseExcludeIds(exclude)) });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    const { name, email, attempt, questionIds, answers } = req.body || {};
    const validationError = validateSubmission({ name, email, attempt, questionIds, answers });
    if (validationError) {
      return res.status(400).json({ ok: false, error: validationError });
    }

    const grade = gradeSubmission(questionIds, answers);
    await sendQuizEmail({ name: name.trim(), email: email.trim(), attempt, grade });

    return res.status(200).json({ ok: true, ...grade });
  } catch (error) {
    console.error('confidentiality-quiz failed:', error);
    return res.status(500).json({ ok: false, error: '送出失敗，請稍後再試或聯絡管理員' });
  }
};
