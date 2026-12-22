import { productApi } from "@/app/cards/app-platform";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Product, SearchResult } from "@/app/api/products/catalogue";
import type { LabelScan } from "@/app/cards/use-label-scan";
import { fullSearchName } from "@/app/cards/product-lookup";

const setting = "igemoyak:official-search:v1";
let sessionChoice: boolean | undefined;

function preference() {
  try { return sessionChoice ?? localStorage.getItem(setting) === "yes"; }
  catch { return sessionChoice ?? false; }
}

function subscribe(refresh: () => void) {
  window.addEventListener(setting, refresh);
  window.addEventListener("storage", refresh);
  return () => {
    window.removeEventListener(setting, refresh);
    window.removeEventListener("storage", refresh);
  };
}

function remember(on: boolean) {
  try {
    localStorage.setItem(setting, on ? "yes" : "no");
    sessionChoice = undefined;
  } catch {
    sessionChoice = on;
  }
  window.dispatchEvent(new Event(setting));
}

// Never submit a prominent logo, shortened search term, personal label or edit.
function candidate(scan?: LabelScan) {
  const reading = scan?.readings?.name;
  if (!reading || reading.partial || reading.unverifiedTitle) return "";
  const raw = reading.value.normalize("NFKC").trim();
  if (/(?:\d[ .()-]*){7}|성명|환자|처방|생년|연락처|병원|약국|주소|의원|환자명|patient|address|prescription|birthday|氏名|患者|電話|住所|姓名|@|https?|\bwww\b/iu.test(raw)) return "";
  const name = fullSearchName(raw);
  return /^[\p{L}\p{M}\p{N} .&'’(),%+·・-]{2,80}$/u.test(name) ? name : "";
}

type ResponseState = { pages: LabelScan["pages"]; product?: Product; message?: string };

export function useOfficialSearch(scan?: LabelScan) {
  const enabled = useSyncExternalStore(subscribe, preference, () => false);
  const [response, setResponse] = useState<ResponseState>();
  const [skipped, setSkipped] = useState<LabelScan["pages"]>();
  const pages = scan?.pages;
  const codes = [...new Set(scan?.codes?.flat())];
  const name = enabled && pages && skipped !== pages && codes.length <= 1 ? candidate(scan) : "";
  const code = codes[0];
  const current = name && response?.pages === pages ? response : undefined;

  useEffect(() => {
    if (!name || !pages || current) return;
    const controller = new AbortController();
    let active = true;
    const timeout = window.setTimeout(() => controller.abort(), 16_000);
    const start = window.setTimeout(async () => {
      try {
        const result = await productApi("/api/products", {
          method: "POST", body: JSON.stringify({ autoName: name }),
          headers: { "Content-Type": "application/json" }, credentials: "omit", signal: controller.signal,
        });
        if (!result.ok) throw new Error();
        const data: SearchResult = await result.json();
        if (!active) return;
        if (data.unavailable) throw new Error();
        const match = data.products.length === 1 ? data.products[0] : undefined;
        if (match?.source === "브랜드 공식" && match.live && match.viaDaum && match.guide &&
            (!code || match.packageCodes?.includes(code))) {
          setResponse({ pages, product: match });
        } else {
          setResponse({ pages, message: "같은 제품의 공식 안내를 확인하지 못했어요. 아래에서 직접 찾을 수 있어요." });
        }
      } catch {
        if (active) setResponse({ pages, message: "지금은 자동 검색을 쓸 수 없어요. 사진에서 읽은 내용은 그대로 남겨 뒀어요." });
      } finally {
        window.clearTimeout(timeout);
      }
    }, 300);
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(start);
      window.clearTimeout(timeout);
    };
  }, [name, pages, current, code]);

  return {
    enabled, pending: !!name && !current, product: current?.product,
    message: current?.message ?? (enabled && pages && !name && skipped !== pages
      ? "제품명이 불확실하거나 바코드가 여러 개라 자동 검색을 건너뛰었어요." : undefined),
    skip: () => setSkipped(pages),
    toggle: (on: boolean) => {
      setSkipped(undefined);
      setResponse(undefined);
      remember(on);
    },
  };
}

export function OfficialSearch({ search }: { search: ReturnType<typeof useOfficialSearch> }) {
  return (
    <div className="mt-3 border-t border-line-subtle pt-2">
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-2 text-base font-bold">
        제품 정보 자동 검색
        <input type="checkbox" role="switch" checked={search.enabled}
          onChange={e => search.toggle(e.currentTarget.checked)}
          className="h-[26px] w-11 shrink-0 appearance-none rounded-full bg-line p-[3px] after:block after:size-5 after:rounded-full after:bg-background checked:bg-brand checked:after:translate-x-[18px]" />
      </label>
      <p className="text-muted">켜면 사진에서 읽은 제품명만 다음에 보내요. 브랜드 공식 안내와 일치할 때 용도와 쓰는 법의 빈칸을 채워요.</p>
    </div>
  );
}

export function OfficialSearchResult({ search, suggested }: {
  search: ReturnType<typeof useOfficialSearch>; suggested: string[];
}) {
  if (!search.pending && !search.message && !search.product) return null;
  return (
    <div role="status" className="font-medium text-brand-ink">
      {search.pending && <div className="flex items-center justify-between gap-2">
        다음에서 공식 안내를 찾고 있어요…
        <button type="button" className="min-h-11 shrink-0 underline" onClick={search.skip}>건너뛰기</button>
      </div>}
      {search.message && <p className="mt-2">{search.message}</p>}
      {search.product && <div className="mt-3 rounded-xl bg-tint p-3">
        <p className="font-bold">브랜드 공식 안내를 확인했어요</p>
        <p className="mt-1 text-foreground">{search.product.detail}</p>
        {!!suggested.length && <p className="mt-1">{suggested.join("·")} 항목을 채웠어요.</p>}
        <div className="flex flex-wrap justify-between gap-x-3">
          <a className="inline-flex min-h-11 items-center underline" href={search.product.url} target="_blank" rel="noreferrer">브랜드 공식 안내 보기 ↗</a>
          <button className="min-h-11 text-foreground" type="button" onClick={search.skip}>적용 취소</button>
        </div>
      </div>}
    </div>
  );
}
