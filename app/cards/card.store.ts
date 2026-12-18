import * as localStore from "@/app/cards/card-local.store";
import * as remoteStore from "@/app/cards/card-remote.store";
import { isSupabaseConfigured } from "@/app/cards/supabase.config";
import type {
  CardWithPhotos,
  ClassificationEvidence,
  MedicineCard,
  MedicineCardFields,
  PhotoEdit,
} from "@/app/cards/card.types";

export {
  CARD_CATEGORIES,
  CARD_SOURCES,
  CLASSIFICATION_EVIDENCE_OPTIONS,
  getCardExportEvidence,
  isExportableCategory,
} from "@/app/cards/card.types";
export type { MedicineCard, MedicineCardFields, SavedCard } from "@/app/cards/card.types";

// Supabase when its environment variables are set, otherwise browser-only storage.
const store = isSupabaseConfigured ? remoteStore : localStore;

export function addMedicineCard(card: CardWithPhotos) {
  return store.addMedicineCard(card);
}

export function deleteMedicineCard(id: string) {
  return store.deleteMedicineCard(id);
}

export function listMedicineCards() {
  return store.listMedicineCards();
}

export function getMedicineCard(id: string) {
  return store.getMedicineCard(id);
}

export function updateMedicineCard(id: string, fields: MedicineCardFields, edit?: PhotoEdit) {
  return store.updateMedicineCard(id, fields, edit);
}

export function setCardClassificationEvidence(
  id: string,
  expectedCategory: MedicineCard["category"],
  evidence: ClassificationEvidence | undefined,
) {
  return store.setCardClassificationEvidence(id, expectedCategory, evidence);
}

export async function readCardPhoto(source: Blob | string, retry: boolean) {
  return typeof source === "string" ? remoteStore.downloadPhoto(source, retry) : source;
}
