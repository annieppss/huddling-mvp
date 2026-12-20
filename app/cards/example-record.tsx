"use client";

import Image from "next/image";
import Link from "next/link";
import { CardSummary } from "@/app/cards/card-summary";
import { useState } from "react";
import { ExampleExport } from "@/app/cards/[id]/card-export";
import { PHOTO_LABELS, type MedicineCardFields } from "@/app/cards/card.types";
import { EXAMPLE_PHOTOS } from "@/app/cards/example-card";
import { ScanDemo } from "@/app/demo/scan-demo";

export function ExamplePhoto({ width }: { width: number }) {
  return <Image src={EXAMPLE_PHOTOS[0]} alt="" width={width} height={Math.round(width * 3 / 5)} className="rounded-xl" unoptimized />;
}

export function ExampleButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="example-button" aria-haspopup="dialog" onClick={onClick}>
      <span className="example-thumb"><ExamplePhoto width={80} /></span>
      <span className="flex-1">
        <strong className="block">예시 모약기록 보기</strong>
        <span className="mt-1 block text-sm">스캔부터 카드 꾸미기까지</span>
      </span>
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="m8 5 5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

function openExample(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  dialog.showModal();
  return () => dialog.close();
}

export function ExampleScan({ onBack, onStart }: { onBack: () => void; onStart: () => void }) {
  return (
    <dialog
      ref={openExample}
      className="example-detail m-auto h-dvh max-h-none w-full max-w-[948px] bg-background px-5 break-keep text-foreground backdrop:bg-background"
      aria-label="예시 모약기록"
      onCancel={event => { if (event.target === event.currentTarget) onBack(); }}
    >
      <header className="sticky top-0 z-10 flex min-h-16 items-center justify-between bg-background md:min-h-20">
        <button type="button" className="inline-flex min-h-11 items-center gap-2 font-semibold" onClick={onBack}>
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none">
            <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          뒤로 가기
        </button>
        <span className="chip bg-tint text-brand-ink">예시 모약기록</span>
      </header>
      <ScanDemo>
        <Link href="/cards/new" prefetch={false} onClick={onStart}
          className="btn-secondary order-first grow px-2">
          내 기록 시작하기
        </Link>
      </ScanDemo>
    </dialog>
  );
}

export function ExampleRecord({ trial, onBack, onStart }: {
  trial: MedicineCardFields;
  onBack: () => void;
  onStart?: () => void;
}) {
  const [side, setSide] = useState(0);
  const [photo, setPhoto] = useState<Blob | "loading" | "failed">();

  async function openDesigner() {
    if (photo === "loading") return;
    setPhoto("loading");
    try {
      // Like a saved card, the PNG always uses the front, even when viewing the label.
      const response = await fetch(EXAMPLE_PHOTOS[0]);
      if (!response.ok) throw new Error("Example photo unavailable");
      setPhoto(await response.blob());
    } catch {
      setPhoto("failed");
    }
  }

  return (
    <>
      <dialog
        ref={openExample}
        className="example-detail m-auto h-dvh max-h-none w-full max-w-xl bg-background text-foreground backdrop:bg-background"
        aria-labelledby="example-title"
        onCancel={onBack}
      >
        <div className="flex min-h-full flex-col gap-3 px-5 pt-4 break-keep">
          <button type="button" className="inline-flex min-h-11 items-center gap-2 self-start font-semibold" onClick={onBack}>
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none">
              <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            뒤로 가기
          </button>
          <header>
            <div className="flex items-center gap-3">
              <h1 id="example-title" className="text-2xl font-bold">내 기록 미리보기</h1>
              <span className="chip">체험용</span>
            </div>
            <p className="mt-2 text-sm text-muted">카드를 꾸며도 내 약장에 저장되지 않아요.</p>
          </header>
          <div className="space-y-2">
            <div className="relative aspect-[5/3] w-full max-h-56 overflow-hidden rounded-2xl border border-line-subtle bg-surface">
              <Image src={EXAMPLE_PHOTOS[side]} alt={`사나 아이크림 ${PHOTO_LABELS[side]}`} unoptimized fill className="object-contain" />
            </div>
            <div role="group" aria-label="예시 사진" className="grid grid-cols-2 gap-1 rounded-2xl bg-surface p-1">
              {EXAMPLE_PHOTOS.map((src, index) => (
                <button key={src} type="button" aria-pressed={side === index}
                  className="min-h-11 rounded-xl font-semibold text-muted aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm"
                  onClick={() => setSide(index)}>
                  {PHOTO_LABELS[index]}
                </button>
              ))}
            </div>
          </div>
          <CardSummary card={trial} />
          <footer className="sticky bottom-0 mt-auto border-t border-line-subtle bg-background pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {photo === "failed" && <p role="alert" className="mb-2 text-sm text-danger">사진을 불러오지 못했어요. 꾸미기를 다시 눌러 주세요.</p>}
            <div className="flex gap-2 text-sm min-[370px]:text-base">
              <Link href="/cards" replace prefetch={false} onClick={onStart}
                className="btn-secondary grow px-2">
                체험 끝내기
              </Link>
              <button type="button" className="btn-primary grow gap-1.5 px-2" aria-haspopup="dialog"
                aria-disabled={photo === "loading"} onClick={openDesigner}>
                <svg width="20" height="20" className="max-[359px]:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
                  <path d="m10 4 2 7 7 2-7 2-2 7-2-7-7-2 7-2ZM19 1v7m-3-4h6" />
                </svg>
                {photo === "loading" ? "사진 준비 중…" : "공유 카드 꾸미기"}
              </button>
            </div>
          </footer>
        </div>
      </dialog>
      {photo instanceof Blob && <ExampleExport photo={photo} trial={trial} onDismiss={() => setPhoto(undefined)} />}
    </>
  );
}
