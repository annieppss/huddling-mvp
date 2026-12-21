import { useRef, useState, type ReactNode } from "react";
import type { SavedCard } from "./card.types";
import { productKind, PRODUCT_KINDS } from "./product-title";
import { calendarDate, dateLabel, DatePicker, dayDifference, useToday, type DateFilter } from "./cabinet-dates";

const pageSize = 10;
const normalize = (value: string) => value.normalize("NFKC").toLowerCase().replace(/\s/g, "");

function matchesKind(card: SavedCard, kind: string) {
  const label = productKind(card);
  if (kind === "복용약 전체") return label.startsWith("복용약");
  if (kind === "바르는 약 전체") return ["바르는 약", "연고", "MD 크림"].includes(label);
  return !kind || kind === label;
}

function matchesDate(card: SavedCard, filter: DateFilter, today: string) {
  const date = calendarDate(card.createdAt);
  if ("start" in filter) return date >= filter.start && date <= (filter.end || filter.start);
  const age = dayDifference(today, date);
  return !filter.days || (age >= 0 && age < filter.days);
}

export function CabinetBrowser({ cards, renderCard }: {
  cards: SavedCard[]; renderCard: (card: SavedCard, dense: boolean) => ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("");
  const [dates, setDates] = useState<DateFilter>({ days: 0 });
  const [oldest, setOldest] = useState(false);
  const [page, setPage] = useState(1);
  const today = useToday();
  const top = useRef<HTMLDivElement>(null);
  const text = normalize(query);
  const results = cards.filter(card => matchesKind(card, kind) && matchesDate(card, dates, today) &&
    (!text || [card.name, card.originalName, card.purpose, card.instructions, productKind(card), card.category]
      .some(field => field && normalize(field).includes(text))));
  results.sort((a, b) => oldest ? a.createdAt - b.createdAt : b.createdAt - a.createdAt);
  const total = results.length;
  const pages = Math.ceil(total / pageSize);
  const current = Math.max(1, Math.min(page, pages));
  const start = (current - 1) * pageSize;
  const end = Math.min(start + pageSize, total);
  const dense = cards.length >= pageSize;
  const chosenDate = "days" in dates && !dates.days ? "" : dateLabel(dates);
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
        <div className="flex items-center gap-2 rounded-2xl bg-surface pl-4 text-muted focus-within:ring-2 focus-within:ring-sky">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>
          </svg>
          <input type="search" ref={searchInput} className="min-h-12 min-w-0 flex-1 bg-transparent text-base font-medium text-foreground outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
            aria-label="내 약장 검색" placeholder="제품명, 원문, 용도 검색" enterKeyHint="search"
            value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} />
          {query && <button type="button" className="size-11 rounded-full text-xl" aria-label="검색어 지우기"
            onClick={() => { setQuery(""); setPage(1); searchInput.current?.focus(); }}>×</button>}
        </div>
        <div className="flex items-center gap-2">
          <label className="relative flex min-h-11 min-w-0 items-center gap-1 rounded-full border border-line-subtle px-3 focus-within:ring-2 focus-within:ring-sky data-[active=true]:border-brand data-[active=true]:bg-tint data-[active=true]:text-brand-ink"
            data-active={!!kind}>
            <span className="truncate">{kind || "제품 종류"}</span>
            <svg width="14" height="14" className="shrink-0" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.8" fill="none" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>
            <select className="absolute inset-0 size-full cursor-pointer text-base opacity-0" aria-label="제품 종류 필터" value={kind}
              onChange={event => { setKind(event.target.value); setPage(1); }}>
              <option value="">모든 종류</option>
              <option>바르는 약 전체</option>
              <option>복용약 전체</option>
              {PRODUCT_KINDS.map(label => <option key={label}>{label}</option>)}
            </select>
          </label>
          <DatePicker filter={dates} onChange={next => { setDates(next); setPage(1); }} />
          <button type="button" className="ml-auto flex min-h-11 shrink-0 items-center gap-1 text-muted"
            onClick={() => { setOldest(!oldest); setPage(1); }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 14V2L2 5m9-3v12l3-3"/>
            </svg>
            {oldest ? "오래된순" : "최신순"}
          </button>
        </div>
        {(text || kind || chosenDate) && <div className="flex items-center justify-between gap-2">
          <span className="min-w-0 break-keep text-muted" role="status">
            {[kind, chosenDate].filter(Boolean).map(label => label + " · ")}<b className="text-foreground">{total}개</b>
          </span>
          <button type="button" className="min-h-11 shrink-0 font-semibold text-brand-ink"
            onClick={() => { setQuery(""); setDates({ days: 0 }); setKind(""); setPage(1); }}>전체 보기</button>
        </div>}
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
