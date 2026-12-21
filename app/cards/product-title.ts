// Personal filing labels are independent of the category used for sharing.
export const PRODUCT_KINDS = ["바르는 약", "연고", "MD 크림", "복용약(병원용)", "복용약(약국용)", "화장품", "기타", "미분류"] as const;
export type ProductKind = typeof PRODUCT_KINDS[number];

export function productKind(card: { kind?: ProductKind; name: string; originalName?: string }): ProductKind {
  if (card.kind) return card.kind;
  const name = [card.name, card.originalName].join(" ").normalize("NFKC");
  if (/(?:\bMD|엠디)\s*(?:크림|cream)|(?:크림|cream)\s*MD\b/i.test(name)) return "MD 크림";
  if (/연고|\bointment\b/i.test(name)) return "연고";
  if (/바르는\s*약/.test(name)) return "바르는 약";
  if (/(아이|핸드)\s*크림|アイクリーム|\b(eye|hand(?:\s*(?:&|and)\s*nail)?(?:\s+repairing)?)\s*cream\b/i.test(name)) return "화장품";
  return "미분류";
}

// The private table stores the single-line title and optional labels together.
// Preserve old titles, including records with no name or unrecognised labels.
export function formatProductTitle(name: string, originalName?: string, kind?: ProductKind) {
  if (/[\r\n]/.test(name)) return name;
  const title = name && originalName && name !== originalName && !/[\r\n]/.test(originalName)
    ? name + "\n원문 · " + originalName : name;
  return kind ? title + "\n제품 종류 · " + kind : title;
}

export function readProductTitle(title: string): { name: string; originalName?: string; kind?: ProductKind } {
  const match = /^([^\r\n]*)(?:\n원문 · ([^\r\n]+))?(?:\n제품 종류 · ([^\r\n]+))?$/u.exec(title);
  if (!match) return { name: title };
  const kind = PRODUCT_KINDS.find(value => value === match[3]);
  if (match[3] && !kind) return { name: title };
  return { name: match[1], ...(match[2] && { originalName: match[2] }), ...(kind && { kind }) };
}
