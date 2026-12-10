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
  loading: "뭐약기록을 불러오는 중이에요.",
  missing: "이 브라우저에서 열 수 있는 뭐약기록이 없어요. 내 약장으로 돌아가 주세요.",
  error: "뭐약기록을 불러오지 못했어요. 새로고침해 주세요.",
};

function FieldValue({ value }: { value: string }) {
  return value === "미확인" || value === "모름" ? (
    <span className="chip">{value}</span>
  ) : (
    value
  );
}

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
      <p role={detail.status === "error" ? "alert" : "status"} className={detail.status === "error" ? "font-medium text-danger" : "text-muted"}>
        {DETAIL_MESSAGES[detail.status]}
      </p>
    );
  }

  const { card, photoUrl } = detail;
  const displayFields = getCardDisplayFields(card);

  return (
    <div className="space-y-5">
      <div className="relative h-64 overflow-hidden rounded-xl border border-line-subtle bg-tint/40">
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
            <legend className="mb-4 text-xl font-bold">뭐약기록 수정</legend>
            <CardFields card={card} />
            {saveError && <p role="alert" className="font-medium text-danger">{saveError}</p>}
            <div className="flex flex-wrap gap-3">
              <button type="submit" className="btn-primary">
                {isSaving ? "저장 중…" : "변경 저장"}
              </button>
              <button type="button" onClick={() => setEditing(false)} className="btn-secondary">
                취소
              </button>
            </div>
          </fieldset>
        </form>
      ) : (
        <>
          <h2 className="break-words text-xl font-bold">
            <FieldValue value={displayFields[0].value} />
          </h2>
          <dl className="space-y-4">
            {displayFields.slice(1, 3).map(({ label, value }) => (
              <div key={label}>
                <dt className="text-sm font-medium text-muted">{label}</dt>
                <dd className="whitespace-pre-wrap break-words text-lg">
                  <FieldValue value={value} />
                </dd>
              </div>
            ))}
          </dl>
          <dl className="grid grid-cols-3 gap-3 rounded-xl border border-line-subtle bg-surface p-3">
            {displayFields.slice(3).map(({ label, value }) => (
              <div key={label} className="min-w-0">
                <dt className="text-sm font-medium text-muted">{label}</dt>
                <dd className="break-words">
                  <FieldValue value={value} />
                </dd>
              </div>
            ))}
          </dl>
          <div className="space-y-6">
            <button
              type="button"
              onClick={() => {
                setSaveError("");
                setEditing(true);
              }}
              className="btn-secondary w-full"
            >
              수정하기
            </button>
            <CardDelete id={card.id} />
          </div>
          <p className="rounded-xl border border-brand/30 bg-tint p-4 font-medium">
            {getCardNotice(card.category)}
          </p>
          <CardExport card={card} onCardChange={showUpdatedCard} />
        </>
      )}
    </div>
  );
}
