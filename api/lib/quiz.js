const crypto = require('crypto');
const { COMPANY_EMAIL_PATTERN, getTransporter, escapeHtml } = require('./mail');

const QUIZ_TITLE = '毅誠電子 員工保密意識宣導測驗';
const QUESTIONS_PER_ROUND = 5;
const POINTS_PER_QUESTION = 20;
const MAX_SCORE = QUESTIONS_PER_ROUND * POINTS_PER_QUESTION;
const PASS_SCORE = 80;
const MAX_ATTEMPT = 99;

const TYPE_NAMES = { single: '單選題', multiple: '複選題' };
const NUMERALS = ['一', '二', '三', '四', '五'];

const explain = (intro, points = [], outro = '') => ({ intro, points, outro });
const opts = (a, b, c, d) => [
  { key: 'A', text: a },
  { key: 'B', text: b },
  { key: 'C', text: c },
  { key: 'D', text: d },
];

const QUESTIONS = [
  {
    id: 'q01',
    type: 'single',
    topic: '商業機密範疇',
    prompt: '依據公司的保密規範，下列何者不屬於商業機密的保護範疇？',
    options: opts(
      '產品研發計畫與製造過程技術文件',
      '客戶名單與客戶詳細資訊',
      '個人薪資、獎金與公司內部組織架構',
      '已公開發布於官方網站的宣傳廣告'
    ),
    answer: ['D'],
    explanation: explain(
      '公司的商業機密範疇包含：',
      [
        '商業計畫：業務目標、商業策略、計劃預算、內部組織架構、產品研發計畫、市場營銷、人力資源。',
        '客戶資料：客戶名單與客戶資訊。',
        '薪資資訊：個人薪資及獎金。',
        '技術資訊與知識產權：產品設計、製造過程、技術文件，以及專利、商標、著作權和商業秘密。',
      ],
      '已公開發布於官方網站的文案屬於公開資訊，不屬於商業機密。'
    ),
  },
  {
    id: 'q02',
    type: 'single',
    topic: '洩漏商業機密的後果',
    prompt: '若員工洩漏公司的商業機密，不會導致下列哪一種情況？',
    options: opts(
      '企業競爭優勢受損，並可能失去客戶與市場',
      '損害客戶及投資者對公司的信任，引發公眾批評',
      '違規員工需承擔法律責任與賠償責任，甚至可能遭受解雇',
      '自動提升公司在業界的品牌形象與聲譽'
    ),
    answer: ['D'],
    explanation: explain('洩漏商業機密會嚴重損害企業競爭優勢，破壞客戶與投資者對公司的信任並引發批評；同時會產生法律責任、損害賠償責任、經濟損失，違規員工亦可能遭受解雇。只有落實商業保密，才能維護公司的品牌形象與聲譽。'),
  },
  {
    id: 'q03',
    type: 'single',
    topic: '薪資與組織架構保密規範',
    prompt: '關於「薪資與公司組織架構保密」的敘述，下列何者不正確？',
    options: opts(
      '薪資保密能保護員工個人隱私與權益',
      '薪資保密有助於確保薪資政策公平公正，防止因薪資差異引發爭議',
      '洩露薪資與組織架構可能遭其他公司利用來制定競爭策略，帶來競爭風險',
      '只要私下關係良好，員工可以互相打聽或分享薪資金額'
    ),
    answer: ['D'],
    explanation: explain('公司明確規定員工應做到不分享及不打聽他人薪資。實施薪資保密是為了保障員工個人隱私、維護薪資政策的公平公正並減少爭議；此外，薪資及組織架構屬於商業保密範疇，外洩將面臨競爭對手利用該資訊制定競爭策略的風險。'),
  },
  {
    id: 'q04',
    type: 'multiple',
    topic: '保密 7 個守則',
    prompt: '下列哪些行為符合公司規定的「保密 7 個守則」？（多選）',
    options: opts(
      '離職時將自己參與製作的公司文件儲存於私人隨身碟帶走',
      '將紙本機密資訊妥善存放於保險櫃或密碼鎖保險箱中',
      '對電子機密資訊與文件進行適當加密',
      '在搭乘大眾運輸工具或咖啡廳等公共場合開會討論機密內容並開啟電腦處理'
    ),
    answer: ['B', 'C'],
    explanation: explain(
      '依據公司保密 7 個守則：',
      [
        '存放安全：應將機密資訊存放於保險櫃或密碼鎖保險箱等安全地點。',
        '文件加密：未對機密資訊進行加密屬於違規行為。',
      ],
      '選項 (A) 屬於盜取行為，守則明定離職不可將公司文件資料帶走；選項 (D) 違反了不在公共場合談論機密資訊或使用設備的守則。'
    ),
  },
  {
    id: 'q05',
    type: 'single',
    topic: '商業計畫範疇',
    prompt: '下列何者屬於公司「商業計畫」類別的商業機密範疇？',
    options: opts('專利與著作權', '業務目標、商業策略與計劃預算', '產品製造過程與技術文件', '公司營收與稅務狀況'),
    answer: ['B'],
    explanation: explain('依據保密宣導教材，商業計畫範疇包含業務目標、商業策略、計劃預算、內部組織架構、產品研發計畫、市場營銷及人力資源。(A) 屬於知識產權；(C) 屬於技術資訊；(D) 屬於財務資訊。'),
  },
  {
    id: 'q06',
    type: 'single',
    topic: '技術資訊保密',
    prompt: '關於「技術資訊」的保密範疇，下列何者包含在內？',
    options: opts('市場營銷策略', '客戶名單與聯絡方式', '產品設計、製造過程與技術文件', '個人薪資與獎金明細'),
    answer: ['C'],
    explanation: explain('公司的技術資訊包含產品設計、製造過程及技術文件。(A) 屬於商業計畫；(B) 屬於客戶資料；(D) 屬於薪資資訊。'),
  },
  {
    id: 'q07',
    type: 'single',
    topic: '知識產權類別',
    prompt: '下列何者不屬於公司「知識產權」保密保護的範疇？',
    options: opts('專利與商標', '著作權', '商業秘密', '官方網站公開宣傳文案'),
    answer: ['D'],
    explanation: explain('知識產權包含專利、商標、著作權和商業秘密。官方網站公開發布的宣傳文案已屬公開資訊，不屬於保護的知識產權商業機密。'),
  },
  {
    id: 'q08',
    type: 'single',
    topic: '財務資訊範疇',
    prompt: '下列何者屬於公司「財務資訊」保密項目的內容？',
    options: opts('財務狀況、營收、成本與稅務資料', '人力資源配置表', '客戶滿意度調查', '產品研發進度計畫'),
    answer: ['A'],
    explanation: explain('財務資訊包含財務狀況、營收、成本及稅務等方面的資料。人力資源與研發計畫屬於商業計畫；客戶滿意度調查屬於客戶資料範疇。'),
  },
  {
    id: 'q09',
    type: 'single',
    topic: '客戶資料保護',
    prompt: '下列關於「客戶資料」保密範疇的敘述，何者正確？',
    options: opts(
      '只有客戶的銀行帳號屬於機密，客戶姓名不需保密',
      '客戶名單與客戶資訊均屬於商業機密範疇',
      '只要客戶同意即可將其名單販售給第三方',
      '退會或離職客戶的資料不屬於保密範疇'
    ),
    answer: ['B'],
    explanation: explain('公司的保密範疇中，客戶名單及客戶資訊均屬於受保護的客戶資料商業機密。'),
  },
  {
    id: 'q10',
    type: 'single',
    topic: '組織架構與人力資源',
    prompt: '公司的「內部組織架構」與「人力資源」資料在保密分類中屬於哪一類？',
    options: opts('技術資訊', '商業計畫', '財務資訊', '知識產權'),
    answer: ['B'],
    explanation: explain('內部組織架構與人力資源資料均屬於商業計畫的保密範疇。'),
  },
  {
    id: 'q11',
    type: 'single',
    topic: '商業機密總體概念',
    prompt: '關於商業機密總體範疇的敘述，下列何者不正確？',
    options: opts(
      '商業機密涵蓋商業計畫、客戶資料、薪資資訊、知識產權、財務資訊及技術資訊',
      '個人薪資與獎金不屬於商業機密',
      '產品設計與製造過程屬於技術機密',
      '商業策略與計畫預算屬於商業計畫機密'
    ),
    answer: ['B'],
    explanation: explain('個人薪資及獎金明確列為公司的薪資資訊商業機密。因此 (B) 的敘述不正確。'),
  },
  {
    id: 'q12',
    type: 'single',
    topic: '防範模仿與抄襲',
    prompt: '落實商業保密對公司在市場經營上的好處為何？',
    options: opts('降低員工加班時數', '避免其他公司模仿與抄襲，維護企業競爭優勢', '減少辦公室耗材使用', '提高產品銷售價格'),
    answer: ['B'],
    explanation: explain('商業保密可以避免其他公司模仿和抄襲，防止企業競爭優勢受損。'),
  },
  {
    id: 'q13',
    type: 'single',
    topic: '法律義務與規範',
    prompt: '關於商業保密與法律規範的關係，下列何者正確？',
    options: opts(
      '保密僅為公司內部道德要求，不具法律約束力',
      '商業保密屬於法律保護範疇，員工有義務保護商業保密並遵守法規',
      '只有高階主管才需要遵守保密法規',
      '離職後保密法規自動失效'
    ),
    answer: ['B'],
    explanation: explain('商業保密是法律保護的範疇，員工有義務保護商業保密並嚴格遵守相關法規。'),
  },
  {
    id: 'q14',
    type: 'single',
    topic: '外部信譽與信任',
    prompt: '若公司發生商業機密洩漏事故，對外部利害關係人會造成什麼直接影響？',
    options: opts('增加股東分紅', '影響客戶與投資者對公司的信任，並引發公眾批評', '提升品牌聲譽', '吸引更多潛在投資者'),
    answer: ['B'],
    explanation: explain('洩漏商業機密會嚴重影響客戶和投資者對公司的信任，並引發公眾的批評；做好保密才能確保公司的品牌形象和聲譽。'),
  },
  {
    id: 'q15',
    type: 'single',
    topic: '違規員工責任與處分',
    prompt: '員工若違規洩漏公司商業機密，可能面臨下列哪些處分與責任？',
    options: opts('僅需口頭警告', '需承擔法律責任與損害賠償責任，且可能遭受解雇', '無需承擔任何經濟賠償', '僅暫停年終獎金發放'),
    answer: ['B'],
    explanation: explain('洩漏商業機密可能會導致法律責任和損害賠償責任，嚴重違規的員工可能因此遭受解雇。'),
  },
  {
    id: 'q16',
    type: 'single',
    topic: '經濟與市場損失',
    prompt: '下列何者不屬於洩漏商業機密可能帶給公司的直接損失？',
    options: opts('失去客戶與市場', '產生重大經濟損失', '企業競爭優勢受損', '獲得市場免費宣傳效益'),
    answer: ['D'],
    explanation: explain('洩漏機密會導致失去客戶、失去市場、經濟損失及企業競爭優勢受損，絕非獲得免費宣傳。'),
  },
  {
    id: 'q17',
    type: 'single',
    topic: '保密宣導核心理念',
    prompt: '公司的保密宣導中，強調「我們都不對外透漏公司內部資訊」的核心理念是什麼？',
    options: opts('保護公司 = 保護自己', '業績第一 = 利益至上', '效率優先 = 簡化流程', '創新研發 = 共享資源'),
    answer: ['A'],
    explanation: explain('宣導教材明確強調：大家都是公司重要的一員，不對外透漏內部資訊，落實「保護公司 = 保護自己」。'),
  },
  {
    id: 'q18',
    type: 'single',
    topic: '薪資保密對個人的保護',
    prompt: '實施薪資保密對員工個人層面最直接的作用是什麼？',
    options: opts('增加個人休假天數', '避免薪資資訊被外界知曉，確保個人隱私與權益', '確保每位員工薪資完全相同', '方便員工向主管要求加薪'),
    answer: ['B'],
    explanation: explain('薪資保密是為了避免員工的薪資資訊被外界知曉，進而確保員工個人的隱私及權益。'),
  },
  {
    id: 'q19',
    type: 'single',
    topic: '薪資保密對管理的意義',
    prompt: '實施薪資保密在公司整體管理上有何重要目的？',
    options: opts('隱瞞公司的財務虧損', '確保薪資政策公平公正，防止因薪資差異引發爭議', '減少薪資發放的作業手續', '防止員工比較各部門工作量'),
    answer: ['B'],
    explanation: explain('薪資保密可以確保公司的薪資政策公平公正，有效防止公司因薪資差異引起的爭議。'),
  },
  {
    id: 'q20',
    type: 'single',
    topic: '員工對薪資的行為守則',
    prompt: '依據公司規定，員工在日常工作交流中對薪資應遵守什麼原則？',
    options: opts('私下與友好同事互相討論薪資', '不分享及不打聽他人薪資', '僅能主動向新進員工透露薪資', '在社群媒體匿名分享薪資單'),
    answer: ['B'],
    explanation: explain('公司明確規定，所有員工請做到「不分享及不打聽他人薪資」。'),
  },
  {
    id: 'q21',
    type: 'single',
    topic: '薪資與組織架構的競爭風險',
    prompt: '為何「薪資及公司組織架構」洩露會給公司帶來競爭風險？',
    options: opts(
      '競爭對手會複製相同的薪資發放系統',
      '其他公司可能利用這些資訊制定競爭策略，影響公司的商業利益',
      '導致公司無法招募新員工',
      '造成公司股價即時下跌'
    ),
    answer: ['B'],
    explanation: explain('薪資及公司組織架構屬於商業機密，資訊洩露可能導致競爭風險，其他公司可能利用這些資訊制定競爭策略，損害公司的商業利益。'),
  },
  {
    id: 'q22',
    type: 'single',
    topic: '薪資保密迷思辨析',
    prompt: '下列關於薪資與組織架構保密的觀念，何者錯誤？',
    options: opts(
      '薪資與組織架構均屬於公司的商業機密',
      '同事之間私下關係好即可交換薪資資訊',
      '洩露組織架構可能遭競業對手利用',
      '不打聽他人薪資有助於維持團隊和諧'
    ),
    answer: ['B'],
    explanation: explain('不論交情如何，員工均應恪守不分享、不打聽他人薪資的規定，因為薪資與組織架構均屬商業保密範疇。'),
  },
  {
    id: 'q23',
    type: 'single',
    topic: '守則一——不盜取機密文件',
    prompt: '關於守則「不盜取機密文件或資料」，下列何者屬於最嚴重的違規行為，且離職時絕不可做？',
    options: opts(
      '離職時將自己參與製作的公司文件與資料複製帶走',
      '離職時辦理辦公設備交接',
      '離職前將個人私人照片清理乾淨',
      '離職時歸還公司識別證'
    ),
    answer: ['A'],
    explanation: explain('未經授權盜取機密文件或資料是最嚴重的保密違規行為；守則明確規定：離職不可將公司文件資料帶走。'),
  },
  {
    id: 'q24',
    type: 'single',
    topic: '守則二——不洩露機密資訊',
    prompt: '依據守則「不洩露機密資訊」，下列哪種行為構成嚴重違規？',
    options: opts(
      '向未獲授權的他人透露機密資訊（包含口頭或書面方式）',
      '向主管報告工作進度',
      '在加密的內部系統中儲存工作檔案',
      '參加公司內部舉辦的保密培訓'
    ),
    answer: ['A'],
    explanation: explain('向他人透露機密資訊，無論是以口頭或書面方式，均屬於嚴重的保密違規行為。'),
  },
  {
    id: 'q25',
    type: 'single',
    topic: '守則三——不使用未經授權資訊',
    prompt: '關於「不使用未經授權的機密資訊」守則，下列敘述何者正確？',
    options: opts(
      '只要是為了公司利益，使用未經授權的機密檔案不算違規',
      '未經授權使用機密資訊或機密文件，會導致機密洩露的風險',
      '收到他人誤傳的機密郵件可以自由轉發',
      '未授權資訊若未印成紙本即不算違規'
    ),
    answer: ['B'],
    explanation: explain('未經授權使用機密資訊或機密文件，同樣會帶來機密洩露的風險，屬於違規行為。'),
  },
  {
    id: 'q26',
    type: 'single',
    topic: '守則四——公共場合保密',
    prompt: '下列何種行為違反了「不在公共場合下談論機密資訊或使用設備」的守則？',
    options: opts(
      '在獨立的封閉會議室中討論專案技術細節',
      '在高鐵上或開放式咖啡廳與同事大聲討論客戶資訊及開立電腦處理機密文件',
      '在家中獨立書房加密連線處理公務',
      '在公司內部管制區使用公務電腦'
    ),
    answer: ['B'],
    explanation: explain('在公開場合（如公共運輸、咖啡廳等）談論機密資訊或開啟電腦使用，容易導致機密洩露，嚴格禁止。'),
  },
  {
    id: 'q27',
    type: 'single',
    topic: '守則五——安全保管存放',
    prompt: '依據守則「請將機密資訊放在安全的地方」，實體紙本機密文件的正確保管方式為何？',
    options: opts(
      '隨意放置於辦公桌面上方便隨時翻閱',
      '存放於保險櫃、密碼鎖保險箱等安全地點',
      '疊放在辦公室未鎖門的回收櫃旁',
      '放在個人茶水間置物櫃中'
    ),
    answer: ['B'],
    explanation: explain('應將機密資訊放在保險櫃、密碼鎖保險箱等安全地點；未進行適當保管屬於保密違規行為。'),
  },
  {
    id: 'q28',
    type: 'single',
    topic: '守則六——文件加密保護',
    prompt: '關於電子檔案的保密要求，下列何者屬於違規行為？',
    options: opts(
      '傳送含敏感資料的檔案前設定密碼加密',
      '將機密資訊文件存放在需要權限驗證的加密資料夾',
      '未對機密資訊文件進行加密即直接儲存或發送',
      '定期變更機密檔案的存取密碼'
    ),
    answer: ['C'],
    explanation: explain('守則規定：沒有對機密資訊文件進行加密也是保密違規行為。'),
  },
  {
    id: 'q29',
    type: 'single',
    topic: '守則七——處理過程保持警惕',
    prompt: '員工在電腦上處理或開啟機密文件時，依據守則「保持警惕」的要求，應做何防範？',
    options: opts(
      '確保周圍環境沒有未經授權的人員窺視',
      '調整螢幕亮度至最高以方便查看',
      '開啟音響播放音樂放鬆心情',
      '將螢幕畫面截圖分享至部門通訊群組'
    ),
    answer: ['A'],
    explanation: explain('處理機密資訊的過程需保持警惕，例如在電腦上打開機密文件時，應該確保周圍環境沒有未經授權者。'),
  },
];

