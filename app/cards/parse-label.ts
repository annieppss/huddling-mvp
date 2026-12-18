import type { OcrResultItem } from "@paddleocr/paddleocr-js";

export type ScanField = "name" | "purpose" | "instructions" | "expiryDate";
export type LabelReadings = Partial<Record<ScanField, { value: string; index: number }>>;

// Only transcribe labelled fields. Do not infer a use, dosage, classification
// or expiry from a brand, an ingredient, a manufacturing date or a batch number.
const headings: Record<ScanField, RegExp> = {
  name: /^(?:제품명칭?|품명|상품명|의약품명|品名|製品名|商品名|販売名|商品名称|产品名称|產品名稱|药品名称|藥品名稱|t[eê]n\s+(?:s[aả]n\s+ph[aẩ]m|thu[oố]c)(?=\s|[:：]|$)|product\s*name\b|brand\s*name\b|name\s*[:：])/iu,
  purpose: /^(?:효능[·.・,-]?효과|효능|용도|사용목적|적응증|効能[·.・,、-]?効果|効能|用途|適応症|适应[症证]|適應[症證]|功效|功能主治|作用[与與]用途|适用范围|適用範圍|主治|(?:c[oô]ng\s+d[uụ]ng|ch[iỉ]\s+[dđ][iị]nh|t[aá]c\s+d[uụ]ng(?!\s+ph[uụ]))(?=\s|[:：]|$)|uses\b|use\b(?=\s*[:：]|$)|what\s+it\s+is\s+used\s+for\b|purpose\b|indications?(?:\s+for\s+use)?\b)/iu,
  instructions: /^(?:용법[·.・,-]?용량|사용방법|사용법|쓰는법|복용방법|복용법|용법|用法[·.・、,-]?用量|使用方法|使い方|用法|(?:c[aá]ch\s+d[uù]ng|hướng\s+dẫn\s+sử\s+dụng|liều\s+dùng)(?=\s|[:：]|$)|directions?(?:\s+for\s+use)?\b|how\s+to\s+use\b|dosage(?:\s+and\s+administration)?\b)/iu,
  expiryDate: /^(?:유통기한|사용기한|사용기간|유효기한|유효기간|소비기한|사용만료일|使用期限|有効期限|消費期限|賞味期限|有效期至?|hsd\b|hạn\s+sử\s+dụng|exp(?:iry|iration)?(?:\s*date)?\.?(?![a-z])|use\s+by\b|best\s+before\b)/iu,
};

function normalize(s: string) {
  return s.normalize("NFKC").trim().replace(/\s+/g, " ")
    .replace(/(?<=[가-힣一-龥])\s+(?=[가-힣一-龥·・])/gu, "")
    .replace(/([·・])\s+/g, "$1");
}

// Map a possibly spaced heading back to its original end. Preserve the
// spelling and spacing of the actual value, including the units and numbers.
function heading(text: string) {
  const prefix = normalize(text.replace(/^[【\[]\s*([^】\]]+)[】\]]/u, "$1:"));
  for (const [key, rule] of Object.entries(headings)) {
    const match = prefix.match(rule);
    if (!match) continue;
    const count = match[0].replace(/\s/g, "").length;
    let start = /^[【\[]/u.test(text) ? 1 : 0;
    let seen = 0;
    while (start < text.length && seen < count) {
      if (!/\s/.test(text[start])) seen++;
      start++;
    }
    const rest = text.slice(start).replace(/^[\s:：|·\-】\]]+/, "").trim();
    return { key: key as ScanField, rest };
  }
}

export function readExpiry(text: string): string | undefined {
  const s = text.normalize("NFKC").replace(/\s+/g, "").replace(/(?:까지|まで)$/, "");
  // No month-only values, combined MFG/EXP, two-digit years or guessed days.
  const date = /^(20\d\d)(?:[-./년年])(\d{1,2})(?:[-./월月])(\d{1,2})[일日.]?$/.exec(s)
    ?? /^(20\d\d)(\d{2})(\d{2})$/.exec(s);
  const reversed = /^(\d{1,2})[-./](\d{1,2})[-./](20\d\d)$/.exec(s);
  if (!date && !reversed) return;
  const year = Number(date?.[1] ?? reversed?.[3]);
  let month = Number(date?.[2] ?? reversed?.[2]);
  let day = Number(date?.[3] ?? reversed?.[1]);
  if (reversed) {
    if (day <= 12 && month <= 12 && day !== month) return;
    if (month > 12) [month, day] = [day, month];
  }
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() + 1 !== month || parsed.getUTCDate() !== day) return;
  return parsed.toISOString().slice(0, 10);
}

function box(item: OcrResultItem) {
  const xs = item.poly.map(point => point[0]);
  const ys = item.poly.map(point => point[1]);
  const left = Math.min(...xs);
  const right = Math.max(...xs);
  const top = Math.min(...ys);
  const height = Math.max(...ys) - top;
  return { left, right, top, height };
}

const otherLabel = /^(?:성분|주의|제조|보관|판매|분류|경고|부작용|제형|원료|내용량|포장|注意|成分|保管|警告|製造|販売元|注意事项|禁忌|警示|不良反[应應]|[贮貯]藏|[生製]产日期|thành\s+phần|chống\s+chỉ\s+định|cảnh\s+báo|tác\s+dụng\s+phụ|bảo\s+quản|nsx\b|ingredients?|warn(?:ings?)?|mfg|manufac|lot|batch|storage|keep\b|distributor|contra[- ]?indications?|see (?:the )?(?:insert|package|leaflet)|for external use only)/iu;
const newSection = /(?:[가-힣]{2,}|[\p{Script=Latin}]{3,}|[一-龥]{2,})\s*[:：]|https?:\/\/|www\./iu;

