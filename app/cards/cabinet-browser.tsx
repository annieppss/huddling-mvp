import { useRef, useState, type ReactNode } from "react";
import type { SavedCard } from "@/app/cards/card.types";
import { productKind } from "@/app/cards/product-title";
import { useToday } from "@/app/cards/cabinet-dates";
import { allRecords, CabinetFilters, dateLabel, matchesFilters, type Filters } from "@/app/cards/cabinet-filters";

const pageSize = 10;
const normalize = (value: string) => value.normalize("NFKC").toLowerCase().replace(/\s/g, "");

const viewKey = "igemwoyak.cabinet.view";
type View = "gallery" | "list";

function savedView(): View {
  try { return localStorage.getItem(viewKey) === "list" ? "list" : "gallery"; }
  catch { return "gallery"; }
}

function ViewPicker({ view, onChange }: { view: View; onChange: (value: View) => void }) {
  return (
    <div role="group" aria-label="약장 보기 방식" className="grid grid-cols-2 rounded-xl bg-surface">
      {(["gallery", "list"] as const).map(mode => (
        <button type="button" key={mode} aria-label={mode === "gallery" ? "갤러리형" : "목록형"}
          aria-pressed={mode === view} onClick={() => onChange(mode)}
          className="group grid size-11 place-items-center rounded-xl text-muted aria-pressed:text-foreground">
          <span className="grid h-9 w-10 place-items-center rounded-[9px] group-aria-pressed:bg-background group-aria-pressed:shadow-sm group-aria-pressed:ring-1 group-aria-pressed:ring-line-subtle">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              {mode === "gallery" ? <>
                <rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/>
                <rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>
              </> : <path d="M3 5h1m5 0h12M3 12h1m5 0h12M3 19h1m5 0h12" />}
            </svg>
          </span>
        </button>
      ))}
    </div>
  );
}