const QUESTION_MAP = new Map(QUESTIONS.map((q) => [q.id, q]));

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function labelFor(question, index) {
  return `第${NUMERALS[index] || index + 1}題（${TYPE_NAMES[question.type]}）：${question.topic}`;
}

function pickQuestions(excludeIds = []) {
  const excluded = new Set(excludeIds);
  const fresh = shuffle(QUESTIONS.filter((q) => !excluded.has(q.id)));
  const reused = shuffle(QUESTIONS.filter((q) => excluded.has(q.id)));
  return [...fresh, ...reused].slice(0, QUESTIONS_PER_ROUND);
}

function getPublicQuiz(excludeIds) {
  return {
    title: QUIZ_TITLE,
    bankSize: QUESTIONS.length,
    maxScore: MAX_SCORE,
    passScore: PASS_SCORE,
    pointsPerQuestion: POINTS_PER_QUESTION,
    questions: pickQuestions(excludeIds).map((q, index) => ({
      id: q.id,
      type: q.type,
      label: labelFor(q, index),
      prompt: q.prompt,
      options: q.options,
    })),
  };
}

function parseExcludeIds(value) {
  if (typeof value !== 'string') return [];
  return value.split(',').map((id) => id.trim()).filter((id) => QUESTION_MAP.has(id));
}

