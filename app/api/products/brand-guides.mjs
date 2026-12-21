import { createHash } from "node:crypto";

// Reviewed Korean summaries of the linked brand pages, checked 2026-12-21
// 12:21 KST. Search results help identify a product, never supply directions.
const reviewed = [
  {
    name: "サナ なめらか本舗リンクルアイクリーム N 20g",
    pageName: "サナ なめらか本舗リンクルアイクリーム N",
    detail: "사나 · 나메라카혼포 · N · 20g",
    url: "https://noevirgroup.jp/sana/g/g48579/",
    revision: "51660c103206bb1d50a418835dd0fd7ff7abcdefb9d33dcd43c867a166292701",
    names: ["사나 나메라카혼포 링클 아이크림 N", "나메라카혼포 링클 아이크림 N",
      "사나 나메라카혼포 두유 이소플라본 링클 아이크림 N", "なめらか本舗 リンクルアイクリーム N",
      "サナ なめらか本舗 リンクルアイクリーム N", "SANA Nameraka Honpo Wrinkle Eye Cream N"],
    searches: ["사나 링클 아이크림 N", "사나 나메라카혼포 링클 아이크림"],
    sizes: ["20g"],
    codes: [],
    guide: {
      language: "ko",
      purpose: "눈가 보습과 탄력 관리",
      instructions: "스킨케어 마지막 단계에 손끝에 적당량을 덜어 눈가에 부드럽게 펴 발라요.",
    },
  },
  {
    name: "Caudalie Vinotherapist Hand & Nail Repairing Cream",
    detail: "꼬달리 · 비노테라피스트 · 핸드 & 네일",
    url: "https://en.caudalie.com/p/361/hand-nail-repairing-cream-361.html",
    revision: "b5bf4ce00917bd6f48430b590387644e88403894365fbe72de07b7cf07e53409",
    names: ["꼬달리 비노테라피스트 리페어링 핸드크림", "꼬달리 비노테라피스트 리페어링 핸드크림 (네일 겸용)",
      "꼬달리 비노테라피스트 핸드&네일 리페어링 크림", "꼬달리 비노테라피스트 핸드 앤 네일 리페어링 크림",
      "Caudalie Vinotherapist Hand and Nail Repairing Cream", "Caudalie Vinotherapist Crème Réparatrice Mains & Ongles"],
    searches: ["꼬달리 비노테라피스트 핸드크림", "꼬달리 핸드&네일 리페어링 크림"],
    // The 30 ml tube and the full-size tube have different retail codes.
    sizes: ["30ml", "75ml"],
    codes: ["3522931033614", "3522930003618"],
    guide: {
      language: "ko",
      purpose: "건조한 손의 보습과 보호",
      instructions: "필요할 때마다 손에 바르고 손톱과 큐티클까지 고루 펴 발라요.",
    },
  },
];

function compact(text) {
  return text.replace(/[™®]/g, "").normalize("NFKC").toLowerCase()
    .replaceAll("í", "i").replaceAll("è", "e").replaceAll("é", "e").replace(/\s/g, "");
}

export function sameProductName(a, b) {
  return compact(a) === compact(b);
}

function matches(entry, query, names) {
  const text = compact(query);
  return names.some(name => ["", ...entry.sizes].some(size => text === compact(name) + size));
}

export function reviewedMatch(query) {
  if ("code" in query) return reviewed.find(item => item.codes.includes(query.code));
  return reviewed.find(item => matches(item, query.name, [item.name, ...item.names]));
}

export async function brandCandidate(query, links, signal) {
  const exact = reviewedMatch(query);
  const candidates = exact ? [exact] : reviewed.filter(entry =>
    "name" in query && matches(entry, query.name, entry.searches));
  if (!candidates.length && "name" in query && links.length) return discoverBrand(query.name, links, signal);
  if (candidates.length !== 1) return;
  const entry = candidates[0];
  const found = links.some(link => {
    const title = compact(link.title.replaceAll(",", " "));
    if (/약용|화이트|미백|薬用|ホワイト|white|medicated|플러스|리뉴얼|세트|기획|\+/.test(title)) return false;
    const sizes = title.match(/\d+(?:\.\d+)?(?:ml|g)/g) ?? [];
    if (sizes.some(size => !entry.sizes.includes(size))) return false;
    return link.url === entry.url || [entry.name, ...entry.names].some(name => {
      const key = compact(name);
      const start = title.indexOf(key);
      if (start < 0) return false;
      const rest = title.slice(start + key.length);
      return !rest || entry.sizes.some(size => rest.startsWith(size)) || /^(?:출시|[|·,:()[\]-])/.test(rest);
    });
  });
  // Never promote a partial query without independent evidence from Daum.
  if (!exact && !found) return;
  const { name, detail, url, guide, codes, sizes } = entry;
  let live = false;
  if (found) {
    // A retailer may confirm the identity, but cannot choose the URL or
    // supply the text. Withhold stale summaries when the brand changes it.
    const page = await discoverBrand(entry.pageName ?? name, [{ url }], signal);
    if (page === null) return;
    if (page) {
      const original = JSON.stringify([page.guide.purpose, page.guide.instructions]);
      if (createHash("sha256").update(original).digest("hex") !== entry.revision) return;
      live = true;
    }
  }
  const size = "code" in query ? sizes[codes.indexOf(query.code)] : undefined;
  const identity = size ? detail + " · " + size : detail;
  return { name, detail: live ? identity : identity + " · 2026.12.21 확인한 공식 안내", url, guide, viaDaum: found, live };
}

