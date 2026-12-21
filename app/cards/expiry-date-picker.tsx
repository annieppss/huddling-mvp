"use client";

import { motion } from "motion/react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { useExpirySheet } from "@/app/cards/use-expiry-sheet";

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

function ChevronIcon({ direction, small = false }: { direction: "left" | "right" | "down"; small?: boolean }) {
  const rotation = { left: 180, right: 0, down: 90 }[direction];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={small ? "size-5" : "size-6"}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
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
  value: controlled,
  onChange,
  disabled = false,
  compact = false,
  min = "",
}: {
  name?: string;
  labelId: string;
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  compact?: boolean;
  min?: string;
}) {
  const { sheetRef, open, close, apply, style, handle } = useExpirySheet();
  const gridRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [localValue, setValue] = useState(defaultValue ?? "");
  const value = controlled ?? localValue;
  const earliest = parseIso(min);
  const [draft, setDraft] = useState<CalendarDate | null>(null);
  const [focusDate, setFocusDate] = useState<CalendarDate | null>(null);
  const [today, setToday] = useState<CalendarDate | null>(null);
  const [view, setView] = useState<SheetView>("days");
  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(0);
  const pendingFocus = useRef(false);

  useLayoutEffect(() => {
    if (!pendingFocus.current || !focusDate) return;
    pendingFocus.current = false;
    open();
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${toIso(focusDate)}"]`)?.focus();
  });

  function openSheet() {
    if (disabled) return;

    const now = new Date();
    const current = { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
    const selected = value < min ? null : parseIso(value);
    const start = selected ?? earliest ?? current;

    setToday(current);
    setDraft(selected);
    setFocusDate(start);
    setViewYear(start.year);
    setViewMonth(start.month);
    setView("days");
    pendingFocus.current = true;
  }

  function applyDraft() {
    if (!draft) return;
    apply(() => (onChange ?? setValue)(toIso(draft)));
  }

  function focusInMonth(year: number, month: number) {
    const day = Math.min(focusDate?.day ?? 1, daysInMonth(year, month));
    const next = { year, month, day };
    setFocusDate(earliest && toIso(next) < min ? earliest : next);
  }

  function moveMonth(step: number) {
    const moved = new Date(viewYear, viewMonth + step, 1);
    const year = clampYear(moved.getFullYear());
    const month = year === moved.getFullYear() ? moved.getMonth() : step < 0 ? 0 : 11;
    setViewYear(year);
    setViewMonth(month);
    focusInMonth(year, month);
  }

  function chooseMonth(month: number) {
    pendingFocus.current = true;
    setViewMonth(month);
    focusInMonth(viewYear, month);
    setView("days");
  }

  function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const step = steps[event.key];
    if (step === undefined || !focusDate) return;

    event.preventDefault();
    const next = shiftDate(focusDate, step);
    if (next.year < MIN_YEAR || next.year > MAX_YEAR || toIso(next) < min) return;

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
  const firstMonth = earliest?.year === viewYear ? earliest.month : 0;
  const atMinMonth = earliest?.year === viewYear && viewMonth === firstMonth;
  const tabStopDay = focusIso ? Number(focusIso.slice(8)) : atMinMonth ? earliest.day : 1;

  return (
    <>
      {name && <input type="hidden" name={name} value={value} disabled={disabled || !value} />}
      <button
        type="button"
        onClick={openSheet}
        disabled={disabled}
        aria-labelledby={labelId}
        aria-describedby={labelId + "-value"}
        aria-haspopup="dialog"
        className={`field flex min-w-0 items-center justify-between text-left ${compact
          ? "gap-1 px-2 text-sm font-medium min-[360px]:px-3 min-[360px]:text-base" : "gap-3"}`}
      >
        <span id={labelId + "-value"} className={value ? "tabular-nums" : "text-muted"}>
          {value || (compact ? "날짜 선택" : "날짜를 골라 주세요")}
        </span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className={compact ? "size-5 shrink-0" : "size-6 shrink-0 text-foreground"} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M3 10h18M8 3v4M16 3v4" />
        </svg>
      </button>

      <motion.dialog
        ref={sheetRef}
        style={style}
        aria-labelledby={titleId}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="expiry-sheet fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[92dvh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-t-2xl bg-background p-0 text-foreground"
      >
        <div className="px-[6px] pb-6 pt-2 sm:px-5">
          <div className="relative flex items-center justify-between px-3">
            <button
              type="button"
              onClick={close}
              aria-label="닫기"
              className="flex size-12 items-center justify-center rounded-full bg-foreground/10 text-foreground transition-colors hover:bg-foreground/20"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <div
              {...handle}
              data-testid="expiry-grip"
              aria-hidden="true"
              className="absolute left-1/2 grid h-12 w-32 -translate-x-1/2 cursor-grab touch-none place-items-center select-none active:cursor-grabbing"
            >
              <span className="h-[5px] w-10 rounded-full bg-line/50" />
            </div>
            <button
              type="button"
              onClick={applyDraft}
              disabled={!draft}
              className="btn-primary"
            >
              적용
            </button>
          </div>

          {view === "days" ? (
            <div className="mt-2">
              <div className="flex h-11 items-center justify-between px-2">
                <button
                  type="button"
                  onClick={() => setView("months")}
                  aria-label="연도와 월 고르기"
                  className="flex min-h-11 items-center gap-1 rounded-lg px-1 text-base font-bold"
                >
                  <span id={titleId}>{viewYear}년 {viewMonth + 1}월</span>
                  <span className="text-foreground"><ChevronIcon direction="right" small /></span>
                </button>
                <div className="flex">
                  <button
                    type="button"
                    onClick={() => moveMonth(-1)}
                    disabled={atMinMonth}
                    aria-label="이전 달"
                    className="flex size-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-foreground/10 disabled:opacity-30"
                  >
                    <ChevronIcon direction="left" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveMonth(1)}
                    aria-label="다음 달"
                    className="flex size-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-foreground/10"
                  >
                    <ChevronIcon direction="right" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 py-[6px] text-center text-sm font-medium text-foreground/70" aria-hidden="true">
                {WEEKDAYS.map((weekday) => (
                  <span key={weekday}>{weekday}</span>
                ))}
              </div>

              <div ref={gridRef} role="group" aria-labelledby={titleId} onKeyDown={moveFocus} className="grid grid-cols-7 gap-y-[2px]">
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
                      disabled={iso < min}
                      tabIndex={day === tabStopDay ? 0 : -1}
                      aria-pressed={isSelected}
                      aria-label={`${viewYear}년 ${viewMonth + 1}월 ${day}일`}
                      onClick={() => {
                        setDraft({ year: viewYear, month: viewMonth, day });
                        setFocusDate({ year: viewYear, month: viewMonth, day });
                      }}
                      className={`mx-auto flex h-11 w-full min-w-0 max-w-11 items-center justify-center rounded-full text-base transition-colors disabled:opacity-30 ${
                        isSelected
                          ? "bg-brand font-bold text-on-brand"
                          : isToday
                            ? "font-semibold underline underline-offset-4 hover:bg-foreground/10"
                            : "hover:bg-foreground/10"
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mt-2">
              <div className="flex h-11 items-center justify-between px-2">
                <button
                  type="button"
                  onClick={() => setView("days")}
                  aria-label="날짜 고르기"
                  className="flex min-h-11 items-center gap-1 rounded-lg px-1 text-base font-bold"
                >
                  <span id={titleId}>{viewYear}년</span>
                  <span className="text-foreground"><ChevronIcon direction="down" small /></span>
                </button>
                <div className="flex">
                  <button
                    type="button"
                    onClick={() => {
                      const year = clampYear(viewYear - 1);
                      if (earliest?.year === year && viewMonth < earliest.month) setViewMonth(earliest.month);
                      setViewYear(year);
                    }}
                    disabled={earliest?.year === viewYear}
                    aria-label="이전 해"
                    className="flex size-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-foreground/10 disabled:opacity-30"
                  >
                    <ChevronIcon direction="left" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewYear((year) => clampYear(year + 1))}
                    aria-label="다음 해"
                    className="flex size-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-foreground/10"
                  >
                    <ChevronIcon direction="right" />
                  </button>
                </div>
              </div>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {Array.from({ length: 12 }, (_, month) => (
                  <button
                    key={month}
                    type="button"
                    onClick={() => chooseMonth(month)}
                    disabled={month < firstMonth}
                    aria-pressed={month === viewMonth}
                    className={`min-h-12 rounded-full text-base transition-colors disabled:opacity-30 ${
                      month === viewMonth ? "bg-brand font-bold text-on-brand" : "hover:bg-foreground/10"
                    }`}
                  >
                    {month + 1}월
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.dialog>
    </>
  );
}
