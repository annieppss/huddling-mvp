// The browser and the server both restrict the API to one short label field.
// Never send photos, whole pages, arbitrary translation options or user edits.
const languages = new Set(["fr", "vi", "th", "ja", "zh", "zh-Hant", "en", "de"]);
const fields = new Set(["name", "purpose", "instructions", "guide"]);
const sensitive = /(?:\p{N}[\s.()+-]*){7}|@|https?:|www\.|patient|prescription|address|phone|tel\.|contact:|birth|患者|処方|住所|电话|電話|氏名|姓名|医院|bệnh nhân|địa chỉ|ผู้ป่วย|ที่อยู่|geburtsdatum|adresse|ordonnance|téléphone/iu;

export function canTranslate(field = "", language = "", text = "") {
  return fields.has(field) && languages.has(language)
    && text.length >= 2 && text.length <= (field === "name" ? 100 : field === "guide" ? 500 : 350)
    && /\p{L}/u.test(text) && !/[\p{C}\p{Zl}\p{Zp}<>가-힣]/u.test(text)
    && !sensitive.test(text.normalize("NFKC"));
}

// Never accept a changed strength, amount or sequence of numeric instructions.
function quantities(text = "") {
  const normalized = text.normalize("NFKC").replace(/[๐-๙]/g, d => String(d.charCodeAt(0) - 0xe50));
  return (normalized.match(/\p{N}+(?:[.,]\p{N}+)*(?:\s*(?:mcg|[μm]g|kg|g|ml|l|iu|%|밀리그램|마이크로그램|그램|밀리리터|리터))?/giu) ?? [])
    .map(token => token.toLowerCase().replace(/\s/g, "")).join("|");
}

export function validKoreanText(source = "", translated = "") {
  return /[가-힣]/.test(translated) && translated.length <= 1000
    && !/[\p{C}<>]/u.test(translated) && quantities(source) === quantities(translated);
}
