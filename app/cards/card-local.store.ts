import { isExportableCategory } from "@/app/cards/card.types";
import type {
  CardWithPhotos,
  ClassificationEvidence,
  MedicineCard,
  MedicineCardFields,
  PhotoEdit,
} from "@/app/cards/card.types";

// Browser-only storage. Used when the Supabase environment variables are not set.
const DATABASE_NAME = "huddling-mvp-medicine-cards";
const STORE_NAME = "cards";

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

      transaction.oncomplete = () => {
        if (mode === "readwrite") window.dispatchEvent(new Event("igemoyak-local-records-changed"));
        resolve(request.result);
      };
      transaction.onabort = () => {
        reject(transaction.error ?? new Error("Card transaction aborted"));
      };
    });
  } finally {
    database.close();
  }
}

export async function addMedicineCard(card: CardWithPhotos) {
  await runCardTransaction("readwrite", (store) => store.add(card));
}

export async function deleteMedicineCard(id: string) {
  await runCardTransaction("readwrite", (store) => store.delete(id));
}

export async function clearMedicineCards() {
  await runCardTransaction("readwrite", (store) => store.clear());
}

export async function listMedicineCards(): Promise<CardWithPhotos[]> {
  const cards: CardWithPhotos[] = await runCardTransaction("readonly", (store) =>
    store.getAll(),
  );

  return cards.sort((first, second) => second.createdAt - first.createdAt);
}

export function getMedicineCard(id: string): Promise<CardWithPhotos | undefined> {
  return runCardTransaction("readonly", (store) => store.get(id));
}

async function changeMedicineCard(
  id: string,
  update: (card: CardWithPhotos) => CardWithPhotos,
) {
  let updatedCard: CardWithPhotos | undefined;

  await runCardTransaction("readwrite", (store) => {
    const request: IDBRequest<CardWithPhotos | undefined> = store.get(id);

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

export function updateMedicineCard(id: string, fields: MedicineCardFields, edit?: PhotoEdit) {
  const photos = edit?.photos;
  if (photos && (photos.length < 1 || photos.length > 3 || !photos.every(photo => photo instanceof Blob))) {
    throw new Error("Invalid local photo set");
  }
  return changeMedicineCard(id, (card) => ({
    ...card,
    ...fields,
    ...(photos && { photo: photos[0] as Blob, backPhoto: photos[1] as Blob | undefined, extraPhoto: photos[2] as Blob | undefined }),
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