function normalizeChoice(value) {
  const list = Array.isArray(value) ? value : [value];
  return [...new Set(list.filter((v) => typeof v === 'string').map((v) => v.trim().toUpperCase()))].sort();
}

function validateSubmission({ name, email, attempt, questionIds, answers }) {
  if (typeof name !== 'string' || !name.trim()) {
    return '請填寫姓名';
  }
  if (name.trim().length > 50) {
    return '姓名不可超過 50 字';
  }
  if (typeof email !== 'string' || !COMPANY_EMAIL_PATTERN.test(email.trim())) {
    return '請填寫有效的公司信箱（例如：name@trustteks.com）';
  }
  if (!Number.isInteger(attempt) || attempt < 1 || attempt > MAX_ATTEMPT) {
    return '測驗資料有誤，請重新整理頁面';
  }
  if (
    !Array.isArray(questionIds)
    || questionIds.length !== QUESTIONS_PER_ROUND
    || new Set(questionIds).size !== QUESTIONS_PER_ROUND
    || questionIds.some((id) => !QUESTION_MAP.has(id))
  ) {
    return '測驗資料有誤，請重新整理頁面';
  }
  if (!answers || typeof answers !== 'object') {
    return '請完成所有題目';
  }

  for (const [index, id] of questionIds.entries()) {
    const question = QUESTION_MAP.get(id);
    const validKeys = question.options.map((o) => o.key);
    const chosen = normalizeChoice(answers[id]);
    const label = `第${NUMERALS[index]}題`;
    if (chosen.length === 0 || chosen.some((k) => !validKeys.includes(k))) {
      return `請作答${label}`;
    }
    if (question.type === 'single' && chosen.length !== 1) {
      return `${label}為單選題`;
    }
  }

  return null;
}

