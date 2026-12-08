"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { CardDelete } from "@/app/cards/[id]/card-delete";
import { CardExport } from "@/app/cards/[id]/card-export";
import { getCardDisplayFields, getCardNotice } from "@/app/cards/card-display";
import { CardFields, readCardFields } from "@/app/cards/card-fields";
import { getMedicineCard, updateMedicineCard } from "@/app/cards/card.store";
import type { MedicineCard } from "@/app/cards/card.store";

type CardDetailState =
  | { status: "loading" | "missing" | "error" }
  | { status: "ready"; card: MedicineCard; photoUrl: string };

const DETAIL_MESSAGES = {
  loading: "카드를 불러오는 중이에요.",
  missing: "이 브라우저에 저장된 카드가 없어요. 내 약장으로 돌아가 주세요.",
  error: "카드를 불러오지 못했어요. 새로고침해 주세요.",
};

export function CardDetails({ id }: { id: string }) {
  const [detail, setDetail] = useState<CardDetailState>({ status: "loading" });
  const [editing, setEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    let active = true;
    let photoUrl: string | undefined;

    async function loadCard() {
      try {
        const card = await getMedicineCard(id);
        if (!active) return;

        if (!card) {
          setDetail({ status: "missing" });
          return;
        }

        photoUrl = URL.createObjectURL(card.photo);
        setDetail({ status: "ready", card, photoUrl });
      } catch {
        if (active) setDetail({ status: "error" });
      }
    }

    void loadCard();
    return () => {
      active = false;
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    };
  }, [id]);

  function showUpdatedCard(card: MedicineCard | undefined) {
    setDetail((current) => {
      if (current.status !== "ready") return current;

      return card ? { ...current, card } : { status: "missing" };
    });
  }

  async function saveCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (detail.status !== "ready" || isSaving) return;

    const fields = readCardFields(new FormData(event.currentTarget));
    setIsSaving(true);
    setSaveError("");

    try {
      showUpdatedCard(await updateMedicineCard(id, fields));
      setEditing(false);
    } catch {
      setSaveError("변경 내용을 저장하지 못했어요. 다시 눌러 주세요.");
    } finally {
      setIsSaving(false);
    }
  }

  if (detail.status !== "ready") {
    return (
      <p role={detail.status === "error" ? "alert" : "status"}>
        {DETAIL_MESSAGES[detail.status]}
      </p>
    );
  }

  const { card, photoUrl } = detail;

  return (
    <div className="space-y-5">
      <div className="relative h-56 overflow-hidden rounded-md border border-foreground/20 bg-foreground/5">
        <Image
          src={photoUrl}
          alt="저장한 약 사진"
          fill
          sizes="(max-width: 576px) 100vw, 528px"
          unoptimized
          className="object-contain"
        />
      </div>

      {editing ? (
        <form onSubmit={saveCard}>
          <fieldset disabled={isSaving} className="min-w-0 space-y-4">
            <legend className="mb-4 text-lg font-semibold">카드 수정</legend>
            <CardFields card={card} />
            {saveError && <p role="alert" className="text-sm font-medium">{saveError}</p>}
            <div className="flex flex-wrap gap-3">
              <button type="submit" className="rounded-md bg-foreground px-4 py-2 font-medium text-background disabled:opacity-40">
                {isSaving ? "저장 중…" : "변경 저장"}
              </button>
              <button type="button" onClick={() => setEditing(false)} className="rounded-md border border-foreground/30 px-4 py-2">
                취소
              </button>
            </div>
          </fieldset>
        </form>
      ) : (
        <>
          <dl className="space-y-3">
            {getCardDisplayFields(card).map(({ label, value }) => (
              <div key={label}>
                <dt className="font-medium">{label}</dt>
                <dd className="whitespace-pre-wrap break-words">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="rounded-md border border-foreground/20 bg-foreground/5 p-3 text-sm">
            {getCardNotice(card.category)}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setSaveError("");
                setEditing(true);
              }}
              className="rounded-md bg-foreground px-4 py-2 font-medium text-background"
            >
              수정하기
            </button>
            <CardDelete id={card.id} />
          </div>
          <CardExport card={card} onCardChange={showUpdatedCard} />
        </>
      )}
    </div>
  );
}
