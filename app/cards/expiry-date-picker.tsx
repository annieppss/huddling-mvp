"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
const MIN_YEAR = 2000;
const MAX_YEAR = 2100;

type CalendarDate = { year: number; month: number; day: number };
type SheetView = "days" | "months";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function toIso({ year, month, day }: CalendarDate): string {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

function parseIso(value: string): CalendarDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]) - 1, day: Number(match[3]) };
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function shiftDate({ year, month, day }: CalendarDate, days: number): CalendarDate {
  const moved = new Date(year, month, day + days);
  return { year: moved.getFullYear(), month: moved.getMonth(), day: moved.getDate() };
}

function clampYear(year: number): number {
  return Math.min(MAX_YEAR, Math.max(MIN_YEAR, year));
}

function ChevronIcon({ direction }: { direction: "left" | "right" | "down" }) {
  const rotation = { left: 180, right: 0, down: 90 }[direction];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ transform: `rotate(${rotation}deg)` }}
    >
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

export function ExpiryDatePicker({
  name,
  labelId,
  defaultValue,
  disabled,
}: {
  name: string;
  labelId: string;
  defaultValue?: string;
  disabled: boolean;
}) {
  const sheetRef = useRef<HTMLDialogElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [value, setValue] = useState(defaultValue ?? "");
  const [draft, setDraft] = useState<CalendarDate | null>(null);
  const [focusDate, setFocusDate] = useState<CalendarDate | null>(null);
  const [today, setToday] = useState<CalendarDate | null>(null);
  const [view, setView] = useState<SheetView>("days");
  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(0);
  const pendingFocus = useRef(false);

  useEffect(() => {
    if (!pendingFocus.current || !focusDate) return;
    pendingFocus.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${toIso(focusDate)}"]`)?.focus();
  }, [focusDate, viewYear, viewMonth]);

  function openSheet() {
    if (disabled) return;

    const now = new Date();
    const current = { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
    const selected = parseIso(value);
    const start = selected ?? current;

    setToday(current);
    setDraft(selected);
    setFocusDate(start);
    setViewYear(start.year);
    setViewMonth(start.month);
    setView("days");
    sheetRef.current?.showModal();
  }

  function closeSheet() {
    sheetRef.current?.close();
  }

  function applyDraft() {
    if (!draft) return;
    setValue(toIso(draft));
    closeSheet();
  }

  function moveMonth(step: number) {
    const moved = new Date(viewYear, viewMonth + step, 1);
    const year = clampYear(moved.getFullYear());
    const month = year === moved.getFullYear() ? moved.getMonth() : step < 0 ? 0 : 11;
    setViewYear(year);
    setViewMonth(month);
    setFocusDate({ year, month, day: Math.min(focusDate?.day ?? 1, daysInMonth(year, month)) });
  }

  function chooseMonth(month: number) {
    setViewMonth(month);
    setFocusDate({ year: viewYear, month, day: Math.min(focusDate?.day ?? 1, daysInMonth(viewYear, month)) });
    setView("days");
  }

  function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const step = steps[event.key];
    if (step === undefined || !focusDate) return;

    event.preventDefault();
    const next = shiftDate(focusDate, step);
    if (next.year < MIN_YEAR || next.year > MAX_YEAR) return;

    setFocusDate(next);
    setViewYear(next.year);
    setViewMonth(next.month);
    pendingFocus.current = true;
  }

  const selectedIso = draft ? toIso(draft) : "";
  const todayIso = today ? toIso(today) : "";
  const focusIso = focusDate && focusDate.year === viewYear && focusDate.month === viewMonth ? toIso(focusDate) : "";
  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const dayCount = daysInMonth(viewYear, viewMonth);
  const tabStopDay = focusIso ? Number(focusIso.slice(8)) : 1;

  return (
    <>
      <input type="hidden" name={name} value={value} disabled={disabled || !value} />
      <button
        type="button"
        onClick={openSheet}
        disabled={disabled}
        aria-labelledby={labelId}
        aria-haspopup="dialog"
        className="field mt-1 flex items-center justify-between gap-3 text-left disabled:cursor-not-allowed disabled:opacity-40"
      >
        <span className={value ? "" : "text-muted"}>{value || "날짜를 골라 주세요"}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0 text-brand" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M3 10h18M8 3v4M16 3v4" />
        </svg>
      </button>

      <dialog
        ref={sheetRef}
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeSheet();
        }}
        className="sheet fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-b-0 border-line-subtle bg-surface p-0 text-foreground backdrop:bg-black/60"
      >
        <div className="p-4 pb-6">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={closeSheet}
              aria-label="닫기"
              className="flex size-12 items-center justify-center rounded-full bg-surface-hover text-foreground transition-colors hover:bg-line-subtle"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <button type="button" onClick={applyDraft} disabled={!draft} className="btn-primary rounded-full px-8">
              적용
            </button>
          </div>

          {view === "days" ? (
            <div className="mt-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setView("months")}
                  aria-label="연도와 월 고르기"
                  className="flex min-h-12 items-center gap-1 rounded-lg px-1 text-xl font-bold"
                >
                  <span id={titleId}>{viewYear}년 {viewMonth + 1}월</span>
                  <span className="text-brand"><ChevronIcon direction="down" /></span>
                </button>
                <div className="flex">
                  <button
                    type="button"
                    onClick={() => moveMonth(-1)}
                    aria-label="이전 달"
                    className="flex size-12 items-center justify-center rounded-full text-brand transition-colors hover:bg-surface-hover"
                  >
                    <ChevronIcon direction="left" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveMonth(1)}
                    aria-label="다음 달"
                    className="flex size-12 items-center justify-center rounded-full text-brand transition-colors hover:bg-surface-hover"
                  >
                    <ChevronIcon direction="right" />
                  </button>
                </div>
              </div>

              <div className="mt-2 grid grid-cols-7 text-center text-sm font-medium text-muted" aria-hidden="true">
                {WEEKDAYS.map((weekday) => (
                  <span key={weekday} className="py-2">{weekday}</span>
                ))}
              </div>

              <div ref={gridRef} role="group" aria-labelledby={titleId} onKeyDown={moveFocus} className="grid grid-cols-7 gap-y-1">
                {Array.from({ length: firstWeekday }, (_, index) => (
                  <span key={`blank-${index}`} aria-hidden="true" />
                ))}
                {Array.from({ length: dayCount }, (_, index) => {
                  const day = index + 1;
                  const iso = toIso({ year: viewYear, month: viewMonth, day });
                  const isSelected = iso === selectedIso;
                  const isToday = iso === todayIso;
                  return (
                    <button
                      key={day}
                      type="button"
                      data-date={iso}
                      tabIndex={day === tabStopDay ? 0 : -1}
                      aria-pressed={isSelected}
                      aria-label={`${viewYear}년 ${viewMonth + 1}월 ${day}일`}
                      onClick={() => {
                        setDraft({ year: viewYear, month: viewMonth, day });
                        setFocusDate({ year: viewYear, month: viewMonth, day });
                      }}
                      className={`mx-auto flex size-11 items-center justify-center rounded-full text-base transition-colors ${
                        isSelected
                          ? "bg-brand font-bold text-on-brand"
                          : isToday
                            ? "border border-brand font-semibold hover:bg-surface-hover"
                            : "hover:bg-surface-hover"
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mt-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setViewYear((year) => clampYear(year - 1))}
                  aria-label="이전 해"
                  className="flex size-12 items-center justify-center rounded-full text-brand transition-colors hover:bg-surface-hover"
                >
                  <ChevronIcon direction="left" />
                </button>
                <span id={titleId} className="text-xl font-bold">{viewYear}년</span>
                <button
                  type="button"
                  onClick={() => setViewYear((year) => clampYear(year + 1))}
                  aria-label="다음 해"
                  className="flex size-12 items-center justify-center rounded-full text-brand transition-colors hover:bg-surface-hover"
                >
                  <ChevronIcon direction="right" />
                </button>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {Array.from({ length: 12 }, (_, month) => (
                  <button
                    key={month}
                    type="button"
                    onClick={() => chooseMonth(month)}
                    aria-pressed={month === viewMonth}
                    className={`min-h-12 rounded-lg text-base font-semibold transition-colors ${
                      month === viewMonth ? "bg-brand text-on-brand" : "bg-surface-hover hover:bg-line-subtle"
                    }`}
                  >
                    {month + 1}월
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setView("days")} className="btn-secondary mt-3 w-full">
                날짜 고르기로 돌아가기
              </button>
            </div>
          )}

          <p className="mt-4 text-muted">
            {draft ? `${draft.year}년 ${draft.month + 1}월 ${draft.day}일을 골랐어요.` : "날짜를 고르고 적용을 눌러 주세요."}
          </p>
        </div>
      </dialog>
    </>
  );
}