// Only product pages with a known first-party structure. Rebuild the URL
// from a constrained path, without tracking parameters, user info or redirects.
function officialPage(link) {
  const url = new URL(link.url);
  if (url.username || url.password || url.search) return;
  if ((url.origin === "https://noevirgroup.jp" && /^\/sana\/g\/g\d{4,8}\/$/.test(url.pathname)) ||
      (url.origin === "https://en.caudalie.com" && /^\/p\/[A-Za-z0-9-]{1,16}\/[a-z0-9-]{1,130}\.html$/.test(url.pathname))) {
    return url.origin + url.pathname;
  }
}

function plain(value) {
  if (typeof value !== "string" || /[<>]|&(?:#|\w+;)|薬用|医薬|medicated|dosage|prescription/i.test(value)) return;
  const text = value.trim();
  if (text && text.length <= 500) return text;
}

function sanaPage(html, query) {
  const title = plain(html.match(/<meta property="og:title" content="([^"]+)"/i)?.[1]);
  if (!title?.startsWith("なめらか本舗") || ![title, "サナ " + title].some(n => compact(n) === compact(query))) return;
  const purpose = plain(html.match(/<meta property="og:description" content="([^"]+)"/i)?.[1]);
  const instructions = plain(html.match(/<b>ご使用法<\/b><\/span><br>\s*([^<]+)<br><br>\s*<\/p>/)?.[1]);
  if (purpose && instructions) return {
    name: "サナ " + title, detail: "사나 · 나메라카혼포", guide: { language: "ja", purpose, instructions },
  };
}

function caudaliePage(html, query) {
  const products = [];
  for (const block of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    const data = JSON.parse(block[1]);
    if (data?.["@type"] === "Product") products.push(data);
  }
  if (products.length !== 1) return;
  const product = products[0];
  const line = plain(product.category);
  const title = plain(product.name);
  if (product.brand?.name !== "Caudalie" || !line || !title) return;
  const name = "Caudalie " + line.replaceAll("™", "") + " " + title;
  if (compact(name) !== compact(query)) return;
  const how = product.subjectOf?.filter(item => item["@type"] === "HowTo");
  if (how?.length !== 1 || how[0].name !== title || how[0].step?.length !== 1) return;
  const steps = how[0].step[0].itemListElement?.filter(item => item["@type"] === "HowToDirection");
  if (steps?.length !== 1) return;
  const purpose = plain(product.description);
  const instructions = plain(steps[0].text);
  if (purpose && instructions) return {
    name, detail: "꼬달리 · " + line, guide: { language: "en", purpose, instructions },
  };
}

// Unreviewed products require one exact official page, never a blog snippet.
async function discoverBrand(name, links, signal) {
  const pages = [...new Set(links.map(officialPage).filter(Boolean))];
  if (pages.length !== 1 || signal.aborted) return;
  const url = pages[0];
  const japanese = url.startsWith("https://noevirgroup.jp/");
  const response = await fetch(url, {
    redirect: "error", cache: "no-store", signal: AbortSignal.any([signal, AbortSignal.timeout(4500)]),
  }).catch(() => undefined);
  if (!response?.ok || !response.headers.get("content-type")?.startsWith("text/html") || !response.body) return;
  const decoder = new TextDecoder(japanese ? "shift_jis" : "utf-8", { fatal: true });
  let html = "";
  for await (const chunk of response.body) {
    html += decoder.decode(chunk, { stream: true });
    if (html.length > 1_500_000) return;
  }
  html += decoder.decode();
  const product = japanese ? sanaPage(html, name) : caudaliePage(html, name);
  return product ? { ...product, url, viaDaum: true, live: true } : null;
}
