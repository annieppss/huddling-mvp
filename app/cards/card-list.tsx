"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { listMedicineCards } from "@/app/cards/card.store";

interface CardInList {
  id: string;
  name: string;
  photoUrl: string;
}

type CardListState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; cards: CardInList[] };

export function CardList() {
  const [list, setList] = useState<CardListState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    const photoUrls: string[] = [];

    async function loadCards() {
      try {
        const cards = await listMedicineCards();

        if (!active) return;

        const previews = cards.map((card) => {
          const photoUrl = URL.createObjectURL(card.photo);
          photoUrls.push(photoUrl);
          return { id: card.id, name: card.name || "미확인", photoUrl };
        });

        setList({ status: "ready", cards: previews });
      } catch {
        if (active) setList({ status: "error" });
      }
    }

    void loadCards();

    return () => {
      active = false;
      photoUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  if (list.status === "loading") {
    return <p role="status" className="text-muted">약장을 불러오는 중이에요.</p>;
  }

  if (list.status === "error") {
    return <p role="alert" className="font-medium text-danger">약장을 불러오지 못했어요. 새로고침해 주세요.</p>;
  }

  if (list.cards.length === 0) {
    return (
      <div className="rounded-xl bg-tint p-6 text-center">
        <p className="font-semibold">저장한 뭐약기록이 없어요.</p>
        <p className="mt-1 text-muted">해외 선물로 받은 약 사진 한 장으로 첫 뭐약기록을 만들어 보세요. 국내 제품도 괜찮아요.</p>
      </div>
    );
  }

  return (
    <ul aria-label="저장한 뭐약기록" className="grid grid-cols-2 gap-3">
      {list.cards.map((card) => (
        <li key={card.id}>
          <Link
            href={`/cards/${encodeURIComponent(card.id)}`}
            prefetch={false}
            className="block overflow-hidden rounded-xl border border-line-subtle bg-surface transition-colors hover:border-brand-ink"
          >
            <div className="relative aspect-square w-full overflow-hidden bg-tint/40">
              <Image
                src={card.photoUrl}
                alt="저장한 약 사진"
                fill
                sizes="(max-width: 576px) 50vw, 264px"
                unoptimized
                className="object-contain"
              />
            </div>
            <p className="min-w-0 break-words p-3 text-lg font-semibold">
              {card.name}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
