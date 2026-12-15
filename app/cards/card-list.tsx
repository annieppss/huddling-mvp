"use client";

import { CardPhoto, useCardPhoto } from "@/app/cards/card-photo";
import type { SavedCard } from "@/app/cards/card.store";
import Image from "next/image";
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
      <section className="flex flex-col items-center px-4 py-8 text-center break-keep">
        <Image
          src="/rami-chick.png"
          alt="달걀 껍질을 쓴 병아리와 람이"
          width={144}
          height={144}
          className="rounded-[32px]"
        />
        <h2 className="mt-6 text-2xl font-bold">이 약, 어디에 쓰더라?</h2>
        <p className="mt-2 text-muted">선물 받은 약의 이름과 쓰는 법을<br />사진과 함께 내 약장에 남겨 보세요.</p>
        <p className="mt-4 font-semibold">사진 한 장만 있어도 저장할 수 있어요.</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="cabinet-title">
      <h2 id="cabinet-title" className="mb-4 font-bold">
        내 약장 <span className="ml-1 font-normal text-muted">{list.cards.length}개</span>
      </h2>
      <ul aria-label="저장한 뭐약기록" className="grid grid-cols-2 gap-4">
        {list.cards.map((card) => (
          <CardTile key={card.id} card={card} />
        ))}
      </ul>
    </section>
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
        className="flex flex-col items-start gap-1 border-t border-line-subtle p-3 [overflow-wrap:anywhere] after:absolute after:inset-0"
      >
        {card.name ? <strong className="line-clamp-2">{card.name}</strong> : <span className="chip">이름 미확인</span>}
        {card.purpose ? <span className="line-clamp-2 text-muted">{card.purpose}</span> : <span className="chip">용도 미확인</span>}
      </Link>
    </li>
  );
}
