import { isProductCode } from "../../cards/product-code.mjs";
import { brandCandidate, reviewedMatch, sameProductName } from "./brand-guides.mjs";

export type Query = { code: string } | { name: string };
export type Product = {
  source: "Open Beauty Facts" | "식약처" | "브랜드 공식";
  url: string;
  name: string;
  detail: string;
  itemSeq?: string;
  viaDaum?: boolean;
  live?: boolean;
  packageCodes?: string[];
  guide?: { language: string; purpose: string; instructions: string };
};
export type DrugGuide =
  | { status: "unavailable" | "missing" }
  | { status: "found"; itemSeq: string; name: string; purpose?: string; instructions?: string };
export type SearchResult = {
  products: Product[];
  links: { title: string; url: string }[];
  unavailable: boolean;
};

const itemCode = /^\d{9}$/;

export function parseQuery(body: unknown): Query | { itemSeq: string } | { autoName: string } | undefined {
  if (!body || typeof body !== "object" || Object.keys(body).length !== 1) return;
  if ("autoName" in body) {
    const checked = parseQuery({ name: body.autoName });
    return checked && "name" in checked ? { autoName: checked.name } : undefined;
  }
  if ("itemSeq" in body && typeof body.itemSeq === "string" && itemCode.test(body.itemSeq)) return { itemSeq: body.itemSeq };
  if ("code" in body && typeof body.code === "string" && isProductCode(body.code)) return { code: body.code };
  if (!("name" in body) || typeof body.name !== "string") return;
  const name = body.name.normalize("NFKC").trim();
  if (name.length < 2 || name.length > 80 || !/\p{L}/u.test(name) ||
    !/^[\p{L}\p{M}\p{N} .&'’(),%+·・-]+$/u.test(name) ||
    /(?:\d[ .()-]*){7}|환자|처방|병원|약국|의원|연락처|성명|주소|생년|주민|patient|prescription|https?|\bwww\b/iu.test(name)) return;
  return { name: name.replace(/ +/g, " ") };
}

const beauty = "https://world.openbeautyfacts.org";
const fields = "code,brands,product_name,product_name_ko,quantity";
const safeText = (value: unknown) => typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";

async function get(url: URL, signal: AbortSignal, headers: Record<string, string> = {}, timeoutMs = 8000) {
  const response = await fetch(url, {
    headers: { "User-Agent": "Igemoyak/0.1 (https://huddling-mvp-igemwoyak.vercel.app/)", ...headers },
    cache: "no-store", redirect: "error", signal: AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]),
  });
  if (!response.ok && !(url.origin === beauty && response.status === 404)) throw new Error("Catalogue unavailable");
  return response;
}

// Retry only a stalled public GET. Never repeat a cancelled lookup, an
// authentication failure, or a valid response with no matching product.
async function readMfds(url: URL, signal: AbortSignal) {
  try {
    const response = await get(url, signal, {}, 4000);
    return await response.json();
  } catch (error) {
    if (signal.aborted || !(error instanceof Error) || error.name !== "TimeoutError") throw error;
    const response = await get(url, signal, {}, 10000);
    return response.json();
  }
}

type Cosmetic = { code?: string; brands?: string; product_name?: string; product_name_ko?: string; quantity?: string };

async function cosmetics(query: Query, signal: AbortSignal): Promise<Product[]> {
  const byCode = "code" in query;
  const url = new URL(byCode ? "/api/v2/product/" + query.code + ".json" : "/cgi/search.pl", beauty);
  if (!byCode) url.search = new URLSearchParams({
    search_terms: query.name, search_simple: "1", action: "process", json: "1", page_size: "5",
  }).toString();
  url.searchParams.set("fields", fields);
  const response = await get(url, signal);
  if (response.status === 404) return [];
  const data: { product?: Cosmetic; products?: Cosmetic[]; status?: number } = await response.json();
  const rows = byCode ? data.status === 1 && data.product ? [data.product] : [] : data.products ?? [];
  return rows.flatMap((row): Product[] => {
    const code = safeText(row.code);
    if (!isProductCode(code) || (byCode && code !== query.code)) return [];
    const name = safeText(row.product_name) || safeText(row.product_name_ko);
    const brand = safeText(row.brands).split(",")[0].trim();
    if (!name || name.length > 140 || brand.length > 60) return [];
    const prefix = name.toLowerCase().includes(brand.toLowerCase()) ? "" : brand + " ";
    return [{
      source: "Open Beauty Facts", url: beauty + "/product/" + code, name: prefix + name,
      detail: [safeText(row.quantity), code].filter(Boolean).join(" · "),
    }];
  }).slice(0, 3);
}

type Drug = { ITEM_SEQ?: string; ITEM_NAME?: string; ENTP_NAME?: string; BAR_CODE?: string };

async function drugs(query: Query, key: string, signal: AbortSignal): Promise<Product[]> {
  const url = new URL("https://apis.data.go.kr/1471000/DrugPrdtPrmsnInfoService08/getDrugPrdtPrmsnDtlInq08");
  url.search = new URLSearchParams({
    serviceKey: key, type: "json", numOfRows: "5", pageNo: "1",
    ...("code" in query ? { bar_code: query.code } : { item_name: query.name }),
  }).toString();
  const data = await readMfds(url, signal);
  if (!data.body || !/^0+$/.test(String(data.header?.resultCode))) throw new Error("MFDS unavailable");
  const items = data.body.items;
  const rows: Drug[] = Array.isArray(items) ? items : [items?.item ?? []].flat();
  return rows.flatMap((row): Product[] => {
    const id = String(row.ITEM_SEQ ?? "");
    const name = safeText(row.ITEM_NAME);
    if (!itemCode.test(id) || !name) return [];
    if ("code" in query && !safeText(row.BAR_CODE).split(/\D+/).includes(query.code)) return [];
    return [{
      source: "식약처", url: "https://nedrug.mfds.go.kr/pbp/CCBBB01/getItemDetail?itemSeq=" + id,
      itemSeq: id, name, detail: [safeText(row.ENTP_NAME), id].filter(Boolean).join(" · "),
    }];
  }).slice(0, 3);
}

