"use client";

import { CardPhoto, useCardPhoto } from "@/app/cards/card-photo";
import { PHOTO_LABELS, cardPhotos } from "@/app/cards/card.types";
import type { PhotoSource } from "@/app/cards/card.types";
import { useLabelScan } from "@/app/cards/use-label-scan";
import { PhotoPicker } from "@/app/cards/photo-picker";
import { PhotoPrivacyNotice } from "@/app/cards/photo-privacy-notice";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useSaveNotice } from "@/app/cards/save-notice";
import { CardDelete } from "@/app/cards/[id]/card-delete";
import { CardExport } from "@/app/cards/[id]/card-export";
import { CardSummary } from "@/app/cards/card-summary";
import { getCardNotice } from "@/app/cards/card-display";
import { CardFields, readCardFields } from "@/app/cards/card-fields";
import { getMedicineCard, updateMedicineCard } from "@/app/cards/card.store";
import type { SavedCard } from "@/app/cards/card.store";

type CardDetailState =
  | { status: "loading" | "missing" | "error" }
  | { status: "ready"; card: SavedCard };

const DETAIL_MESSAGES = {
  loading: "모약기록을 불러오는 중이에요.",
  missing: "이 브라우저에서 열 수 있는 모약기록이 없어요. 내 약장으로 돌아가 주세요.",
  error: "모약기록을 불러오지 못했어요. 새로고침해 주세요.",
};

export function CardDetails({ id }: { id: string }) {
  const [detail, setDetail] = useState<CardDetailState>({ status: "loading" });
  const notify = useSaveNotice();
  const [editing, setEditing] = useState(false);
  const [side, setSide] = useState(0);
  const [photos, setPhotos] = useState<PhotoSource[]>([]);
  const [changed, setChanged] = useState(false);
  const scan = useLabelScan(photos, editing && changed);
  const [checking, setChecking] = useState(false);
  const zoom = useRef<HTMLDialogElement>(null);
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

  function showUpdatedCard(card: SavedCard | undefined, changedPhotos = false) {
    setDetail((current) => {
      if (current.status !== "ready") return current;

      if (!card) return { status: "missing" };
      // IndexedDB returns a new Blob even when only the text changed.
      const photo = changedPhotos || typeof card.photo === "string" ? card.photo : current.card.photo;
      return { status: "ready", card: { ...card, photo } };
    });
  }

  async function saveCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (detail.status !== "ready" || !photos.length || checking || scan.busy || isSaving) return;

    const fields = readCardFields(new FormData(event.currentTarget));
    setIsSaving(true);
    setSaveError("");

    try {
      const edit = changed ? { original: detail.card.photo, photos } : undefined;
      const updated = await updateMedicineCard(id, fields, edit);
      showUpdatedCard(updated, changed);
      if (updated) notify({ text: "기록을 수정했어요." });
      if (changed) setSide(photos.length - 1);
      setPhotos([]);
      setEditing(false);
    } catch {
      setSaveError("변경 내용을 저장하지 못했어요. 다시 눌러 주세요.");
    } finally {
      setIsSaving(false);
    }
  }

  const photo = useCardPhoto(detail.status === "ready" ? detail.card.photo : null);

  const sources = detail.status === "ready" ? cardPhotos(detail.card) : [];
  const activeSide = sources[side] ? side : 0;
  const other = useCardPhoto(activeSide && !editing ? sources[activeSide] : null);

  if (detail.status !== "ready") {
    return (
      <p role={detail.status === "error" ? "alert" : "status"} className={detail.status === "error" ? "font-medium text-danger" : "text-muted"}>
        {DETAIL_MESSAGES[detail.status]}
      </p>
    );
  }

  const { card } = detail;
  const current = activeSide ? other : photo;
  const alt = "약 " + PHOTO_LABELS[activeSide];

  return (
    <div className="space-y-4">
      {editing ? (
        <form onSubmit={saveCard}>
          <fieldset disabled={isSaving} className="min-w-0 space-y-4">
            <legend className="mb-4 text-xl font-bold">모약기록 수정</legend>
            <PhotoPicker photos={photos} onChange={next => { setPhotos(next); setChanged(true); }}
              checking={checking} onChecking={setChecking} />
            <PhotoPrivacyNotice />
            {!photos.length && <p role="status" className="text-sm text-muted">사진을 한 장 이상 골라야 변경 내용을 저장할 수 있어요.</p>}
            <CardFields card={card} scan={scan} />
            {saveError && <p role="alert" className="font-medium text-danger">{saveError}</p>}
            <div className="grid grid-cols-2 gap-4">
              <button type="button" onClick={() => { setPhotos([]); setChecking(false); setEditing(false); }} className="btn-secondary">
                취소
              </button>
              <button type="submit" disabled={!photos.length || checking || scan.busy} className="btn-primary">
                {isSaving ? "저장 중…" : scan.busy ? "스캔 중…" : "변경 저장"}
              </button>
            </div>
          </fieldset>
        </form>
      ) : (
        <>
          <div className="space-y-2">
            <div className="relative h-64 overflow-hidden rounded-2xl border border-line-subtle bg-surface">
              <CardPhoto photo={current} alt={alt} />
              {current.url && (
                <button type="button" aria-label={alt + " 크게 보기"} aria-haspopup="dialog"
                  className="absolute inset-0 flex items-end justify-end p-2" onClick={() => zoom.current?.showModal()}>
                  <span className="grid size-10 place-items-center rounded-full border border-line-subtle bg-background shadow-sm">
                    <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                      <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6M10 7v6" />
                    </svg>
                  </span>
                </button>
              )}
            </div>
            {card.backPhoto && (
              <div role="group" aria-label="약 사진" className="grid grid-flow-col auto-cols-fr gap-1 rounded-2xl bg-surface p-1">
                {PHOTO_LABELS.slice(0, sources.length).map((side, index) => (
                  <button key={side} type="button" aria-pressed={activeSide === index}
                    className="min-h-11 rounded-xl font-semibold text-muted aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm"
                    onClick={() => setSide(index)}>{side}</button>
                ))}
              </div>
            )}
            <dialog ref={zoom} className="m-auto w-[94vw] max-w-4xl rounded-2xl bg-background p-2 backdrop:bg-foreground/80" aria-label={alt}>
              <div className="flex items-center justify-between pl-3 font-semibold">
                {alt}
                <button type="button" className="min-h-11 rounded-lg px-3" onClick={() => zoom.current?.close()}>닫기</button>
              </div>
              <div className="relative h-[72dvh]"><CardPhoto photo={current} alt={alt + " 확대"} /></div>
            </dialog>
          </div>
          <CardSummary card={card} />
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => {
                setSaveError("");
                setPhotos(sources);
                setChanged(false);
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
