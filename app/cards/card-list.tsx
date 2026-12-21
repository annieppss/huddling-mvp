"use client";

import { CardPhoto, useCardPhoto } from "@/app/cards/card-photo";
import type { SavedCard } from "@/app/cards/card.store";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CardExport } from "@/app/cards/[id]/card-export";
import { getMedicineCard, listMedicineCards } from "@/app/cards/card.store";
import { CabinetGuide, isFirstCabinetVisit, useCabinetGuide } from "@/app/cards/cabinet-guide";
import { ExampleButton, ExampleScan } from "@/app/cards/example-record";
import { CabinetProfile } from "@/app/cards/cabinet-profile";
import { CabinetBrowser } from "./cabinet-browser";
import { calendarDate, ExpiryAlerts } from "./cabinet-dates";
import { productKind } from "./product-title";
import { CabinetFeedback } from "@/app/cards/cabinet-feedback";
import { feedbackOnArrival, type FeedbackView } from "@/app/cards/feedback.store";
import { isSupabaseConfigured } from "@/app/cards/supabase.config";
import { RecordIcon } from "@/app/cards/record-icon";
import { useSaveNotice } from "@/app/cards/save-notice";
import { STORAGE_NOTE } from "@/app/cards/storage-note";

type CardListState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; cards: SavedCard[] };

function useCabinetScroll(hasCards: boolean) {
  const [direction, setDirection] = useState<"top" | "up" | "down">("top");

  useEffect(() => {
    if (!hasCards) return;

    let anchor = 0;
    function update() {
      // Ignore small movements and rubber-banding at either end of the list.
      const limit = document.documentElement.scrollHeight - window.innerHeight;
      const y = Math.max(0, Math.min(window.scrollY, limit));
      if (y > 0 && Math.abs(y - anchor) < 8) return;
      setDirection(y === 0 ? "top" : y > anchor ? "down" : "up");
      anchor = y;
    }

    const frame = window.requestAnimationFrame(update);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
    };
  }, [hasCards]);

  return direction;
}

