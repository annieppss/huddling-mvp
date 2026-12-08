const DATABASE_NAME = "huddling-mvp-medicine-cards";
const STORE_NAME = "cards";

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

type ClassificationEvidence = (typeof CLASSIFICATION_EVIDENCE_OPTIONS)[number];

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

export type MedicineCardFields = Pick<
  MedicineCard,
  "name" | "purpose" | "instructions" | "category" | "source" | "expiryDate"
>;

export function isExportableCategory(category: MedicineCard["category"]) {
  return category === "일반의약품" || category === "의약품 아님";
}

export function getCardExportEvidence(card: MedicineCard) {
  if (!isExportableCategory(card.category)) return;

  return CLASSIFICATION_EVIDENCE_OPTIONS.find((option) => option === card.classificationEvidence);
}

function openCardDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);

    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function runCardTransaction<Result>(
  mode: "readonly" | "readwrite",
  makeRequest: (store: IDBObjectStore) => IDBRequest<Result>,
): Promise<Result> {
  const database = await openCardDatabase();

  try {
    return await new Promise<Result>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, mode);
      const request = makeRequest(transaction.objectStore(STORE_NAME));

      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => {
        reject(transaction.error ?? new Error("Card transaction aborted"));
      };
    });
  } finally {
    database.close();
  }
}

export async function addMedicineCard(card: MedicineCard) {
  await runCardTransaction("readwrite", (store) => store.add(card));
}

export async function deleteMedicineCard(id: string) {
  await runCardTransaction("readwrite", (store) => store.delete(id));
}

export async function listMedicineCards(): Promise<MedicineCard[]> {
  const cards: MedicineCard[] = await runCardTransaction("readonly", (store) =>
    store.getAll(),
  );

  return cards.sort((first, second) => second.createdAt - first.createdAt);
}

export function getMedicineCard(id: string): Promise<MedicineCard | undefined> {
  return runCardTransaction("readonly", (store) => store.get(id));
}

async function changeMedicineCard(
  id: string,
  update: (card: MedicineCard) => MedicineCard,
) {
  let updatedCard: MedicineCard | undefined;

  await runCardTransaction("readwrite", (store) => {
    const request: IDBRequest<MedicineCard | undefined> = store.get(id);

    request.onsuccess = () => {
      const existingCard = request.result;
      if (!existingCard) return;

      updatedCard = update(existingCard);
      if (updatedCard !== existingCard) store.put(updatedCard);
    };

    return request;
  });

  return updatedCard;
}

export function updateMedicineCard(id: string, fields: MedicineCardFields) {
  return changeMedicineCard(id, (card) => ({
    ...card,
    ...fields,
    classificationEvidence:
      card.category === fields.category ? card.classificationEvidence : undefined,
  }));
}

export function setCardClassificationEvidence(
  id: string,
  expectedCategory: MedicineCard["category"],
  evidence: ClassificationEvidence | undefined,
) {
  return changeMedicineCard(id, (card) => {
    if (card.category !== expectedCategory || !isExportableCategory(card.category)) {
      return card;
    }

    return { ...card, classificationEvidence: evidence };
  });
}
