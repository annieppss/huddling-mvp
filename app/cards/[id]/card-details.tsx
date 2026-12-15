"use client";

import { CardPhoto, useCardPhoto } from "@/app/cards/card-photo";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useSaveNotice } from "@/app/cards/save-notice";
import { CardDelete } from "@/app/cards/[id]/card-delete";
import { CardExport } from "@/app/cards/[id]/card-export";
import { getCardDisplayFields, getCardNotice } from "@/app/cards/card-display";
import { CardFields, readCardFields } from "@/app/cards/card-fields";
import { getMedicineCard, updateMedicineCard } from "@/app/cards/card.store";
import type { SavedCard } from "@/app/cards/card.store";

type CardDetailState =
  | { status: "loading" | "missing" | "error" }
  | { status: "ready"; card: SavedCard };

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
  const notify = useSaveNotice();
  const [editing, setEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    let active = true;


    async function loadCard() {
      try {
        const card = await getMedicineCard(id);
        if (!active) return;

        if (!card) {
          setDetail({ status: "missing" });
          return;
        }

        setDetail({ status: "ready", card });
      } catch {
        if (active) setDetail({ status: "error" });
      }
    }

    void loadCard();
    return () => {
      active = false;
    };
  }, [id]);

  function showUpdatedCard(card: SavedCard | undefined) {
    setDetail((current) => {
      if (current.status !== "ready") return current;

      if (!card) return { status: "missing" };
      // Editing text/evidence never replaces the photo. IndexedDB returns a new
      // Blob on each read, so retain the already decoded photo for this card.
      return { status: "ready", card: { ...card, photo: current.card.photo } };
    });
  }

  async function saveCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (detail.status !== "ready" || isSaving) return;

    const fields = readCardFields(new FormData(event.currentTarget));
    setIsSaving(true);
    setSaveError("");

    try {
      const updated = await updateMedicineCard(id, fields);
      showUpdatedCard(updated);
      if (updated) notify({ text: "기록을 수정했어요." });
      setEditing(false);
    } catch {
      setSaveError("변경 내용을 저장하지 못했어요. 다시 눌러 주세요.");
    } finally {
      setIsSaving(false);
    }
  }

  const photo = useCardPhoto(detail.status === "ready" ? detail.card.photo : null);

  if (detail.status !== "ready") {
    return (
      <p role={detail.status === "error" ? "alert" : "status"} className={detail.status === "error" ? "font-medium text-danger" : "text-muted"}>
        {DETAIL_MESSAGES[detail.status]}
      </p>
    );
  }

  const { card } = detail;
  const displayFields = getCardDisplayFields(card);

  return (
    <div className="space-y-4">
      <div className="relative h-64 overflow-hidden rounded-2xl border border-line-subtle bg-surface">
        <CardPhoto photo={photo} />
      </div>

      {editing ? (
        <form onSubmit={saveCard}>
          <fieldset disabled={isSaving} className="min-w-0 space-y-4">
            <legend className="mb-4 text-xl font-bold">뭐약기록 수정</legend>
            <CardFields card={card} />
            {saveError && <p role="alert" className="font-medium text-danger">{saveError}</p>}
            <div className="grid grid-cols-2 gap-4">
              <button type="button" onClick={() => setEditing(false)} className="btn-secondary">
                취소
              </button>
              <button type="submit" className="btn-primary">
                {isSaving ? "저장 중…" : "변경 저장"}
              </button>
            </div>
          </fieldset>
        </form>
      ) : (
        <>
          <h2 className="[overflow-wrap:anywhere] text-xl font-bold">
            <FieldValue value={displayFields[0].value} />
          </h2>
          <dl className="space-y-4">
            {displayFields.slice(1, 3).map(({ label, value }) => (
              <div key={label}>
                <dt className="text-sm font-medium text-muted">{label}</dt>
                <dd className="whitespace-pre-wrap [overflow-wrap:anywhere] text-base">
                  <FieldValue value={value} />
                </dd>
              </div>
            ))}
          </dl>
          <dl className="panel space-y-3">
            {displayFields.slice(3).map(({ label, value }) => (
              <div key={label} className="flex min-w-0 items-center justify-between gap-4">
                <dt className="text-sm font-medium text-muted">{label}</dt>
                <dd className="break-words">
                  <FieldValue value={value} />
                </dd>
              </div>
            ))}
          </dl>
          <div className="space-y-4">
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
          <p className="rounded-2xl border border-line-subtle bg-tint p-4 break-keep font-medium">
            {getCardNotice(card.category)}
          </p>
          {photo.blob ? (
            <CardExport card={card} photo={photo.blob} onCardChange={showUpdatedCard} />
          ) : (
            <p className="text-muted">사진을 불러온 뒤에 이미지를 만들 수 있어요.</p>
          )}
        </>
      )}
    </div>
  );
}
