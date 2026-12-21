import type { ProductKind } from "./product-title";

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
  originalName?: string;
  kind?: ProductKind;
  purpose: string;
  instructions: string;
  category: (typeof CARD_CATEGORIES)[number];
  source: (typeof CARD_SOURCES)[number];
  expiryDate: string;
  createdAt: number;
  classificationEvidence?: ClassificationEvidence;
}

export type CardWithPhotos = MedicineCard & { backPhoto?: Blob; extraPhoto?: Blob };

export type PhotoSource = Blob | string;
export type PhotoEdit = { original: PhotoSource; photos: PhotoSource[] };
export const PHOTO_LABELS = ["앞면", "뒷면", "추가 사진"] as const;

// Reads return the local photo or the path in the user's private bucket.
// Creation and PNG generation still require the actual image.
export type SavedCard = Omit<MedicineCard, "photo"> & {
  photo: PhotoSource;
  backPhoto?: PhotoSource;
  extraPhoto?: PhotoSource;
};

export function cardPhotos(card: SavedCard): PhotoSource[] {
  return [card.photo, card.backPhoto, card.extraPhoto].filter((photo): photo is PhotoSource => photo !== undefined);
}

export type MedicineCardFields = Pick<
  MedicineCard,
  "name" | "originalName" | "kind" | "purpose" | "instructions" | "category" | "source" | "expiryDate"
>;

export function isExportableCategory(category: MedicineCard["category"]) {
  return category === "일반의약품" || category === "의약품 아님";
}

export function getCardExportEvidence(card: SavedCard) {
  if (!isExportableCategory(card.category)) return;

  return CLASSIFICATION_EVIDENCE_OPTIONS.find((option) => option === card.classificationEvidence);
}
