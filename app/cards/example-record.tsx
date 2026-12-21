"use client";

import Image from "next/image";
import Link from "next/link";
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
        <span className="mt-1 block text-sm">약 사진과 메모를 저장하고 다시 찾아보세요.</span>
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

export function ExampleScan({ onBack, onStart, onFinish }: {
  onBack: () => void;
  onStart: () => void;
  onFinish?: () => void;
}) {
  return (
    <dialog
      ref={openExample}
      className="example-detail m-auto h-dvh max-h-none w-full max-w-[948px] bg-background px-5 break-keep text-foreground backdrop:bg-background"
      aria-label="예시 모약기록"
      onCancel={event => { if (event.target === event.currentTarget) onBack(); }}
    >
      <header className="sticky top-0 z-10 flex min-h-16 items-center justify-between bg-background md:min-h-20">
        <span className="chip bg-tint text-brand-ink">예시 모약기록</span>
        <button type="button" aria-label="체험 닫기" className="-mr-2 grid size-11 place-items-center rounded-full hover:bg-surface" onClick={onBack}>
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M5 5l14 14M5 19 19 5" />
          </svg>
        </button>
      </header>
      <ScanDemo>
        {onFinish ? (
          <div className="flex items-center justify-center gap-6">
            <Link href="/cards" replace prefetch={false} onClick={onFinish}
              className="inline-flex min-h-11 items-center text-muted">체험 끝내기</Link>
            <button type="button" className="min-h-11" onClick={onStart}>내 기록 시작하기</button>
          </div>
        ) : (
          <Link href="/cards/new" prefetch={false} onClick={onStart}
            className="flex min-h-11 items-center justify-center">내 기록 시작하기</Link>
        )}
      </ScanDemo>
    </dialog>
  );
}
