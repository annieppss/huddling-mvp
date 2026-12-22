import { productApi } from "@/app/cards/app-platform";
import { useEffect, useState } from "react";
import type { DrugGuide, Product, Query, SearchResult } from "@/app/api/products/catalogue";
import { translateKnownName } from "./translate-product-name";

const preference = "igemoyak:barcode-search:v1";

function automaticSearch() {
  try { return localStorage.getItem(preference) === "yes"; }
  catch { return false; }
}

// On bilingual packaging the generic description may be in another language
// in the catalogue. Keep the brand and line visible and editable before sending.
export function fullSearchName(label: string) {
  const translated = translateKnownName(label);
  if (translated && /^(사나 나메라카혼포|꼬달리) /.test(translated) && !/[ぁ-ヿ\p{Script=Han}]/u.test(translated)) {
    return translated.replace(/ \(네일 겸용\)$/, "");
  }
  return label;
}

function searchTerms(label: string) {
  const full = fullSearchName(label);
  if (full !== label) return full;
  if (/^caudal[ií]e /i.test(label) && label.length <= 80) return label;
  const words = label.normalize("NFD").replace(/\p{M}/gu, "").split(/\s+/);
  if (words.length >= 4 && words.slice(0, 2).every(word => /^[a-z]{4,}$/i.test(word))) {
    return words.slice(0, 2).join(" ");
  }
  return label.length <= 80 ? label : "";
}

type Props = {
  codes: string[][];
  suggestion: string;
  selected?: Product;
  guideStatus?: DrugGuide["status"] | "loading";
  suggested: string[];
  onSelect: (product?: Product) => void;
};

function guideMessage(status: Props["guideStatus"], suggested: string[]) {
  switch (status) {
    case "loading": return "식약처에서 용도와 쓰는 법을 확인하고 있어요…";
    case "unavailable": return "식약처 안내를 불러오지 못했어요. 설명서를 보고 직접 적어도 돼요.";
    case "missing": return "일치하는 식약처 안내를 찾지 못했어요. 제품 설명서를 확인해 주세요.";
    case "found": return suggested.length
      ? <>식약처 e약은요에서 <strong>{suggested.join("·")}</strong> 항목을 채웠어요. 제품 설명서의 사용법과 주의사항도 확인해 주세요.</>
      : "입력한 내용은 그대로 두었어요. 제품 설명서를 확인해 주세요.";
  }
}

