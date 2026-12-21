import { handCarePurposes, phraseKey } from "./hand-care.mjs";

// Whole phrases only. A partial match can lose a negation, a qualifier or
// a second indication. Unknown text stays intact for the device translator.
const phrases: Record<string, string[]> = {
  "보습": ["保湿", "保濕", "保湿用", "保湿ケア", "保湿补水", "dưỡng ẩm", "giữ ẩm", "moisturizing", "moisturising", "moisturizer"],
  "피부 보습": ["肌の保湿", "皮膚の保湿", "皮肤保湿", "皮膚保濕", "滋润肌肤", "dưỡng ẩm da", "dưỡng ẩm cho da", "skin moisturizer", "moisturizes skin"],
  "손 보습": ["手の保湿", "手肌の保湿", "手部保湿", "手部保濕", "dưỡng ẩm da tay", "dưỡng ẩm cho da tay", "hand moisturizer", "moisturizes hands", "hydratation des mains", "เพิ่มความชุ่มชื้นให้มือ"],
  "손 관리": ["ハンドケア", "手部护理", "手部護理", "chăm sóc da tay", "hand care", "handpflege", "soin des mains", "ดูแลมือ"],
  "건조한 손 보습": ["乾燥した手肌の保湿", "moisturizes dry hands", "for moisturizing dry hands"],
  "건조한 피부 보습": ["乾燥肌の保湿", "dưỡng ẩm cho da khô", "moisturizes dry skin", "moisturises dry skin"],
  "건조한 피부": ["乾燥肌", "皮肤干燥", "皮膚乾燥", "da khô", "dry skin", "for dry skin"],
  "자외선 차단": ["紫外線防止", "紫外線対策", "日やけ止め", "日焼け止め", "防晒", "防曬", "chống nắng", "sun protection", "sunscreen"],
  "뾰루지": ["吹き出物", "吹出物", "ふきでもの"],
  "여드름": ["ニキビ", "二キビ", "にきび", "痤疮", "痤瘡", "青春痘", "mụn trứng cá", "acne", "acne vulgaris", "for acne"],
  "여드름 치료": ["ニキビ治療", "にきびの治療", "祛痘", "治疗痤疮", "用于治疗痤疮", "治療痤瘡", "trị mụn trứng cá", "điều trị mụn trứng cá", "trị mụn", "acne treatment", "treatment of acne", "for the treatment of acne", "treats acne"],
  "가려움": ["かゆみ", "痒み", "瘙痒", "瘙癢", "ngứa", "itching"],
  "가려움 완화": ["かゆみ止め", "止痒", "止癢", "缓解瘙痒", "緩解瘙癢", "giảm ngứa", "itch relief", "relieves itching"],
  "벌레 물림": ["虫さされ", "虫刺され", "蚊虫叮咬", "蚊蟲叮咬", "côn trùng cắn", "insect bites", "bug bites"],
  "습진": ["湿疹", "濕疹", "chàm", "eczema"],
  "피부염": ["皮膚炎", "皮炎", "viêm da", "dermatitis"],
  "두통": ["頭痛", "头痛", "đau đầu", "headache", "headaches"],
  "근육통": ["筋肉痛", "肌肉疼痛", "đau cơ", "muscle pain", "muscle aches"],
  "관절통": ["関節痛", "关节痛", "關節痛", "đau khớp", "joint pain"],
  "허리 통증": ["腰痛", "đau lưng dưới", "lower back pain"],
  "어깨 결림": ["肩こり", "肩凝り"],
  "통증 완화": ["鎮痛", "止痛", "缓解疼痛", "緩解疼痛", "giảm đau", "pain relief", "relieves pain"],
  "해열": ["解熱", "退热", "退熱", "hạ sốt", "fever relief", "fever reducer"],
  "기침": ["せき", "咳", "咳嗽", "ho", "cough"],
  "콧물": ["鼻水", "流鼻涕", "sổ mũi", "runny nose"],
  "코막힘": ["鼻づまり", "鼻塞", "nghẹt mũi", "nasal congestion"],
  "인후통": ["のどの痛み", "咽喉痛", "đau họng", "sore throat"],
  "소화불량": ["消化不良", "khó tiêu", "indigestion"],
  "속쓰림": ["胸やけ", "ợ nóng", "heartburn"],
  "멀미": ["乗り物酔い", "晕车", "暈車", "say xe", "motion sickness"],
};

const dictionary = new Map(Object.entries({ ...phrases, ...handCarePurposes }).flatMap(([ko, labels]) =>
  labels.map(label => [label, ko] as const)));

export function translateKnownPurpose(text: string): string | undefined {
  const normalized = phraseKey(text).replace(/。$/, "");
  const phrase = dictionary.get(normalized);
  if (phrase) return phrase;
  const words = normalized
    .replace(/(?<=[\p{Script=Han}ぁ-ヿ]) (?=[\p{Script=Han}ぁ-ヿ])/gu, "")
    .split(/\s*(?:[,、・·;]|\band\b|\bvà\b)\s*/u);
  const translations = words.map(word => dictionary.get(word));
  if (translations.every(Boolean)) return translations.join(", ");
}

export function labelLanguage(text: string, page: string) {
  if (!text || /[가-힣]/.test(text)) return;
  if (/\p{Script=Thai}/u.test(text)) return "th";
  if (/[ぁ-んァ-ヴ]/.test(text)) return "ja";
  if (/\p{Script=Han}/u.test(text)) {
    if (/[ぁ-んァ-ヴ]|効能|効果|適応症|用量・用法/.test(page)) return "ja";
    return /[應藥證緩膚癢濕療產稱護體劑]/.test(page) ? "zh-Hant" : "zh";
  }
  // Prefer the words in the actual field to another language on the tube.
  if (/\b(?:hand\b.{0,32}cream|apply|moisturizes?|for dry|gently|skin care|hand care|nourishes)\b/iu.test(text)) return "en";
  if (/[ăđơưạ-ỹ]|\b(?:kem|thoa|dùng|dưỡng)\b/iu.test(text)) return "vi";
  if (/[äöüß]|handcreme|pflege|auftragen|\b(?:haut|auf|und|die|den|das|zweimal|bei|gegen|mit|sanft|salbe)\b/iu.test(text)) return "de";
  if (/[çœ]|\b(?:cr[eè]me|mains|peau|hydrata\w+|soin|appliquer|appliquez|pour|sur|les|des|avec|visage|s[eé]rum|douleurs)\b/iu.test(text)) return "fr";
  if (/c[oô]ng\s+d[uụ]ng|ch[iỉ]\s+[dđ][iị]nh|tác\s+dụng|tên\s+(?:sản\s+phẩm|thuốc)|cách dùng/iu.test(page)) return "vi";
  if (/produktname|anwendung|verwendungszweck|gebrauchsanweisung|inhaltsstoffe|dosierung|wirkung/iu.test(page)) return "de";
  if (/nom du |bienfaits?|mode d['’ ]|conseils? d['’ ]|utilisation|propriétés|posologie/iu.test(page)) return "fr";
  if (/[àâèéêëîïôùû]/iu.test(text)) return "fr";
  if (/\p{Script=Latin}{2}/u.test(text)) return "en";
}