function gradeSubmission(questionIds, answers) {
  let score = 0;

  const results = questionIds.map((id, index) => {
    const question = QUESTION_MAP.get(id);
    const chosen = normalizeChoice(answers[id]);
    const expected = [...question.answer].sort();
    const correct = chosen.length === expected.length && chosen.every((k, i) => k === expected[i]);
    if (correct) {
      score += POINTS_PER_QUESTION;
    }

    return {
      id,
      type: question.type,
      label: labelFor(question, index),
      prompt: question.prompt,
      options: question.options,
      yourAnswer: chosen,
      correctAnswer: expected,
      correct,
      explanation: question.explanation,
    };
  });

  return {
    score,
    maxScore: MAX_SCORE,
    passScore: PASS_SCORE,
    passed: score >= PASS_SCORE,
    results,
  };
}

function formatChoice(keys) {
  return keys.map((k) => `(${k})`).join('、');
}

async function sendQuizEmail({ name, email, attempt, grade }) {
  const to = process.env.QUIZ_TO_EMAIL || process.env.FEEDBACK_TO_EMAIL || 'trustteks_yt@trustteks.com';
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  const submittedAt = new Date().toLocaleString('zh-TW', {
    timeZone: 'Asia/Taipei',
    hour12: false,
  });
  const status = grade.passed ? '通過' : `未通過（需 ${grade.passScore} 分以上）`;

  const textLines = [
    QUIZ_TITLE,
    '',
    `提交時間：${submittedAt}`,
    `姓名：${name}`,
    `公司信箱：${email}`,
    `作答次數：第 ${attempt} 次`,
    `得分：${grade.score} / ${grade.maxScore}`,
    `結果：${status}`,
    '',
  ];

  const cell = 'border:1px solid #ccc;padding:8px;text-align:left;vertical-align:top;';
  const td = (content, extra = '') => `<td style="${cell}${extra}">${content}</td>`;

  const rows = grade.results.map((r) => {
    const verdict = r.correct ? '正確' : '錯誤';
    textLines.push(
      `${r.label}`,
      `  題目：${r.prompt}`,
      `  作答：${formatChoice(r.yourAnswer)}`,
      `  正解：${formatChoice(r.correctAnswer)}`,
      `  判定：${verdict}`,
      ''
    );
    const color = r.correct ? '#1b6b2f' : '#a30000';
    const question = `<strong>${escapeHtml(r.label)}</strong><br>${escapeHtml(r.prompt)}`;
    return `<tr>${td(question)}${td(formatChoice(r.yourAnswer))}${td(formatChoice(r.correctAnswer))}${td(verdict, `color:${color};font-weight:bold;`)}</tr>`;
  });

  const table = '<table style="border-collapse:collapse;width:100%;font-size:14px;">'
    + `<tr style="background:#f4f4f4;"><th style="${cell}">題目</th><th style="${cell}">作答</th><th style="${cell}">正解</th><th style="${cell}">判定</th></tr>`
    + rows.join('')
    + '</table>';

  const statusColor = grade.passed ? '#1b6b2f' : '#a30000';

  await getTransporter().sendMail({
    from,
    to,
    subject: `[TrustTeks 教育訓練] 保密意識宣導測驗 - ${name}（第 ${attempt} 次，${grade.score}/${grade.maxScore}，${grade.passed ? '通過' : '未通過'}）`,
    text: textLines.join('\n'),
    html: [
      `<h2>${QUIZ_TITLE}</h2>`,
      `<p><strong>提交時間：</strong>${submittedAt}</p>`,
      `<p><strong>姓名：</strong>${escapeHtml(name)}</p>`,
      `<p><strong>公司信箱：</strong>${escapeHtml(email)}</p>`,
      `<p><strong>作答次數：</strong>第 ${attempt} 次</p>`,
      `<p><strong>得分：</strong>${grade.score} / ${grade.maxScore}</p>`,
      `<p><strong>結果：</strong><span style="color:${statusColor};font-weight:bold;">${status}</span></p>`,
      table,
    ].join(''),
  });
}

module.exports = {
  getPublicQuiz,
  parseExcludeIds,
  validateSubmission,
  gradeSubmission,
  sendQuizEmail,
};
