import { useRef, useState } from "react";
import { cabinetSheet, calendarDate, dayDifference } from "@/app/cards/cabinet-dates";
import { ExpiryDatePicker as DatePicker } from "@/app/cards/expiry-date-picker";
import { PRODUCT_KINDS, productKind } from "@/app/cards/product-title";
import type { SavedCard } from "@/app/cards/card.types";

const presets = [[0, "전체"], [1, "오늘"], [7, "최근 7일"], [30, "최근 30일"]] as const;
type Dates = { days: number } | { start: string; end: string };
export type Filters = { kind: string; dates: Dates };
export const allRecords: Filters = { kind: "", dates: { days: 0 } };

export function dateLabel(dates: Dates) {
  if ("days" in dates) return dates.days ? presets.find(([days]) => days === dates.days)?.[1] : "";
  return dates.start + (dates.end && dates.end !== dates.start ? " ~ " + dates.end : "");
}

export function matchesFilters(card: SavedCard, { kind, dates }: Filters, today: string) {
  if (kind) {
    const label = productKind(card);
    const matches = kind === "복용약 전체" ? label.startsWith("복용약")
      : kind === "바르는 약 전체" ? ["바르는 약", "연고", "MD 크림"].includes(label)
        : kind === label;
    if (!matches) return false;
  }
  const date = calendarDate(card.createdAt);
  if ("start" in dates) return date >= dates.start && date <= (dates.end || dates.start);
  const age = dayDifference(today, date);
  return !dates.days || (age >= 0 && age < dates.days);
}

export function CabinetFilters({ filters, onApply, cards, today }: {
  filters: Filters; onApply: (next: Filters) => void; cards: SavedCard[]; today: string;
}) {
  const sheet = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(filters);
  const { dates, kind } = draft;
  const range = "start" in dates;
  const invalid = range && !!dates.end && dates.end < dates.start;
  const incomplete = range && !dates.start;
  const active = Number(!!filters.kind) + Number(!!dateLabel(filters.dates));
  const count = cards.filter(card => matchesFilters(card, draft, today)).length;

  return (
    <>
      <button type="button" aria-haspopup="dialog" aria-label={active ? "필터 " + active + "개 적용됨" : "필터"}
        className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 font-bold text-foreground data-[active=true]:text-brand-ink"
        data-active={!!active} onClick={() => { setDraft(filters); sheet.current?.showModal(); }}>
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M3 7h3m6 0h9M3 17h9m6 0h3" />
          <circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>
        </svg>
        필터{active > 0 && <span>{active}</span>}
      </button>
      <dialog ref={sheet} className={cabinetSheet} aria-labelledby="filters-title"
        onPointerDownCapture={event => { event.currentTarget.dataset.pointer = ""; }}
        onKeyDownCapture={event => { delete event.currentTarget.dataset.pointer; }}>
        <form className="space-y-5" onSubmit={event => {
          event.preventDefault();
          if (invalid || incomplete) return;
          onApply(draft);
          sheet.current?.close();
        }}>
          <div className="flex items-center justify-between">
            <h2 id="filters-title" className="text-xl font-bold">필터</h2>
            <button type="button" aria-label="필터 닫기" className="-mr-2 grid size-11 place-items-center rounded-full hover:bg-surface"
              onClick={() => sheet.current?.close()}>
              <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="m5 5 14 14M19 5 5 19"/>
              </svg>
            </button>
          </div>
          <label className="block text-base font-bold">
            제품 종류
            <span className="relative mt-2 block">
              <select className="field mt-0 h-12 min-w-0 appearance-none pr-10 font-medium" aria-label="제품 종류 필터" value={kind}
                onChange={event => setDraft({ ...draft, kind: event.target.value })}>
                <option value="">모든 종류</option>
                <option>바르는 약 전체</option>
                <option>복용약 전체</option>
                {PRODUCT_KINDS.map(label => <option key={label}>{label}</option>)}
              </select>
              <svg className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2" aria-hidden="true"
                viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </span>
          </label>
          <fieldset className="min-w-0 space-y-2">
            <legend className="mb-2 text-base font-bold">저장일</legend>
            <div className="grid grid-cols-4 gap-1.5">
              {presets.map(([days, text]) => (
                <button type="button" key={days} aria-pressed={!range && dates.days === days}
                  className="min-h-11 rounded-xl bg-surface font-semibold aria-pressed:bg-foreground aria-pressed:text-background"
                  onClick={() => setDraft({ ...draft, dates: { days } })}>{text}</button>
              ))}
            </div>
            <button type="button" aria-expanded={range}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line-subtle aria-expanded:border-brand aria-expanded:bg-tint aria-expanded:text-brand-ink"
              onClick={() => setDraft({ ...draft, dates: range ? { days: 0 } : { start: "", end: "" } })}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 15h2"/>
              </svg>
              날짜 직접 선택
            </button>
            {range && <div className="pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="min-w-0">
                  <span id="saved-start">저장한 날짜</span>
                  <DatePicker compact labelId="saved-start" value={dates.start}
                    onChange={start => setDraft({ ...draft, dates: { ...dates, start } })} />
                </div>
                <div className="min-w-0">
                  <span id="saved-end">끝 날짜 <span className="font-normal text-muted">(선택)</span></span>
                  <DatePicker compact labelId="saved-end" min={dates.start} value={dates.end}
                    onChange={end => setDraft({ ...draft, dates: { ...dates, end } })} />
                </div>
              </div>
              {invalid && <p role="alert" className="mt-2 font-normal text-danger">끝 날짜를 시작일과 같거나 그 이후로 골라 주세요.</p>}
              {dates.end ? (
                <button type="button" className="ml-auto block min-h-11 text-muted underline underline-offset-4"
                  onClick={() => setDraft({ ...draft, dates: { ...dates, end: "" } })}>끝 날짜 지우기</button>
              ) : (
                <p className="mt-2 font-normal break-keep text-muted">하루만 찾으려면 끝 날짜를 비워 두세요.</p>
              )}
            </div>}
          </fieldset>
          <div className="flex gap-3 pt-1 text-base">
            <button type="button" className="btn-secondary" onClick={() => setDraft(allRecords)}>초기화</button>
            <button type="submit" className="btn-primary flex-1" disabled={invalid || incomplete}>
              {invalid || incomplete ? "필터 적용" : count + "개 보기"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
