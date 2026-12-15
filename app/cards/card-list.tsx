"use client";

import { CardPhoto, useCardPhoto } from "@/app/cards/card-photo";
import type { SavedCard } from "@/app/cards/card.store";
import Link from "next/link";
import { useEffect, useState } from "react";
import { listMedicineCards } from "@/app/cards/card.store";

type CardListState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; cards: SavedCard[] };

export function CardList() {
  const [list, setList] = useState<CardListState>({ status: "loading" });

  useEffect(() => {
    let active = true;

    async function loadCards() {
      try {
        const cards = await listMedicineCards();

        if (active) setList({ status: "ready", cards });
      } catch {
        if (active) setList({ status: "error" });
      }
    }

    void loadCards();

    return () => {
      active = false;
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
        <CardTile key={card.id} card={card} />
      ))}
    </ul>
  );
}

function CardTile({ card }: { card: SavedCard }) {
  const photo = useCardPhoto(card.photo);
  return (
    <li className="relative overflow-hidden rounded-xl border border-line-subtle bg-surface">
      <div className="relative aspect-square w-full bg-tint/40">
        <CardPhoto photo={photo} />
      </div>
      <Link
        href={`/cards/${encodeURIComponent(card.id)}`}
        prefetch={false}
        className="block break-words p-3 text-lg font-semibold after:absolute after:inset-0"
      >
        {card.name || "미확인"}
      </Link>
    </li>
  );
}