// Keep complete sentences and line breaks. Dropping a table, image or part of
// a long instruction could silently change its meaning. Leave such fields blank.
function guideText(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 10_000) return;
  const text = value.replace(/<br\s*\/?>|<\/p\s*>/gi, "\n").replace(/<p\s*>/gi, "")
    .replace(/&nbsp;|\u00a0/g, " ").replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!/[가-힣]/.test(text) || /<\/?[a-z!]|&(?:#\w+|[a-z]+);/i.test(text)) return;
  return text;
}

// https://www.data.go.kr/data/15075057/openapi.do
// Request the selected item's official consumer information only. Never use
// the first name-search hit, a similar product or raw approval documents.
export async function lookupDrugGuide(itemSeq: string, signal: AbortSignal): Promise<DrugGuide> {
  const key = process.env.MFDS_EASY_DRUG_SERVICE_KEY || process.env.MFDS_SERVICE_KEY;
  if (!key || !itemCode.test(itemSeq)) return { status: "unavailable" };
  const url = new URL("https://apis.data.go.kr/1471000/DrbEasyDrugInfoService/getDrbEasyDrugList");
  url.search = new URLSearchParams({ ServiceKey: key, itemSeq, type: "json", pageNo: "1", numOfRows: "2" }).toString();
  try {
    const { header, body } = await readMfds(url, signal);
    if (!body || !/^0+$/.test(String(header?.resultCode))) return { status: "unavailable" };
    const items = body.items;
    const rows = Array.isArray(items) ? items : [items?.item ?? []].flat();
    if (rows.length !== 1 || (body.totalCount != null && Number(body.totalCount) !== 1)) return { status: "missing" };
    const row = rows[0];
    const name = safeText(row?.itemName);
    if (!name || String(row?.itemSeq) !== itemSeq) return { status: "missing" };
    const purpose = guideText(row.efcyQesitm);
    const instructions = guideText(row.useMethodQesitm);
    if (!purpose && !instructions) return { status: "missing" };
    return { status: "found", itemSeq, name, purpose, instructions };
  } catch {
    return { status: "unavailable" };
  }
}

// Only links, never turn a web snippet into instructions or dosage.
async function webLinks(name: string, key: string, signal: AbortSignal) {
  const url = new URL("https://dapi.kakao.com/v2/search/web");
  url.search = new URLSearchParams({ query: name, size: "3" }).toString();
  const response = await get(url, signal, { Authorization: "KakaoAK " + key });
  const { documents }: { documents: { title: string; url: string }[] } = await response.json();
  return documents.flatMap(doc => {
    const title = safeText(doc.title).replace(/<[^>]*>/g, "").replaceAll("&amp;", "&").slice(0, 110);
    if (!title || !URL.canParse(doc.url)) return [];
    const target = new URL(doc.url);
    if (target.protocol !== "https:" || target.username || target.password) return [];
    return [{ title, url: target.href }];
  });
}

// Automatic lookups require a full identity and a fresh first-party page.
// Never send these names to the drug/retail databases or apply cached guides.
export async function lookupOfficial(name: string, signal: AbortSignal): Promise<SearchResult> {
  const empty: SearchResult = { products: [], links: [], unavailable: true };
  const key = process.env.KAKAO_REST_API_KEY;
  if (!key || signal.aborted) return empty;
  try {
    const query = { name };
    const links = await webLinks(name, key, signal);
    const candidate = await brandCandidate(query, links, signal);
    const exact = reviewedMatch(query);
    if (!candidate?.live || !candidate.viaDaum || signal.aborted ||
        (!exact && !sameProductName(name, candidate.name))) return { ...empty, unavailable: false };
    return {
      products: [{ ...candidate, source: "브랜드 공식", packageCodes: exact?.codes ?? [] }],
      links: [], unavailable: false,
    };
  } catch {
    return empty;
  }
}

export async function lookup(query: Query, signal: AbortSignal): Promise<SearchResult> {
  const result: SearchResult = { products: [], links: [], unavailable: false };
  const mfds = process.env.MFDS_SERVICE_KEY;
  const kakao = process.env.KAKAO_REST_API_KEY;
  // Exact reviewed cosmetics do not need the drug catalogue. For names,
  // still look for corroborating Daum results. Never send barcodes to Daum.
  const known = reviewedMatch(query);
  const searches = known ? [] : [cosmetics(query, signal)];
  if (!known && mfds) searches.unshift(drugs(query, mfds, signal));
  for (const response of await Promise.allSettled(searches)) {
    if (response.status === "fulfilled") result.products.push(...response.value);
    else result.unavailable = true;
  }
  if (result.products.some(p => p.source === "식약처") || signal.aborted) return result;
  if ("name" in query && kakao && (!result.products.length || /caudalie|なめらか本舗|꼬달리|나메라카혼포/i.test(query.name))) {
    try {
      result.links = await webLinks(query.name, kakao, signal);
    } catch {
      result.unavailable = true;
    }
  }
  try {
    const candidate = await brandCandidate(query, result.links, signal);
    if (candidate && !signal.aborted) {
      result.products.unshift({ source: "브랜드 공식", ...candidate });
      result.unavailable = false;
    }
  } catch {
    // A malformed or incomplete page leaves just the reference links.
  }
  return result;
}
