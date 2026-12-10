import type { SupabaseClient } from "@supabase/supabase-js";
import { isExportableCategory } from "@/app/cards/card.types";
import type {
  ClassificationEvidence,
  MedicineCard,
  MedicineCardFields,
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

// Photos never change after a card is created, so one download per card is enough.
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

async function downloadPhoto(client: SupabaseClient, row: CardRow) {
  const cached = photoCache.get(row.id);
  if (cached) return cached;

  const { data, error } = await client.storage.from(BUCKET).download(row.photo_path);
  if (error || !data) throw error ?? new Error("Photo download failed");

  photoCache.set(row.id, data);
  return data;
}

async function toCard(client: SupabaseClient, row: CardRow): Promise<MedicineCard> {
  return {
    id: row.id,
    photo: await downloadPhoto(client, row),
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

export async function addMedicineCard(card: MedicineCard) {
  const { client, userId } = await getAuthenticatedClient();
  const photoPath = `${userId}/${card.id}`;

  const upload = await client.storage.from(BUCKET).upload(photoPath, card.photo, {
    contentType: card.photo.type || "application/octet-stream",
    upsert: false,
  });
  if (upload.error) throw upload.error;

  const { error } = await client.from(TABLE).insert({
    id: card.id,
    photo_path: photoPath,
    ...toFieldColumns(card),
    classification_evidence: card.classificationEvidence ?? null,
    created_at: new Date(card.createdAt).toISOString(),
  });

  if (error) {
    // Do not leave an orphan photo behind when the card row could not be saved.
    await client.storage.from(BUCKET).remove([photoPath]);
    throw error;
  }

  photoCache.set(card.id, card.photo);
}

export async function listMedicineCards(): Promise<MedicineCard[]> {
  const { client } = await getAuthenticatedClient();

  const { data, error } = await client
    .from(TABLE)
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;

  return Promise.all((data as CardRow[]).map((row) => toCard(client, row)));
}

export async function getMedicineCard(id: string): Promise<MedicineCard | undefined> {
  const { client } = await getAuthenticatedClient();
  const row = await fetchRow(client, id);

  return row ? toCard(client, row) : undefined;
}

export async function updateMedicineCard(
  id: string,
  fields: MedicineCardFields,
): Promise<MedicineCard | undefined> {
  const { client } = await getAuthenticatedClient();
  const existing = await fetchRow(client, id);
  if (!existing) return undefined;

  // Changing the category invalidates the evidence that was chosen for the old one.
  const keepEvidence = existing.category === fields.category;
  const { data, error } = await client
    .from(TABLE)
    .update({
      ...toFieldColumns(fields),
      classification_evidence: keepEvidence ? existing.classification_evidence : null,
    })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) throw error;

  return data ? toCard(client, data as CardRow) : undefined;
}

export async function setCardClassificationEvidence(
  id: string,
  expectedCategory: MedicineCard["category"],
  evidence: ClassificationEvidence | undefined,
): Promise<MedicineCard | undefined> {
  const { client } = await getAuthenticatedClient();
  const existing = await fetchRow(client, id);
  if (!existing) return undefined;

  if (existing.category !== expectedCategory || !isExportableCategory(existing.category)) {
    return toCard(client, existing);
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

  if (data) return toCard(client, data as CardRow);

  const latest = await fetchRow(client, id);
  return latest ? toCard(client, latest) : undefined;
}

export async function deleteMedicineCard(id: string) {
  const { client } = await getAuthenticatedClient();
  const existing = await fetchRow(client, id);
  if (!existing) return;

  const { error } = await client.from(TABLE).delete().eq("id", id);
  if (error) throw error;

  photoCache.delete(id);
  // The row is already gone, so a failed photo cleanup must not fail the delete.
  await client.storage.from(BUCKET).remove([existing.photo_path]);
}