export function CardList() {
  const [list, setList] = useState<CardListState>({ status: "loading" });
  const { active: guiding, setActive } = useCabinetGuide();
  const [example, setExample] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackView>("idle");
  const [exporting, setExporting] = useState<{ id: string; photo: Blob } | null>(null);
  const notify = useSaveNotice();

  function updateCard(id: string, next?: SavedCard) {
    setList(current => current.status !== "ready" ? current : {
      ...current,
      cards: current.cards.flatMap(card => {
        if (card.id !== id) return [card];
        return next ? [next] : [];
      }),
    });
    if (!next) {
      setExporting(null);
      notify({ text: "이 기록은 더 이상 약장에 없어요." });
    }
  }

  const selected = list.status === "ready" && exporting && list.cards.find(item => item.id === exporting.id);
  const count = list.status === "ready" ? list.cards.length : 0;
  const direction = useCabinetScroll(count > 0);

  useEffect(() => {
    let active = true;

    async function loadCards() {
      try {
        const cards = await listMedicineCards();

        if (!active) return;
        if (isFirstCabinetVisit() && cards.length === 0) setActive(true);
        setFeedback(feedbackOnArrival(cards.length));
        setList({ status: "ready", cards });
      } catch {
        if (active) setList({ status: "error" });
      }
    }

    void loadCards();

    return () => {
      active = false;
      setExample(false);
    };
  }, [setActive]);

  if (list.status === "loading") {
    return (
      <div role="status" className="flex min-h-[calc(100svh-52px)] flex-col items-center justify-center gap-4">
        <Image src="/rami-chick.png" width={144} height={144} alt="" className="rounded-[32px]" />
        <Image src="/igemwoyak-wordmark.png" width={144} height={44} alt="이게모약?" unoptimized />
        <p className="text-sm text-muted motion-safe:animate-pulse">약장을 불러오는 중이에요.</p>
      </div>
    );
  }

  return (
    <>
      <header
        className={count
          ? `sticky top-0 z-20 -mx-5 -mt-5 mb-2 flex h-19 items-center border-b bg-background px-5 ${direction === "top" ? "border-transparent" : "border-line-subtle"}`
          : "flex items-center"}
      >
        <h1 className="mr-auto min-w-0">
          <Link href="/" prefetch={false} title="이게모약? 소개로 이동" className="flex min-h-11 items-center gap-2 rounded-sm">
            {count ? (
              <>
                <span className="text-2xl font-bold">내 약장</span>
                <span className="font-medium text-muted">({count}개)</span>
              </>
            ) : (
              <Image src="/igemwoyak-wordmark.png" width={116} height={36} alt="이게모약?" unoptimized />
            )}
          </Link>
        </h1>
        {list.status === "ready" && <ExpiryAlerts cards={list.cards} />}
        <CabinetProfile
          onReplay={() => setActive(true)}
          onExample={() => setExample(true)}
          onFeedback={isSupabaseConfigured && feedback !== "done" && list.status === "ready"
            ? () => setFeedback("open") : undefined}
        />
      </header>
      {list.status === "error" ? (
        <div className="space-y-4">
          <p role="alert" className="font-medium text-danger">약장을 불러오지 못했어요. 새로고침해 주세요.</p>
          <NewRecordLink />
        </div>
      ) : (
        <CabinetContents cards={list.cards} compact={direction === "down"}
          onCreate={(id, photo, latest) => {
            updateCard(id, latest);
            if (latest) setExporting({ id, photo });
          }} />
      )}
      {list.status === "ready" && !count && <ExampleButton onClick={() => setExample(true)} />}
      <p className="border-t border-line-subtle pt-4 text-sm break-keep text-muted">{STORAGE_NOTE}</p>
      {isSupabaseConfigured && list.status === "ready" && (
        <CabinetFeedback view={feedback} setView={setFeedback} />
      )}
      {selected && exporting && (
        <CardExport card={selected} photo={exporting.photo} onDismiss={() => setExporting(null)}
          onCardChange={next => updateCard(selected.id, next)} />
      )}
      {example ? (
        <ExampleScan
          onBack={() => { setExample(false); setActive(false); }}
          onStart={() => { setExample(false); setActive(false); }}
        />
      ) : guiding ? (
        <CabinetGuide step={1} onExample={() => setExample(true)} />
      ) : null}
    </>
  );
}

function NewRecordLink({ floating = false, compact = false }: { floating?: boolean; compact?: boolean }) {
  return (
    <Link
      href="/cards/new"
      prefetch={false}
      aria-label="새 기록"
      data-compact={compact}
      className={`btn-primary shrink-0 ${
        floating ? "record-fab font-bold hover:bg-brand-hover" : "gap-2 bg-foreground px-4 hover:bg-muted active:bg-muted"
      }`}
    >
      <RecordIcon />
      <span>기록</span>
    </Link>
  );
}

type OpenExport = (id: string, photo: Blob, latest?: SavedCard) => void;

function CabinetContents({ cards, compact, onCreate }: { cards: SavedCard[]; compact: boolean; onCreate: OpenExport }) {
  if (cards.length === 0) {
    return (
      <section className="empty-cabinet flex flex-col items-center pt-8 pb-5 text-center break-keep">
        <Image
          src="/rami-chick.png"
          alt="달걀 껍질을 쓴 병아리와 다람쥐 람이"
          width={144}
          height={144}
          className="rounded-[32px]"
        />
        <h2 className="mt-6 text-2xl font-bold">내 약장이 비어 있어요</h2>
        <p className="mt-2 mb-6 text-muted">사진 한 장만 있어도 저장할 수 있어요.</p>
        <NewRecordLink />
      </section>
    );
  }

  return (
    <>
      <NewRecordLink floating compact={compact} />
      <CabinetBrowser cards={cards} renderCard={(card, dense) => (
        <CardTile key={card.id} card={card} onCreate={onCreate} dense={dense} />
      )} />
    </>
  );
}

