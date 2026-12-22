"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ExampleButton, ExamplePhoto } from "@/app/cards/example-record";
import { RecordIcon } from "@/app/cards/record-icon";
import { isDeviceApp } from "@/app/cards/app-platform";

const seenKey = "igemwoyak.cabinet.guide-seen";
let seenInTab = false;

// Called only once the cabinet has loaded. Users with existing cards can opt in.
export function isFirstCabinetVisit() {
  if (seenInTab) return false;
  seenInTab = true;
  try {
    if (localStorage.getItem(seenKey)) return false;
    localStorage.setItem(seenKey, "1");
  } catch {
    // The in-memory flag still works when storage is blocked.
  }
  return true;
}

const GuideContext = createContext<{ active: boolean; setActive: (value: boolean) => void } | null>(null);

export function CabinetGuideProvider({ children }: { children: ReactNode }) {
  // Keep the two steps together across /cards and /cards/new, never across a reload.
  const [active, setActive] = useState(false);
  useEffect(() => () => setActive(false), []);
  return <GuideContext.Provider value={{ active, setActive }}>{children}</GuideContext.Provider>;
}

export function useCabinetGuide() {
  const guide = useContext(GuideContext);
  if (!guide) throw new Error("CabinetGuideProvider is missing");
  return guide;
}

type GuideProps =
  | { step: 1; onExample: () => void }
  | { step: 2; onPhoto: () => void; onPractice: () => void };

function GuideArrow({ first }: { first: boolean }) {
  return (
    <svg className="guide-arrow" width="72" height="72" viewBox="0 0 72 72"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path strokeDasharray="1 5" d={first ? "M42 2 C76 20 60 54 5 65" : "M36 67 Q-16 52 13 4"} />
      <path d={first ? "M10 57 L4 65 L14 70" : "M3 6 L14 3 L15 14"} />
    </svg>
  );
}

function Chevron() {
  return <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
    <path d="m7 4 5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

function openGuide(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  dialog.showModal();
  dialog.querySelector("h2")?.focus({ preventScroll: true });
  return () => dialog.close();
}

export function CabinetGuide(props: GuideProps) {
  const { setActive } = useCabinetGuide();
  const router = useRouter();
  const touch = useRef<{ x: number; y: number } | null>(null);
  const first = props.step === 1;
  const close = () => setActive(false);
  const next = () => router.push("/cards/new");
  const previous = () => router.back();

  return (
    <dialog
      ref={openGuide}
      aria-labelledby="guide-heading"
      aria-describedby="guide-description"
      className="cabinet-guide"
      data-step={props.step}
      onCancel={close}
      onKeyDown={(event) => {
        if (first && event.key === "ArrowRight") next();
        if (!first && event.key === "ArrowLeft") previous();
      }}
      onTouchStart={({ touches }) => {
        touch.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
      }}
      onTouchEnd={({ changedTouches }) => {
        const start = touch.current;
        touch.current = null;
        if (!start) return;
        const dx = changedTouches[0].clientX - start.x;
        const dy = changedTouches[0].clientY - start.y;
        if (Math.abs(dx) < 48 || Math.abs(dx) < 2 * Math.abs(dy)) return;
        if (first && dx < 0) next();
        if (!first && dx > 0) previous();
      }}
    >
      <button type="button" className="guide-close" aria-label="안내 닫기" onClick={close}>
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m5 5 14 14m0-14L5 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      <div className="guide-body">
        {props.step === 1 ? (
          <>
            <Image src="/rami-chick.png" alt="" width={144} height={144} className="guide-mascot" />
            <div className="guide-copy">
              <h2 tabIndex={-1} id="guide-heading">‘<b>기록</b>’을 눌러 보세요</h2>
              <p id="guide-description">가입 없이 바로 시작해요.<br />기록은 {isDeviceApp ? "이 앱" : "이 브라우저"}에서만 볼 수 있어요.</p>
            </div>
            <button type="button" className="guide-target guide-record" onClick={next}>
              <GuideArrow first />
              <RecordIcon />기록
            </button>
            <ExampleButton onClick={props.onExample} />
          </>
        ) : (
          <>
            <button type="button" className="guide-target guide-photo" aria-label="사진첩에서 선택" onClick={(event) => {
              event.currentTarget.closest("dialog")?.close();
              close();
              props.onPhoto();
            }}>
              <span className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl border border-line px-4 font-semibold">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="4" /><circle cx="9" cy="10" r="2" /><path d="m6 19 6-6 3 3 3-3 3 3" />
                </svg>
                사진첩에서 선택
              </span>
              <span className="truncate text-muted">최대 3장</span>
              <GuideArrow first={false} />
            </button>
            <div className="guide-copy">
              <h2 tabIndex={-1} id="guide-heading">여기서 <b>약 사진</b>을 골라요</h2>
              <p id="guide-description">앞면, 뒷면, 설명서를 한 번에 최대 3장까지 골라요.</p>
            </div>
            <button type="button" className="guide-practice" onClick={() => {
              close();
              props.onPractice();
            }}>
              <ExamplePhoto width={48} />예시 사진으로 체험하기<Chevron />
            </button>
          </>
        )}
      </div>
      <footer className="guide-footer">
        <div className="guide-pages" role="group" aria-label={`총 2단계 중 ${props.step}단계`}>
          <button type="button" aria-label="1단계 기록" aria-current={first} disabled={first} onClick={previous} />
          <button type="button" aria-label="2단계 사진 선택" aria-current={!first} disabled={!first} onClick={next} />
        </div>
        <button type="button" className="font-semibold" onClick={first ? next : close}>
          {first ? "다음" : "시작하기"}<Chevron />
        </button>
      </footer>
    </dialog>
  );
}