function beside(label: OcrResultItem, items: OcrResultItem[]) {
  const a = box(label);
  // A detached value must be to the right on the same line, or immediately
  // below in the same column. Never concatenate unrelated nearby blocks.
  const choices = items.filter(item => item !== label && item.score >= 0.86).map(item => {
    const b = box(item);
    const rightY = (label.poly[1][1] + label.poly[2][1]) / 2;
    const leftY = (item.poly[0][1] + item.poly[3][1]) / 2;
    const offset = Math.abs(rightY - leftY);
    const sameLine = offset < a.height * 0.46;
    const distance = b.left - a.right;
    if (sameLine && distance > -a.height && distance < 4 * a.height) return { item, rank: Math.max(0, distance) + offset * 3 };
    const below = b.top - (a.top + a.height);
    if (Math.abs(a.left - b.left) < a.height && below > -0.25 * a.height && below < a.height) {
      return { item, rank: below + 5 * a.height };
    }
  }).filter(choice => !!choice).sort((a,b) => a.rank - b.rank);
  return choices[0]?.item;
}

function plausibleName(text: string) {
  return text.length >= 2 && text.length <= 70 && /\p{L}{2}/u.test(text)
    && !/(?:주식회사|소비자상담|고객센터|문의처|문의전화|住所|問[い合]|株式会社|お客様|〒|電話|address|company|phone|tel\.|customer service|[0-9]+[-() ]+[0-9]+[-() ]+[0-9]+|\d{5,}|@)/iu.test(text)
    && !otherLabel.test(text) && !heading(text) && !newSection.test(text)
    && !/^(?:\d+\s*(?:g|ml|mg|정)|약국|일반의약품|전문의약품|제?\d+류|第?\d+類|医薬品|cream|gel|ointment|tablet[s]?|capsule[s]?|syrup|rx|usp|net\s*wt|made in\b|drug facts|active ingredient|external use|keep out)/iu.test(text);
}

function prominentName(front: OcrResultItem[]) {
  // A clearly prominent, short title on the front may be a brand. Never
  // promote arbitrary lines on the back of the box to the product name.
  const titleHeight = ({ poly }: OcrResultItem) => Math.abs(poly[3][1] - poly[0][1]);
  const candidates = front.filter(item => item.score >= 0.94).map(item => ({
    value: item.text.replace(/^[\s(（「『]+|[™®©」』)\s]+$/gu, ""),
    ...box(item),
    height: titleHeight(item),
  })).filter(item => plausibleName(item.value) && item.value.length <= 35
    && item.value.split(" ").length <= 5 && !/[?!:,;。，、=%]/u.test(item.value)
    && !/(?:하세요|합니다|입니다|ください|する|있습니다|[a-z]{2,}\. )$/i.test(item.value)
    && item.right - item.left > item.height * 1.3)
    .sort((a, b) => b.height - a.height);
  const [first, second] = candidates;
  if (!first || (second && first.height < second.height * 1.18)) return;
  const heights = front.map(titleHeight).sort((a,b) => a - b);
  if (front.length > 1 && first.height < heights[Math.floor((front.length - 1) / 2)] * 1.15) return;
  return first.value;
}

export function parseLabel(pages: OcrResultItem[][]): LabelReadings {
  const result: LabelReadings = {};
  const conflicts = new Set<ScanField>();
  const fieldLines = new Set<OcrResultItem>();
  pages.forEach((items, index) => {
    for (const item of items) {
      if (item.score < 0.83) continue;
      const match = heading(item.text.normalize("NFC"));
      if (!match || conflicts.has(match.key)) continue;
      const { key, rest } = match;
      const source = rest ? item : beside(item, items);
      if (source) fieldLines.add(source);
      if (!source || source.score < (key === "name" ? 0.85 : 0.9)) continue;
      const raw = (rest || source.text).normalize("NFC").trim();
      if (otherLabel.test(raw) || heading(raw) || newSection.test(raw) || /^[,./·、]/.test(raw) || /(?:\s|[.。])(?:Warnings?|Ingredients?|Storage|주의사항|주의|성분|注意|成分|保管)\b/iu.test(raw)) continue;
      const value = key === "expiryDate" ? readExpiry(raw) : raw;
      if (!value || value.length < 2 || value.length > 350 || /[,、;:]$/.test(value)) continue;
      if (key === "name" && !plausibleName(value)) continue;
      if ((key === "purpose" || key === "instructions") && !/\p{L}{2}/u.test(value)) continue;
      const previous = result[key];
      if (previous && previous.value !== value) {
        conflicts.add(key);
        delete result[key];
      } else {
        result[key] = { value, index };
      }
    }
  });
  if (result.purpose && result.purpose.value === result.instructions?.value) {
    delete result.purpose;
    delete result.instructions;
  }
  if (!result.name && !conflicts.has("name")) {
    const title = prominentName((pages[0] ?? []).filter(line => !fieldLines.has(line)));
    if (title) result.name = { value: title, index: 0 };
  }
  return result;
}