// Mounted only for one completed scan. Removing a photo unmounts this panel,
// aborts its request and invalidates the parent's selection.
export function ProductLookup({ codes, suggestion, selected, guideStatus, suggested, onSelect }: Props) {
  const numbers = [...new Set(codes.flat())];
  const [automatic, setAutomatic] = useState(automaticSearch);
  const [manual, setManual] = useState<Query | null>();
  const [name, setName] = useState(() => searchTerms(suggestion));
  const [byName, setByName] = useState(!numbers.length);
  const [response, setResponse] = useState<{ query: Query; result?: SearchResult; error?: string }>();
  const [initial] = useState(() => numbers.length === 1 ? { code: numbers[0] } : undefined);
  const query = manual === undefined && automatic ? initial : manual;
  const current = response?.query === query ? response : undefined;
  const result = current?.result;
  const busy = !!query && !current;

  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    // A name search may also need the Daum fallback after the MFDS retry.
    const timeout = window.setTimeout(() => controller.abort(), "name" in query ? 30_000 : 17_000);
    let active = true;
    async function search(input: Query) {
      try {
        const res = await productApi("/api/products", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input), signal: controller.signal, credentials: "omit",
        });
        if (res.status === 400 || res.status === 429) {
          if (active) setResponse({ query: input, error: res.status === 429
            ? "검색이 많아 잠시 쉬고 있어요. 1분 뒤 다시 시도해 주세요."
            : "개인정보와 특수문자를 빼고 제품명만 2~80자로 적어 주세요." });
          return;
        }
        if (!res.ok) throw new Error();
        const result: SearchResult = await res.json();
        if (active) setResponse({ query: input, result });
      } catch {
        if (active) setResponse({ query: input, error: "검색에 연결하지 못했어요. 다시 시도하거나 직접 적어 주세요." });
      } finally {
        window.clearTimeout(timeout);
      }
    }
    const start = window.setTimeout(() => void search(query), 150);
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(start);
      window.clearTimeout(timeout);
    };
  }, [query]);

  function toggle(enabled: boolean) {
    try { localStorage.setItem(preference, enabled ? "yes" : "no"); }
    catch { /* In private mode, apply the choice to this scan only. */ }
    setAutomatic(enabled);
    if (!manual || "code" in manual) setManual(enabled && initial ? { ...initial } : null);
  }

  function showNameSearch() {
    setManual(null);
    setByName(true);
  }

  function submit() {
    if (name.trim()) {
      setByName(true);
      setManual({ name: name.trim() });
    }
  }

  if (selected) return (
    <section className="panel text-sm break-keep [overflow-wrap:anywhere]" aria-label="선택한 제품">
      <p className="font-semibold">검색한 제품명을 적용했어요</p>
      <p className="mt-1 text-muted">{selected.detail}</p>
      {selected.guide ? (
        <p role="status" className="mt-2 leading-relaxed">
          {suggested.length ? <>브랜드 공식 안내로 <strong>{suggested.join("·")}</strong> 항목을 채웠어요. 포장과 비교해 주세요.</>
            : "포장과 공식 안내를 확인해 주세요. 직접 적은 내용은 유지돼요."}
        </p>
      ) : guideStatus && <p role="status" className="mt-2 leading-relaxed">{guideMessage(guideStatus, suggested)}</p>}
      {guideStatus === "unavailable" && (
        <button type="button" className="block min-h-11 font-semibold underline" onClick={() => onSelect(selected)}>다시 불러오기</button>
      )}
      <div className="flex flex-wrap items-center justify-between">
        <Source product={selected} />
        <button type="button" className="min-h-11 font-semibold" onClick={() => onSelect()}>선택 취소</button>
      </div>
    </section>
  );

  return (
    <section className="rounded-2xl border border-line-subtle px-4 py-3 text-sm break-keep" aria-label="제품 검색">
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-2 text-base font-bold">
        바코드 자동 검색
        <input type="checkbox" role="switch" className="h-[26px] w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-line p-[3px] after:block after:size-5 after:rounded-full after:bg-background checked:bg-brand checked:after:translate-x-[18px]"
          checked={automatic} onChange={event => toggle(event.target.checked)} />
      </label>
      <p className="leading-relaxed text-muted">켜 두면 다음 스캔에도 바코드 번호만 외부 제품 DB에 보내요. 사진은 기기에서 읽어요.</p>
      {initial && !result?.products.length && <p className="mt-2 tabular-nums">읽은 바코드 · {initial.code}</p>}
      {initial && !query && !byName && (
        <button type="button" className="btn-secondary mt-3 w-full" onClick={() => setManual({ ...initial })}>이 바코드만 검색</button>
      )}
      {numbers.length > 1 && (
        <div className="mt-3">
          <p>여러 바코드가 보여요. 검색할 번호를 골라 주세요.</p>
          {numbers.map(code => <button key={code} type="button" className="mr-3 min-h-11 font-semibold underline"
            onClick={() => setManual({ code })}>{code} 검색</button>)}
        </div>
      )}
      {!numbers.length && <p className="mt-2">바코드를 찾지 못했어요. 뒷면 사진을 추가하거나 이름으로 찾아보세요.</p>}
      <div aria-live="polite" aria-busy={busy}>
        {busy && <p className="mt-3 font-semibold text-brand-ink">제품을 찾고 있어요…</p>}
        {current?.error && <p className="mt-3 text-danger">{current.error}</p>}
        {result && (result.products.length ? (
          <div className="mt-3 space-y-3">
            <p className="font-semibold">포장과 이름, 용량이 같은지 확인해 주세요.</p>
            {result.products.map(product => {
              const translated = translateKnownName(product.name);
              return (
                <article key={product.url} className="rounded-xl bg-surface p-3 [overflow-wrap:anywhere]">
                  <strong className="text-base">{translated ?? product.name}</strong>
                  {translated && <p className="mt-1 text-muted">{product.name}</p>}
                  <p className="mt-1">{product.detail}</p>
                  {product.guide && (
                    <p className="mt-2 leading-relaxed">
                      {product.viaDaum && (product.live ? "Daum 검색 후 공식 페이지와 대조했어요. " : "Daum에서 같은 이름을 찾았어요. ")}
                      {product.guide.language === "ko" ? "선택하면 브랜드 공식 안내로 용도와 쓰는 법의 빈칸을 채워요."
                        : "번역할 수 있는 브랜드 공식 안내로 빈칸을 채워요."}
                    </p>
                  )}
                  {product.source === "식약처" && product.itemSeq && (
                    <p className="mt-2 leading-relaxed">선택하면 식약처 e약은요에서 용도와 쓰는 법을 찾아 빈칸만 채워요.</p>
                  )}
                  <Source product={product} />
                  <button type="button" className="btn-primary w-full" onClick={() => {
                    const keepOriginal = product.guide && translated && translateKnownName(suggestion) === translated;
                    onSelect(keepOriginal ? { ...product, name: suggestion } : product);
                  }}>이 제품이 맞아요</button>
                </article>
              );
            })}
            <button type="button" className="min-h-11 w-full font-semibold" onClick={showNameSearch}>다른 제품이에요</button>
          </div>
        ) : (
          <div className="mt-3">
            <p>{result.unavailable ? "제품 DB에 연결하지 못했어요. 다시 시도하거나 직접 적어 주세요." :
              "일치하는 제품을 찾지 못했어요. 제품명을 짧게 바꿔서 검색해 보세요."}</p>
            {result.links.length > 0 && <p className="mt-2 font-semibold">Daum 검색 결과 · 참고용</p>}
            {result.links.map(link => <a className="block min-h-11 py-2 underline [overflow-wrap:anywhere]" key={link.url}
              target="_blank" rel="noreferrer" href={link.url}>{link.title} ↗</a>)}
            {query && "name" in query && !result.links.length &&
              <a className="inline-flex min-h-11 items-center underline" target="_blank" rel="noreferrer"
                href={"https://search.daum.net/search?q=" + encodeURIComponent(query.name)}>Daum에서 직접 찾아보기 ↗</a>}
          </div>
        ))}
      </div>
      {busy && <button type="button" className="min-h-11 font-semibold" onClick={() => setManual(null)}>검색 취소</button>}
      {query && "code" in query && (current?.error || result?.unavailable) && !result?.products.length &&
        <button type="button" className="min-h-11 font-semibold" onClick={() => setManual({ ...query })}>바코드 다시 검색</button>}
      {(!result?.products.length && (byName || result || current?.error)) ? (
        <div className="mt-3">
          <label className="block font-semibold">제품명으로 검색
            <input className="field" maxLength={80} placeholder="브랜드나 제품명" value={name}
              onChange={event => setName(event.target.value)}
              onKeyDown={event => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                if (!event.nativeEvent.isComposing && !busy) submit();
              }} />
          </label>
          <p className="my-2 leading-relaxed text-muted">개인정보를 빼 주세요. 검색을 누르면 위 이름만 외부 제품 DB와 Daum에 보내요. 공식 안내가 있으면 용도와 쓰는 법도 채울 수 있어요.</p>
          <button type="button" className="btn-secondary w-full" disabled={!name.trim() || busy} onClick={submit}>이름으로 검색</button>
        </div>
      ) : !busy && !result?.products.length && (
        <button type="button" className="min-h-11 font-semibold underline" onClick={showNameSearch}>제품명으로 검색</button>
      )}
    </section>
  );
}

function Source({ product }: { product: Product }) {
  return (
    <a className="inline-flex min-h-11 items-center underline underline-offset-4" target="_blank" rel="noreferrer" href={product.url}>
      {product.guide ? "브랜드 공식 안내 보기" : product.source + "에서 확인"} ↗
    </a>
  );
}
