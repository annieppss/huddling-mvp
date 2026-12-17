"use client";

import { CardPhoto, useCardPhoto } from "@/app/cards/card-photo";
import type { SavedCard } from "@/app/cards/card.store";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { listMedicineCards } from "@/app/cards/card.store";
import { CabinetGuide, isFirstCabinetVisit, useCabinetGuide } from "@/app/cards/cabinet-guide";
import { ExampleButton, ExampleRecord } from "@/app/cards/example-record";
import { CabinetProfile } from "@/app/cards/cabinet-profile";
import { CabinetFeedback } from "@/app/cards/cabinet-feedback";
import { feedbackOnArrival, type FeedbackView } from "@/app/cards/feedback.store";
import { isSupabaseConfigured } from "@/app/cards/supabase.config";
import { RecordIcon } from "@/app/cards/record-icon";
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
          ? `sticky top-0 z-10 -mx-5 -mt-5 mb-2 flex h-19 items-center border-b bg-background px-5 ${direction === "top" ? "border-transparent" : "border-line-subtle"}`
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
        <CabinetContents cards={list.cards} compact={direction === "down"} />
      )}
      {list.status === "ready" && !count && <ExampleButton onClick={() => setExample(true)} />}
      <p className="border-t border-line-subtle pt-4 text-sm break-keep text-muted">{STORAGE_NOTE}</p>
      {isSupabaseConfigured && list.status === "ready" && (
        <CabinetFeedback view={feedback} setView={setFeedback} />
      )}
      {example ? (
        <ExampleRecord
          onBack={() => { setExample(false); setActive(false); }}
          onStart={() => setExample(false)}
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

function CabinetContents({ cards, compact }: { cards: SavedCard[]; compact: boolean }) {
  if (cards.length === 0) {
    return (
      <section className="empty-cabinet flex flex-col items-center pt-8 pb-5 text-center break-keep">
        <Image
          src="/rami-chick.png"
          alt="달걀 껍질을 쓴 병아리와 람이"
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
      <ul aria-label="저장한 모약기록" className="grid grid-cols-2 gap-4">
        {cards.map((card) => (
          <CardTile key={card.id} card={card} />
        ))}
      </ul>
    </>
  );
}

function CardTile({ card }: { card: SavedCard }) {
  const photo = useCardPhoto(card.photo);
  return (
    <li className="relative min-w-0 overflow-hidden rounded-2xl border border-line-subtle bg-surface hover:border-line focus-within:outline-2 focus-within:outline-sky">
      <div className="relative aspect-square w-full">
        <CardPhoto photo={photo} />
      </div>
      <Link
        href={`/cards/${encodeURIComponent(card.id)}`}
        prefetch={false}
        className="flex scroll-mt-20 scroll-mb-24 flex-col items-start gap-1 border-t border-line-subtle p-3 [overflow-wrap:anywhere] after:absolute after:inset-0"
      >
        {card.name ? <strong className="line-clamp-2">{card.name}</strong> : <span className="chip">이름 미확인</span>}
        {card.purpose ? <span className="line-clamp-2 text-muted">{card.purpose}</span> : <span className="chip">용도 미확인</span>}
      </Link>
    </li>
  );
}
