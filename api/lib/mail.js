const nodemailer = require('nodemailer');

const VALID_CATEGORIES = ['制度', '福利', '工作環境', '公司活動', '其他'];
const MAX_CONTENT_LENGTH = 5000;
const COMPANY_EMAIL_PATTERN = /^[^\s@]+@trustteks\.com$/i;

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number.parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    throw new Error('SMTP settings are not fully configured');
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: { user, pass },
  });
}

function validateFeedback({ category, content, needReply, replyEmail }) {
  if (!VALID_CATEGORIES.includes(category)) {
    return '請選擇有效的分類';
  }

  if (typeof content !== 'string' || !content.trim()) {
    return '請填寫意見內容';
  }

  if (content.trim().length > MAX_CONTENT_LENGTH) {
    return `意見內容不可超過 ${MAX_CONTENT_LENGTH} 字`;
  }

  if (needReply === true || needReply === 'yes') {
    if (typeof replyEmail !== 'string' || !replyEmail.trim()) {
      return '若需要回覆，請填寫公司信箱';
    }
    if (!COMPANY_EMAIL_PATTERN.test(replyEmail.trim())) {
      return '請填寫有效的公司信箱（例如：name@trustteks.com）';
    }
  } else if (replyEmail && replyEmail.trim() && !COMPANY_EMAIL_PATTERN.test(replyEmail.trim())) {
    return '請填寫有效的公司信箱（例如：name@trustteks.com）';
  }

  return null;
}

async function sendFeedbackEmail({ category, content, needReply, replyEmail }) {
  const to = process.env.FEEDBACK_TO_EMAIL || 'trustteks_yt@trustteks.com';
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  const submittedAt = new Date().toLocaleString('zh-TW', {
    timeZone: 'Asia/Taipei',
    hour12: false,
  });

  const transporter = getTransporter();
  const trimmedContent = content.trim();
  const wantsReply = needReply === true || needReply === 'yes';
  const trimmedReplyEmail = typeof replyEmail === 'string' ? replyEmail.trim() : '';

  await transporter.sendMail({
    from,
    to,
    subject: `[TrustTeks 員工意見] ${category}`,
    text: [
      'TrustTeks 員工意見反映',
      '',
      `提交時間：${submittedAt}`,
      `分類：${category}`,
      `需要回覆：${wantsReply ? `是（聯絡信箱：${trimmedReplyEmail}）` : '否'}`,
      '',
      '意見內容：',
      trimmedContent,
      '',
      '---',
      wantsReply
        ? '此信件由員工專區轉送。提交者選擇提供公司信箱以便回覆，系統未另行記錄其他身分資訊。'
        : '此信件由員工專區匿名轉送，系統未記錄提交者身分。',
    ].join('\n'),
    html: [
      '<h2>TrustTeks 員工意見反映</h2>',
      `<p><strong>提交時間：</strong>${submittedAt}</p>`,
      `<p><strong>分類：</strong>${category}</p>`,
      `<p><strong>需要回覆：</strong>${wantsReply ? `是（聯絡信箱：${escapeHtml(trimmedReplyEmail)}）` : '否'}</p>`,
      '<p><strong>意見內容：</strong></p>',
      `<p style="white-space:pre-wrap;">${escapeHtml(trimmedContent)}</p>`,
      '<hr>',
      `<p style="color:#666;font-size:12px;">${wantsReply
        ? '此信件由員工專區轉送。提交者選擇提供公司信箱以便回覆，系統未另行記錄其他身分資訊。'
        : '此信件由員工專區匿名轉送，系統未記錄提交者身分。'}</p>`,
    ].join(''),
  });
}

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

module.exports = {
  VALID_CATEGORIES,
  MAX_CONTENT_LENGTH,
  COMPANY_EMAIL_PATTERN,
  getTransporter,
  escapeHtml,
  validateFeedback,
  sendFeedbackEmail,
};
