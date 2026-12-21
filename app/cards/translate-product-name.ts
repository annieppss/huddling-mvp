import { handCreamNames, phraseKey } from "./hand-care.mjs";

// Local label vocabulary. Keep brand names we don't know, plus the exact
// strength, size and variant. Never use a product name to fill other fields.
const terms: Record<string, string[]> = {
  "꼬달리": ["Caudalie", "Caudalíe"],
  "비노테라피스트": ["Vinotherapist"],
  "사나": ["サナ", "SANA"],
  "나메라카혼포": ["なめらか本舗", "Nameraka Honpo"],
  "두유 이소플라본": ["豆乳イソフラボン", "soy isoflavone"],
  "링클": ["リンクル", "wrinkle"],
  "에이징 케어": ["エイジングケア", "aging care"],
  "디페린": ["Differin", "ディフェリン"],
  "페어 아크네 크림": ["ペアアクネクリーム", "Pair Acne Cream"],
  "아이크림": ["アイクリーム", "eye cream", "眼霜", "kem dưỡng mắt", "kem mắt"],
  "핸드크림": ["ハンドクリーム", "护手霜", "護手霜", "kem dưỡng da tay", "kem dưỡng tay", "handcreme", "ครีมทามือ"],
  "페이스 크림": ["フェイスクリーム", "face cream", "面霜", "kem dưỡng da mặt"],
  "보습 크림": ["保湿クリーム", "moisture cream", "moisturizing cream", "保湿霜", "保濕霜", "kem dưỡng ẩm"],
  "바디 크림": ["ボディクリーム", "body cream", "身体霜", "身體霜", "kem dưỡng thể"],
  "바디 로션": ["ボディローション", "body lotion", "身体乳", "身體乳", "sữa dưỡng thể"],
  "립밤": ["リップクリーム", "lip balm", "润唇膏", "潤唇膏", "son dưỡng môi"],
  "선크림": ["日焼け止め", "sunscreen", "sun cream", "防晒霜", "防曬霜", "kem chống nắng"],
  "세안제": ["洗顔料", "face wash", "洗面奶", "sữa rửa mặt"],
  "세럼": ["美容液", "serum", "精华液", "精華液", "tinh chất"],
  "스킨": ["化粧水", "化妆水", "toner"],
  "로션": ["ローション", "乳液", "lotion"],
  "크림": ["クリーム", "cream", "乳霜", "kem"],
  "연고": ["軟膏", "软膏", "ointment", "thuốc mỡ"],
  "겔": ["ゲル", "ジェル", "gel", "凝胶", "凝膠"],
  "밤": ["バーム", "balm"],
  "캡슐": ["カプセル", "capsule", "capsules", "胶囊", "膠囊", "viên nang"],
  "정제": ["錠剤", "tablet", "tablets", "片剂", "片劑", "viên nén"],
};

const glossary = new Map([...Object.entries(terms), ...Object.entries(handCreamNames)].flatMap(([ko, labels]) =>
  labels.map(label => [label.toLowerCase(), ko] as const)));
const alternatives = [...glossary.keys()].sort((a, b) => b.length - a.length).map(term => {
  const literal = term.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/ & /g, "\\s*&\\s*");
  // Don't translate "gel" inside a brand like "Angel".
  return /^\p{Script=Latin}/u.test(term) ? "(?<!\\p{Script=Latin})" + literal + "(?!\\p{Script=Latin})" : literal;
});
const matchTerm = new RegExp(alternatives.join("|"), "giu");

export function translateKnownName(text: string) {
  if (!text || /[가-힣]/.test(text)) return;
  const normalized = text.normalize("NFKC").trim().replace(/\s+/g, " ")
    .replace(/(?<=[\p{Script=Han}ぁ-ヿ]) (?=[\p{Script=Han}ぁ-ヿ])/gu, "");
  const translated = normalized.replace(matchTerm, part => " " + glossary.get(phraseKey(part)) + " ")
    .trim().replace(/\s+/g, " ").replace(/ +([),®™])/g, "$1").replace(/\( +/g, "(");
  if (/[가-힣]/.test(translated)) return translated;
}

// Reject device translations that alter numbers, units or variant codes.
function identifiers(value: string) {
  return value.normalize("NFKC").match(/\d+(?:[.,]\d+)*(?:\s*(?:mcg|[μm]g|kg|g|m[Ll]|[Ll]|IU|%))?|\b[A-Z]{1,3}\b/g)
    ?.map(part => part.replace(/\s/g, "")).join("|") ?? "";
}

export function validNameTranslation(source: string, translated: string) {
  return /[가-힣]/.test(translated) && translated.length <= 100 && !/[\r\n]/.test(translated)
    && identifiers(source) === identifiers(translated);
}
