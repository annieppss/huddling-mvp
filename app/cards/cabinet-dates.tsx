import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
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

export const cabinetSheet = "sheet mx-auto mt-auto mb-0 max-h-[90dvh] w-full max-w-xl overscroll-contain rounded-t-[24px] bg-background p-5 pb-[calc(24px+env(safe-area-inset-bottom))] text-foreground backdrop:bg-foreground/50";

export function ExpiryAlerts({ cards }: { cards: SavedCard[] }) {
  const [open, setOpen] = useState(false);
  const bell = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const today = useToday();
  const alerts = cards.map(card => ({ card, days: dayDifference(card.expiryDate, today) }))
    .filter(({ days }) => Number.isFinite(days) && days <= 30)
    .sort((a, b) => a.days - b.days);
  function dismiss() {
    setOpen(false);
    bell.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (open) panel.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <div className="relative shrink-0"
      onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => { if (open && event.key === "Escape") dismiss(); }}>
      {/* Consume the dismissing tap so it cannot also open a card underneath. */}
      {open && <div aria-hidden="true" className="fixed inset-0" onClick={dismiss} />}
      <button ref={bell} type="button" className="relative grid size-11 place-items-center rounded-xl hover:bg-surface aria-expanded:bg-surface"
        aria-label={"유통기한 알림 " + alerts.length + "개"} aria-haspopup="dialog"
        aria-expanded={open} aria-controls={open ? "expiry-alerts" : undefined}
        onClick={() => setOpen(value => !value)}>
        <span aria-hidden="true" className="grid size-6 place-items-center">
          <span className="h-[21.5px] w-[19.5045px] bg-foreground [mask:url('/cabinet-bell.svg')_center_no-repeat]" />
        </span>
        {alerts.length > 0 && (
          <span aria-hidden="true" className="absolute top-2 right-[9px] size-[7px] rounded-full bg-brand ring-2 ring-background" />
        )}
      </button>
      {open && (
        <div ref={panel} role="dialog" tabIndex={-1} id="expiry-alerts" aria-labelledby="expiry-heading"
          className="absolute top-full -right-11 mt-2.5 flex max-h-[min(440px,65dvh)] w-[min(336px,calc(100vw-40px))] flex-col rounded-2xl border border-line-subtle bg-background shadow-[0_6px_28px_#21212426,0_2px_6px_#2121240a] outline-none">
          <span aria-hidden="true" className="absolute -top-[7px] right-[59px] size-3 rotate-45 border-t border-l border-line-subtle bg-background" />
          <div className="flex shrink-0 items-center justify-between pt-1 pr-1.5 pl-4">
            <h2 id="expiry-heading" className="text-lg font-bold">유통기한 알림</h2>
            <button type="button" aria-label="닫기" className="grid size-11 place-items-center rounded-full text-muted hover:bg-surface" onClick={dismiss}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="m5 5 14 14M19 5 5 19" />
              </svg>
            </button>
          </div>
          {alerts.length ? (
            <>
              <p className="mx-4 border-b border-line-subtle pb-3 text-sm text-balance break-keep text-muted">기한이 지났거나 30일 이내로 남은 기록이에요.</p>
              <ul className="divide-y divide-line-subtle overflow-y-auto overscroll-contain rounded-b-2xl">
                {alerts.map(({ card, days }) => (
                  <li key={card.id}>
                    <Link href={"/cards/" + encodeURIComponent(card.id)} prefetch={false} onClick={() => setOpen(false)}
                      className="flex items-center gap-2 px-4 py-3 hover:bg-surface focus-visible:-outline-offset-2 active:bg-surface">
                      <span className="min-w-0 flex-1">
                        <strong className="line-clamp-2 text-balance break-keep [overflow-wrap:anywhere]">{card.name || "이름 미확인"}</strong>
                        <time className="mt-1 block text-sm text-muted" dateTime={card.expiryDate}>{card.expiryDate.replaceAll("-", ".")}</time>
                      </span>
                      <span className={days < 0 ? "shrink-0 text-sm font-bold text-danger" : "shrink-0 text-sm font-bold text-brand-ink"}>
                        {days < 0 ? -days + "일 지남" : days === 0 ? "오늘까지" : days + "일 남음"}
                      </span>
                      <svg width="16" height="16" className="shrink-0 text-muted" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="m6 3 5 5-5 5" />
                      </svg>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : <p className="px-4 pt-1 pb-5 text-sm text-muted">지금 확인할 알림이 없어요.</p>}
        </div>
      )}
    </div>
  );
}
