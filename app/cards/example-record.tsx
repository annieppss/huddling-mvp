"use client";

import Image from "next/image";
import Link from "next/link";
import { CardSummary } from "@/app/cards/card-summary";
import type { MedicineCardFields } from "@/app/cards/card.types";
import { RecordIcon } from "@/app/cards/record-icon";
import cream from "@/app/drafts/lab/cream.svg";

const example: MedicineCardFields = {
  name: "여행용 핸드크림",
  purpose: "건조한 손 보습용",
  instructions: "손을 씻고 물기를 닦은 뒤 손등에 바르기",
  expiryDate: "",
  category: "의약품 아님",
  source: "기억이나 메모",
};

export function ExamplePhoto({ width }: { width: number }) {
  return <Image src={cream} alt="" width={width} height={Math.round(width * 180 / 316)} unoptimized />;
}

export function ExampleButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="example-button" aria-haspopup="dialog" onClick={onClick}>
      <span className="example-thumb"><ExamplePhoto width={80} /></span>
      <span className="flex-1">
        <strong className="block">예시 모약기록 보기</strong>
        <span className="mt-1 block text-sm">내 약장에 저장되지 않아요.</span>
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

export function ExampleRecord({ trial, onBack, onStart }: {
  trial?: MedicineCardFields;
  onBack: () => void;
  onStart?: () => void;
}) {
  return (
    <dialog
      ref={openExample}
      className="example-detail m-auto h-dvh max-h-none w-full max-w-xl bg-background text-foreground backdrop:bg-background"
      aria-labelledby="example-title"
      onCancel={onBack}
    >
      <div className="flex min-h-full flex-col gap-4 px-5 pt-5 pb-8 break-keep">
        <button type="button" className="inline-flex min-h-11 items-center gap-2 self-start font-semibold" onClick={onBack}>
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none">
            <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          뒤로 가기
        </button>
        <header>
          <div className="flex items-center gap-3">
            <h1 id="example-title" className="text-2xl font-bold">{trial ? "내 기록 미리보기" : "예시 모약기록"}</h1>
            <span className="chip">{trial ? "체험용" : "읽기 전용"}</span>
          </div>
          <p className="mt-2 text-sm text-muted">이 기록은 내 약장에 저장되지 않아요.</p>
        </header>
        <div className="relative h-48 shrink-0 overflow-hidden rounded-2xl border border-line-subtle bg-surface">
          <Image src={cream} alt="주황색 뚜껑이 달린 핸드크림 예시" unoptimized fill className="object-contain" />
        </div>
        <CardSummary card={trial ?? example} />
        <div className="sticky bottom-0 mt-auto bg-background py-2">
          {trial ? (
            <Link href="/cards" replace prefetch={false} onClick={onStart} className="btn-primary w-full bg-foreground">체험 끝내기</Link>
          ) : (
            <Link href="/cards/new" prefetch={false} onClick={onStart} className="btn-primary w-full gap-2"><RecordIcon />내 기록 시작하기</Link>
          )}
        </div>
      </div>
    </dialog>
  );
}
