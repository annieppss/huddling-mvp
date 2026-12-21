import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import type { SavedCard } from "./card.types";

export function calendarDate(time: number) {
  const date = new Date(time);
  const two = (n: number) => String(n).padStart(2, "0");
  return [date.getFullYear(), two(date.getMonth() + 1), two(date.getDate())].join("-");
}

function startClock(refresh: () => void) {
  let timer: number;
  function reset() {
    refresh();
    clearTimeout(timer);
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    timer = window.setTimeout(reset, midnight.getTime() - Date.now() + 100);
  }
  reset();
  document.addEventListener("visibilitychange", reset);
  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", reset);
  };
}

export function useToday() {
  return useSyncExternalStore(startClock, () => calendarDate(Date.now()), () => "");
}

// Compare local calendar labels as whole days, even across daylight saving changes.
export function dayDifference(a: string, b: string) {
  return (Date.parse(a) - Date.parse(b)) / 86_400_000;
}

const sheet = "sheet mx-auto mt-auto mb-0 max-h-[90dvh] w-full max-w-xl overscroll-contain rounded-t-[24px] bg-background p-5 pb-[calc(24px+env(safe-area-inset-bottom))] text-foreground backdrop:bg-foreground/50";

export function ExpiryAlerts({ cards }: { cards: SavedCard[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const today = useToday();
  const alerts = cards.map(card => ({ card, days: dayDifference(card.expiryDate, today) }))
    .filter(({ days }) => Number.isFinite(days) && days <= 30)
    .sort((a, b) => a.days - b.days);
  return (
    <>
      <button type="button" className="relative grid size-11 shrink-0 place-items-center rounded-xl hover:bg-surface"
        aria-label={"유통기한 알림 " + alerts.length + "개"} aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}>
        <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
          <path d="M5 10a7 7 0 0 1 14 0c0 3 1 4.5 2 6a1 1 0 0 1-.9 1.5H3.9A1 1 0 0 1 3 16c1-1.5 2-3 2-6ZM10 21q2 2 4 0M12 1v2" />
        </svg>
        {alerts.length > 0 && <span className="absolute top-0 right-0 min-w-5 rounded-full bg-brand-ink px-1 text-xs font-bold text-white ring-2 ring-background">{alerts.length > 99 ? "99+" : alerts.length}</span>}
      </button>
      <dialog className={sheet} ref={dialog} aria-labelledby="expiry-heading">
        <div className="flex items-center justify-between">
          <h2 id="expiry-heading" className="text-xl font-bold">유통기한 알림</h2>
          <button type="button" className="min-h-11 min-w-11 font-semibold" onClick={() => dialog.current?.close()}>닫기</button>
        </div>
        <p className="mb-4 text-sm break-keep text-muted">유통기한이 지났거나 30일 이내로 남은 기록이에요.</p>
        {alerts.length ? <ul className="divide-y divide-line-subtle">
          {alerts.map(({ card, days }) => (
            <li key={card.id}>
              <Link href={"/cards/" + encodeURIComponent(card.id)} prefetch={false} onClick={() => dialog.current?.close()}
                className="flex min-h-16 items-center justify-between gap-3 py-3">
                <span className="min-w-0">
                  <strong className="block truncate">{card.name || "이름 미확인"}</strong>
                  <time className="text-sm text-muted">{card.expiryDate}</time>
                </span>
                <span className={days < 0 ? "shrink-0 font-bold text-danger" : "shrink-0 font-bold text-brand-ink"}>
                  {days < 0 ? -days + "일 지남" : days === 0 ? "오늘까지" : days + "일 남음"}
                </span>
              </Link>
            </li>
          ))}
        </ul> : <p className="panel text-center">지금 확인할 알림이 없어요.</p>}
      </dialog>
    </>
  );
}

export type DateFilter = { days: number } | { start: string; end: string };
const presets = [[0, "전체"], [1, "오늘"], [7, "최근 7일"], [30, "최근 30일"]] as const;

export function dateLabel(filter: DateFilter) {
  if ("days" in filter) return presets.find(([days]) => days === filter.days)?.[1] ?? "";
  return filter.start + (filter.end && filter.end !== filter.start ? " ~ " + filter.end : "");
}

export function DatePicker({ filter, onChange }: { filter: DateFilter; onChange: (next: DateFilter) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const active = !("days" in filter) || filter.days > 0;
  function apply(next: DateFilter) {
    onChange(next);
    dialog.current?.close();
  }
  return (
    <>
      <button type="button" aria-haspopup="dialog" className="flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-line-subtle px-3 aria-pressed:border-brand aria-pressed:bg-tint aria-pressed:text-brand-ink"
        aria-pressed={active} onClick={() => {
          setStart("start" in filter ? filter.start : "");
          setEnd("end" in filter ? filter.end : "");
          dialog.current?.showModal();
        }}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 15h2"/>
        </svg>
        저장일
      </button>
      <dialog ref={dialog} className={sheet} aria-labelledby="dates-heading">
        <div className="flex items-center justify-between">
          <h2 id="dates-heading" className="text-xl font-bold">저장일로 찾기</h2>
          <button type="button" className="min-h-11 min-w-11" onClick={() => dialog.current?.close()}>닫기</button>
        </div>
        <div className="my-4 grid grid-cols-4 gap-1">
          {presets.map(([days, text]) => (
            <button key={days} type="button" aria-pressed={"days" in filter && filter.days === days}
              className="min-h-11 rounded-xl bg-surface aria-pressed:bg-foreground aria-pressed:text-background"
              onClick={() => apply({ days })}>{text}</button>
          ))}
        </div>
        <form onSubmit={event => { event.preventDefault(); if (start && (!end || start <= end)) apply({ start, end }); }}>
          <label className="block text-base">저장한 날짜
            <input type="date" className="field" required value={start} onChange={event => setStart(event.target.value)} />
          </label>
          <label className="mt-3 block text-base">끝 날짜 <span className="text-sm font-normal text-muted">(선택)</span>
            <input type="date" className="field" min={start} value={end} onChange={event => setEnd(event.target.value)} />
          </label>
          <p className="mt-2 text-sm font-normal text-muted" role="status">
            {start && end && end < start ? "끝 날짜는 시작일과 같거나 그 이후로 골라 주세요." : "하루만 찾으려면 끝 날짜를 비워 두세요."}
          </p>
          <button type="submit" className="btn-primary mt-5 w-full text-base" disabled={!start || !!end && end < start}>날짜 적용</button>
        </form>
      </dialog>
    </>
  );
}
