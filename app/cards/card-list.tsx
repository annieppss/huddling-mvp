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
    return <p role="status">약장을 불러오는 중이에요.</p>;
  }

  if (list.status === "error") {
    return <p role="alert">약장을 불러오지 못했어요. 새로고침해 주세요.</p>;
  }

  if (list.cards.length === 0) {
    return <p>저장한 카드가 없어요.</p>;
  }

  return (
    <ul aria-label="저장한 카드" className="space-y-3">
      {list.cards.map((card) => (
        <li key={card.id}>
          <Link
            href={`/cards/${encodeURIComponent(card.id)}`}
            prefetch={false}
            className="flex items-center gap-4 rounded-md border border-foreground/20 p-3 hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <div className="relative size-20 shrink-0 overflow-hidden rounded-md bg-foreground/5">
              <Image
                src={card.photoUrl}
                alt="저장한 약 사진"
                fill
                sizes="80px"
                unoptimized
                className="object-contain"
              />
            </div>
            <p className="min-w-0 break-words font-medium">{card.name}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