export function CabinetBrowser({ cards, renderCard }: {
  cards: SavedCard[]; renderCard: (card: SavedCard, dense: boolean) => ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>(allRecords);
  const [view, setView] = useState<View>(savedView);
  const [oldest, setOldest] = useState(false);
  const [page, setPage] = useState(1);
  const today = useToday();
  const top = useRef<HTMLDivElement>(null);
  const text = normalize(query);
  const matchingText = text ? cards.filter(card =>
    [card.name, card.originalName, card.purpose, card.instructions, productKind(card), card.category]
      .some(field => field && normalize(field).includes(text))) : cards;
  const results = matchingText.filter(card => matchesFilters(card, filters, today));
  results.sort((a, b) => oldest ? a.createdAt - b.createdAt : b.createdAt - a.createdAt);
  const total = results.length;
  const pages = Math.ceil(total / pageSize);
  const current = Math.max(1, Math.min(page, pages));
  const start = (current - 1) * pageSize;
  const end = Math.min(start + pageSize, total);
  const dense = view === "list";
  const chosenDate = dateLabel(filters.dates);

  function apply(next: Filters) {
    setFilters(next);
    setPage(1);
  }
  const first = Math.max(1, Math.min(current - 1, pages - 2));
  const searchInput = useRef<HTMLInputElement>(null);

  function go(next: number) {
    setPage(next);
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "start" });
  }

  return (
    <div ref={top} tabIndex={-1} className="scroll-mt-20 outline-none">
      <div role="search" aria-label="내 약장" className="mb-3 space-y-3 text-sm font-semibold">
        <div className="flex items-center rounded-2xl bg-surface pl-4 text-muted has-[input:focus]:ring-2 has-[input:focus]:ring-sky">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>
          </svg>
          <input type="search" ref={searchInput} className="ml-2 min-h-12 min-w-0 flex-1 bg-transparent text-base font-medium text-foreground outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
            aria-label="내 약장 검색" placeholder="제품명, 용도 검색" enterKeyHint="search"
            value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} />
          {query && <button type="button" className="size-11 rounded-full text-xl" aria-label="검색어 지우기"
            onClick={() => { setQuery(""); setPage(1); searchInput.current?.focus(); }}>×</button>}
          <span aria-hidden="true" className="h-5 w-px bg-line/30" />
          <CabinetFilters filters={filters} onApply={apply} cards={matchingText} today={today} />
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="flex min-h-11 shrink-0 items-center gap-1.5 font-semibold"
            onClick={() => { setOldest(!oldest); setPage(1); }}>
            <svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={oldest ? "M2 4h3M2 8h5M2 12h7M13 15V3l-3 3m3-3 3 3" : "M2 4h7M2 8h5M2 12h3M13 3v12l-3-3m3 3 3-3"}/>
            </svg>
            {oldest ? "오래된순" : "최신순"}
          </button>
          <span className="mr-auto text-muted" role="status">
            {(text || filters.kind || chosenDate) && "· " + total + "개"}
          </span>
          <ViewPicker view={view} onChange={next => {
            setView(next);
            try { localStorage.setItem(viewKey, next); } catch { /* Keep the selection for this visit. */ }
          }} />
        </div>
        {(filters.kind || chosenDate) && (
          <div className="flex flex-wrap items-center gap-x-2">
            {filters.kind && <button type="button" className="min-h-11 text-brand-ink"
              aria-label={filters.kind + " 필터 해제"} onClick={() => apply({ ...filters, kind: "" })}>
              <span className="rounded-full bg-tint px-3 py-2">{filters.kind}　×</span>
            </button>}
            {chosenDate && <button type="button" className="min-h-11 text-brand-ink"
              aria-label="저장일 필터 해제" onClick={() => apply({ ...filters, dates: allRecords.dates })}>
              <span className="rounded-full bg-tint px-3 py-2">{chosenDate}　×</span>
            </button>}
            <button type="button" className="ml-auto min-h-11 shrink-0 text-muted"
              onClick={() => { setQuery(""); apply(allRecords); }}>전체 보기</button>
          </div>
        )}
      </div>
      {total === 0 ? (
        <div className="py-12 text-center">
          <p className="text-lg font-bold">조건에 맞는 기록이 없어요</p>
          <p className="mt-1 text-sm text-muted">검색어나 제품 종류, 저장일을 바꿔 보세요.</p>
        </div>
      ) : (
        <ul aria-label="저장한 모약기록" className={dense ? "divide-y divide-line-subtle" : "grid grid-cols-2 gap-4"}>
          {results.slice(start, end).map(card => renderCard(card, dense))}
        </ul>
      )}
      {total >= pageSize && (
        <nav aria-label="약장 페이지" className="mt-4 space-y-3">
          <div role="status" className="flex items-center gap-4 text-sm font-semibold text-muted tabular-nums">
            <progress className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-chip accent-brand [&::-webkit-progress-bar]:bg-chip [&::-webkit-progress-value]:bg-brand" aria-label="현재까지 표시한 기록" value={end} max={total} />
            <span>{start + 1}–{end} / {total}개</span>
          </div>
          <div className="flex items-center justify-center gap-2 font-bold tabular-nums">
            <button type="button" className="size-11 text-2xl disabled:text-line" aria-label="이전 페이지" disabled={current === 1} onClick={() => go(current - 1)}>‹</button>
            {Array.from({ length: Math.min(3, pages) }, (_, i) => first + i).map(n => (
              <button key={n} type="button" aria-current={current === n ? "page" : undefined} aria-label={n + "페이지"}
                className="size-11 rounded-full hover:bg-surface aria-[current=page]:bg-foreground aria-[current=page]:text-background"
                onClick={() => go(n)}>{n}</button>
            ))}
            <button type="button" className="size-11 text-2xl disabled:text-line" aria-label="다음 페이지" disabled={current === pages} onClick={() => go(current + 1)}>›</button>
          </div>
        </nav>
      )}
    </div>
  );
}
