import type { SupabaseClient } from "@supabase/supabase-js";
import { isExportableCategory } from "@/app/cards/card.types";
import type {
  CardWithPhotos,
  ClassificationEvidence,
  MedicineCard,
  MedicineCardFields,
  SavedCard,
} from "@/app/cards/card.types";
import { getAuthenticatedClient } from "@/app/cards/supabase.client";

// Supabase storage: card text lives in a table, photos in a private bucket.
// Row level security (see supabase/migrations) limits every request to the
// signed-in anonymous session's own rows and its own "<user id>/" photo folder.
const TABLE = "medicine_cards";
const BUCKET = "card-photos";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface CardRow {
  id: string;
  user_id: string;
  name: string;
  purpose: string;
  instructions: string;
  expiry_date: string | null;
  category: MedicineCard["category"];
  source: MedicineCard["source"];
  classification_evidence: ClassificationEvidence | null;
  photo_path: string;
  created_at: string;
}

// Photo paths are immutable. Legacy rows point at a single object, while pairs use
// sibling /front and /back objects inside the same private, owner-scoped folder.
function backPath(front: string) {
  return front.endsWith("/front") ? front.slice(0, -5) + "back" : undefined;
}

async function removePhotos(client: SupabaseClient, front: string) {
  const back = backPath(front);
  const paths = back ? [front, back] : [front];
  for (const path of paths) photoCache.delete(path);
  await client.storage.from(BUCKET).remove(paths);
}

async function uploadPhotos(client: SupabaseClient, path: string, photo: Blob | string, back?: Blob) {
  const storage = client.storage.from(BUCKET);
  const front = back ? path + "/front" : path;
  const first = typeof photo === "string"
    ? await storage.copy(photo, front)
    : await storage.upload(front, photo, { contentType: photo.type, upsert: false });
  if (first.error) throw first.error;

  if (back) {
    const second = await storage.upload(path + "/back", back, { contentType: back.type, upsert: false });
    if (second.error) {
      await storage.remove([front]);
      throw second.error;
    }
  }
  return front;
}

const photoCache = new Map<string, Blob>();

function toFieldColumns(fields: MedicineCardFields) {
  return {
    name: fields.name,
    purpose: fields.purpose,
    instructions: fields.instructions,
    expiry_date: fields.expiryDate || null,
    category: fields.category,
    source: fields.source,
  };
}

export async function downloadPhoto(path: string, retry: boolean) {
  const { client } = await getAuthenticatedClient();
  const cached = !retry && photoCache.get(path);
  if (cached) return cached;

  const { data, error } = await client.storage.from(BUCKET).download(path);
  if (error || !data) throw error ?? new Error("Photo download failed");

  photoCache.set(path, data);
  return data;
}

function toCard(row: CardRow): SavedCard {
  return {
    id: row.id,
    photo: row.photo_path,
    backPhoto: backPath(row.photo_path),
    name: row.name,
    purpose: row.purpose,
    instructions: row.instructions,
    category: row.category,
    source: row.source,
    expiryDate: row.expiry_date ?? "",
    createdAt: Date.parse(row.created_at),
    classificationEvidence: row.classification_evidence ?? undefined,
  };
}

async function fetchRow(client: SupabaseClient, id: string) {
  if (!UUID_PATTERN.test(id)) return undefined;

  const { data, error } = await client.from(TABLE).select("*").eq("id", id).maybeSingle();
  if (error) throw error;

  return (data as CardRow | null) ?? undefined;
}

export async function addMedicineCard(card: CardWithPhotos) {
  const { client, userId } = await getAuthenticatedClient();
  const photoPath = await uploadPhotos(client, userId + "/" + card.id, card.photo, card.backPhoto);

  const { error, status } = await client.from(TABLE).insert({
    id: card.id,
    photo_path: photoPath,
    ...toFieldColumns(card),
    classification_evidence: card.classificationEvidence ?? null,
    created_at: new Date(card.createdAt).toISOString(),
  });

  if (error) {
    // A lost response can follow a committed insert. Never delete a live pair.
    const latest = status === 0 ? await fetchRow(client, card.id) : undefined;
    if (latest?.photo_path !== photoPath) {
      await removePhotos(client, photoPath);
      throw error;
    }
  }

  photoCache.set(photoPath, card.photo);
}

export async function listMedicineCards(): Promise<SavedCard[]> {
  const { client } = await getAuthenticatedClient();

  const { data, error } = await client
    .from(TABLE)
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;

  return (data as CardRow[]).map(toCard);
}

export async function getMedicineCard(id: string): Promise<SavedCard | undefined> {
  const { client } = await getAuthenticatedClient();
  const row = await fetchRow(client, id);

  return row ? toCard(row) : undefined;
}

export async function updateMedicineCard(
  id: string,
  fields: MedicineCardFields,
  backPhoto?: Blob | null,
): Promise<SavedCard | undefined> {
  const { client, userId } = await getAuthenticatedClient();
  const existing = await fetchRow(client, id);
  if (!existing) return undefined;

  // Publish both files with one conditional row update. A cancelled edit or a
  // failed upload must not replace any part of the currently saved pair.
  const next = backPhoto === undefined ? undefined : await uploadPhotos(
    client, userId + "/" + id + "-" + crypto.randomUUID(), existing.photo_path, backPhoto ?? undefined,
  );

  // Changing the category invalidates the evidence that was chosen for the old one.
  const keepEvidence = existing.category === fields.category;
  const { data, error } = await client
    .from(TABLE)
    .update({
      ...toFieldColumns(fields),
      ...(next && { photo_path: next }),
      classification_evidence: keepEvidence ? existing.classification_evidence : null,
    })
    .eq("id", id)
    .eq("photo_path", existing.photo_path)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    // If the network failed after the write, check which files are live first.
    const latest = await fetchRow(client, id);
    if (next && latest?.photo_path === next) {
      await removePhotos(client, existing.photo_path);
      return toCard(latest);
    }
    if (next) await removePhotos(client, next);
    if (error || latest) throw error ?? new Error("The record changed while saving");
    return;
  }
  if (next) await removePhotos(client, existing.photo_path);
  return toCard(data as CardRow);
}

export async function setCardClassificationEvidence(
  id: string,
  expectedCategory: MedicineCard["category"],
  evidence: ClassificationEvidence | undefined,
): Promise<SavedCard | undefined> {
  const { client } = await getAuthenticatedClient();
  const existing = await fetchRow(client, id);
  if (!existing) return undefined;

  if (existing.category !== expectedCategory || !isExportableCategory(existing.category)) {
    return toCard(existing);
  }

  // The category filter keeps a stale selection from overwriting a category that
  // changed in the meantime.
  const { data, error } = await client
    .from(TABLE)
    .update({ classification_evidence: evidence ?? null })
    .eq("id", id)
    .eq("category", expectedCategory)
    .select("*")
    .maybeSingle();
  if (error) throw error;

  if (data) return toCard(data as CardRow);

  const latest = await fetchRow(client, id);
  return latest ? toCard(latest) : undefined;
}

export async function deleteMedicineCard(id: string) {
  const { client } = await getAuthenticatedClient();
  const existing = await fetchRow(client, id);
  if (!existing) return;

  const { data, error } = await client.from(TABLE).delete()
    .eq("id", id).eq("photo_path", existing.photo_path).select("photo_path").maybeSingle();
  if (error) throw error;
  if (!data) {
    if (await fetchRow(client, id)) throw new Error("The record changed while deleting");
    return;
  }
  await removePhotos(client, existing.photo_path);
}
