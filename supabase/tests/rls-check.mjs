// RLS check for medicine_cards and the card-photos bucket.
// Usage: node supabase/tests/rls-check.mjs .env.local
// It signs in two anonymous users, tries cross-user access, and cleans up. Keys and tokens are never printed.
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(process.argv[2] ?? ".env.local", "utf8")
    .split("\n")
    .filter((line) => /^[A-Z_]+=/.test(line))
    .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1).trim()]),
);
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const results = [];
const check = (name, pass, detail = "") => results.push({ name, result: pass ? "O" : "X", detail });

async function signInAnonymously() {
  const response = await fetch(`${url}/auth/v1/signup`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: "{}",
  });
  const body = await response.json();
  if (!response.ok) throw new Error(`anonymous sign-in failed: ${body.msg ?? response.status}`);
  return { token: body.access_token, id: body.user.id };
}

const asUser = (token) => ({ apikey: key, Authorization: `Bearer ${token}` });
const png = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  ),
);

const a = await signInAnonymously();
const b = await signInAnonymously();
const cardId = crypto.randomUUID();
const path = `${a.id}/${cardId}`;

// A uploads a photo and creates a card.
const upload = await fetch(`${url}/storage/v1/object/card-photos/${path}`, {
  method: "POST",
  headers: { ...asUser(a.token), "Content-Type": "image/png" },
  body: png,
});
check("A uploads a photo to its own folder", upload.ok, `status ${upload.status}`);

const insert = await fetch(`${url}/rest/v1/medicine_cards`, {
  method: "POST",
  headers: { ...asUser(a.token), "Content-Type": "application/json", Prefer: "return=representation" },
  body: JSON.stringify({ id: cardId, photo_path: path, name: "rls-check", category: "일반의약품", classification_evidence: "공식 설명서" }),
});
const inserted = await insert.json();
check("A creates a card (user_id filled by default)", insert.ok && inserted[0]?.user_id === a.id, `status ${insert.status}`);

// A can read its own data.
const ownRows = await (await fetch(`${url}/rest/v1/medicine_cards?select=id`, { headers: asUser(a.token) })).json();
check("A sees its own card", Array.isArray(ownRows) && ownRows.length === 1);
const ownPhoto = await fetch(`${url}/storage/v1/object/authenticated/card-photos/${path}`, { headers: asUser(a.token) });
check("A downloads its own photo", ownPhoto.ok, `status ${ownPhoto.status}`);

// B (another anonymous session) cannot see or change A's data.
const otherRows = await (await fetch(`${url}/rest/v1/medicine_cards?select=id`, { headers: asUser(b.token) })).json();
check("B sees no cards", Array.isArray(otherRows) && otherRows.length === 0, `rows ${Array.isArray(otherRows) ? otherRows.length : "error"}`);
const byId = await (await fetch(`${url}/rest/v1/medicine_cards?select=id&id=eq.${cardId}`, { headers: asUser(b.token) })).json();
check("B cannot read A's card by id", Array.isArray(byId) && byId.length === 0);
const patch = await fetch(`${url}/rest/v1/medicine_cards?id=eq.${cardId}`, {
  method: "PATCH",
  headers: { ...asUser(b.token), "Content-Type": "application/json", Prefer: "return=representation" },
  body: JSON.stringify({ name: "hacked" }),
});
check("B cannot update A's card", patch.ok && (await patch.json()).length === 0);
const del = await fetch(`${url}/rest/v1/medicine_cards?id=eq.${cardId}`, {
  method: "DELETE",
  headers: { ...asUser(b.token), Prefer: "return=representation" },
});
check("B cannot delete A's card", del.ok && (await del.json()).length === 0);
const otherPhoto = await fetch(`${url}/storage/v1/object/authenticated/card-photos/${path}`, { headers: asUser(b.token) });
check("B cannot download A's photo", !otherPhoto.ok, `status ${otherPhoto.status}`);
const sneaky = await fetch(`${url}/storage/v1/object/card-photos/${a.id}/sneaky`, {
  method: "POST",
  headers: { ...asUser(b.token), "Content-Type": "image/png" },
  body: png,
});
check("B cannot upload into A's folder", !sneaky.ok, `status ${sneaky.status}`);
const forged = await fetch(`${url}/rest/v1/medicine_cards`, {
  method: "POST",
  headers: { ...asUser(b.token), "Content-Type": "application/json" },
  body: JSON.stringify({ photo_path: "x", user_id: a.id }),
});
check("B cannot create a card owned by A", !forged.ok, `status ${forged.status}`);

// Not signed in at all (publishable key only).
const anonRows = await fetch(`${url}/rest/v1/medicine_cards?select=id`, { headers: { apikey: key } });
const anonBody = await anonRows.json();
check("key alone cannot read cards", !anonRows.ok || (Array.isArray(anonBody) && anonBody.length === 0), `status ${anonRows.status}`);
const anonPhoto = await fetch(`${url}/storage/v1/object/card-photos/${path}`, { headers: { apikey: key } });
check("key alone cannot read photos", !anonPhoto.ok, `status ${anonPhoto.status}`);

// Constraints.
const badEvidence = await fetch(`${url}/rest/v1/medicine_cards`, {
  method: "POST",
  headers: { ...asUser(a.token), "Content-Type": "application/json" },
  body: JSON.stringify({ photo_path: "x", category: "처방약", classification_evidence: "공식 설명서" }),
});
check("evidence is rejected for a prescription card", !badEvidence.ok, `status ${badEvidence.status}`);

// Clean up what this script created.
await fetch(`${url}/rest/v1/medicine_cards?id=eq.${cardId}`, { method: "DELETE", headers: asUser(a.token) });
await fetch(`${url}/storage/v1/object/card-photos/${path}`, { method: "DELETE", headers: asUser(a.token) });

console.table(results);
console.log(results.every((row) => row.result === "O") ? "ALL PASS" : "SOME FAILED");
