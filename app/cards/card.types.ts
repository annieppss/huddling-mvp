export const CARD_CATEGORIES = [
  "모름",
  "일반의약품",
  "처방약",
  "의약품 아님",
] as const;

export const CARD_SOURCES = [
  "미확인",
  "제품 설명서",
  "판매자나 약사 설명",
  "기억이나 메모",
] as const;

export const CLASSIFICATION_EVIDENCE_OPTIONS = [
  "제품 포장의 표시",
  "공식 설명서",
  "약사나 판매자에게 확인",
] as const;

export type ClassificationEvidence = (typeof CLASSIFICATION_EVIDENCE_OPTIONS)[number];

export interface MedicineCard {
  id: string;
  photo: Blob;
  name: string;
  purpose: string;
  instructions: string;
  category: (typeof CARD_CATEGORIES)[number];
  source: (typeof CARD_SOURCES)[number];
  expiryDate: string;
  createdAt: number;
  classificationEvidence?: ClassificationEvidence;
}

export type CardWithPhotos = MedicineCard & { backPhoto?: Blob };

// Reads return the local photo or the path in the user's private bucket.
// Creation and PNG generation still require the actual image.
export type SavedCard = Omit<MedicineCard, "photo"> & {
  photo: Blob | string;
  backPhoto?: Blob | string;
};

export type MedicineCardFields = Pick<
  MedicineCard,
  "name" | "purpose" | "instructions" | "category" | "source" | "expiryDate"
>;

export function isExportableCategory(category: MedicineCard["category"]) {
  return category === "일반의약품" || category === "의약품 아님";
}

export function getCardExportEvidence(card: SavedCard) {
  if (!isExportableCategory(card.category)) return;

  return CLASSIFICATION_EVIDENCE_OPTIONS.find((option) => option === card.classificationEvidence);
}