function CardTile({ card, onCreate, dense }: { card: SavedCard; onCreate: OpenExport; dense: boolean }) {
  const photo = useCardPhoto(card.photo);
  const [opening, setOpening] = useState(false);
  const notify = useSaveNotice();

  async function openCard() {
    if (!photo.blob || opening) return;
    setOpening(true);
    try {
      onCreate(card.id, photo.blob, await getMedicineCard(card.id));
    } catch {
      notify({ text: "기록을 불러오지 못했어요. 다시 눌러 주세요." });
    } finally {
      setOpening(false);
    }
  }

  return (
    <li className={dense
      ? "relative flex min-w-0 items-center gap-3 py-3 pr-12 focus-within:outline-2 focus-within:outline-sky"
      : "relative min-w-0 overflow-hidden rounded-2xl border border-line-subtle bg-surface hover:border-line focus-within:outline-2 focus-within:outline-sky"}>
      <div className={dense ? "relative size-17 shrink-0 overflow-hidden rounded-xl bg-surface" : "relative aspect-square w-full"}>
        {dense && !photo.url ? (photo.failed
          ? <button type="button" className="relative z-1 size-full text-sm text-brand-ink" onClick={photo.retry}>다시 시도</button>
          : <span className="sr-only">사진을 불러오는 중이에요.</span>) : <CardPhoto photo={photo} />}
        {card.backPhoto && !dense && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-foreground/75 px-2 py-1 text-xs font-semibold text-white">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
              <rect x="5" y="2" width="9" height="9" rx="2"/><path d="M2 5v7a2 2 0 0 0 2 2h7"/>
            </svg>{card.extraPhoto ? 3 : 2}장
          </span>
        )}
      </div>
      <Link
        href={`/cards/${encodeURIComponent(card.id)}`}
        prefetch={false}
        className={dense
          ? "flex min-w-0 scroll-mt-20 scroll-mb-24 flex-1 flex-col items-start gap-0.5 after:absolute after:inset-0 [&>*]:max-w-full"
          : "flex scroll-mt-20 scroll-mb-24 flex-col items-start gap-1 border-t border-line-subtle p-3 [overflow-wrap:anywhere] after:absolute after:inset-0"}
      >
        {card.name ? <strong className="line-clamp-2 text-balance break-keep [overflow-wrap:anywhere]">{card.name}</strong> : <span className="chip">이름 미확인</span>}
        {card.purpose ? <span className={dense ? "truncate text-sm text-muted" : "line-clamp-2 text-muted"}>{card.purpose}</span> : <span className="chip">용도 미확인</span>}
        <span className="text-xs font-medium break-keep text-muted">
          {productKind(card)} · <time dateTime={calendarDate(card.createdAt)}>{calendarDate(card.createdAt).replaceAll("-", ".")}</time>
        </span>
      </Link>
      <button type="button" aria-haspopup="dialog" title="공유 카드 만들기"
        aria-label={`${card.name || "이름 미확인"} 공유 카드 만들기`}
        disabled={!photo.blob || opening} aria-busy={opening} onClick={openCard}
        className={dense ? "absolute right-0 grid size-11 place-items-center rounded-full hover:bg-tint disabled:opacity-50"
          : "absolute top-1 right-1 grid size-11 place-items-center rounded-full disabled:opacity-50"}>
        <span className={dense ? "grid size-9 place-items-center" : "grid size-9 place-items-center rounded-full border border-line-subtle bg-background shadow-sm hover:bg-tint"}>
          {opening ? <span className="size-4 animate-spin rounded-full border-2 border-line border-t-foreground" /> : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-6M3 16l5-5 4 4 2-2 6 5" />
              <path d="m18 1 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" fill="#ff6f0f" stroke="#ff6f0f" strokeWidth="1" />
            </svg>
          )}
        </span>
      </button>
    </li>
  );
}
