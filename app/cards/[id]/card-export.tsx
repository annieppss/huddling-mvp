import { useEffect, useState, useSyncExternalStore } from "react";
import { CardDesigner } from "@/app/cards/[id]/card-designer";
import { DEFAULT_STYLE, SIDES } from "@/app/cards/share-card";
import type { CardSide } from "@/app/cards/share-card";
import { createCardPng } from "@/app/cards/card-png";
import {
  CLASSIFICATION_EVIDENCE_OPTIONS,
  getCardExportEvidence,
  getMedicineCard,
  isExportableCategory,
  setCardClassificationEvidence,
} from "@/app/cards/card.store";
import type { SavedCard } from "@/app/cards/card.store";

const BLOCKED_MESSAGES = {
  처방약: "처방약 모약기록은 PNG로 내려받을 수 없어요.",
  모름: "분류가 모름인 모약기록은 PNG로 내려받을 수 없어요. 수정하기에서 분류를 골라 주세요.",
};

function filename(side?: CardSide) {
  return side ? "모약기록-" + SIDES[side] + ".png" : "모약기록.png";
}

function downloadPng(png: Blob, side?: CardSide) {
  const url = URL.createObjectURL(png);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename(side);
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function subscribeToNothing() {
  return () => {};
}

// Phones and tablets can hand a file to the share sheet ("Save Image", gallery, Photos).
function canShareImageFile(): boolean {
  if (typeof navigator === "undefined" || typeof navigator.canShare !== "function") return false;
  if (!window.matchMedia("(pointer: coarse)").matches) return false;
  return navigator.canShare({ files: [new File([""], "모약기록.png", { type: "image/png" })] });
}

export function CardExport({
  card,
  photo,
  onCardChange,
}: {
  card: SavedCard;
  photo: Blob;
  onCardChange: (card: SavedCard | undefined) => void;
}) {
  const [pending, setPending] = useState<"evidence" | "png" | null>(null);
  const [error, setError] = useState("");
  const [style, setStyle] = useState(DEFAULT_STYLE);
  const [editing, setEditing] = useState(false);
  const [side, setSide] = useState<CardSide>("front");
  const [prepared, setPrepared] = useState<{
    key: string; style: typeof style; photo: Blob; editing: boolean; front?: Blob; back?: Blob;
  } | null>(null);
  const canShare = useSyncExternalStore(subscribeToNothing, canShareImageFile, () => false);
  const allowedCategory = isExportableCategory(card.category);
  const evidence = getCardExportEvidence(card);
  const blockedMessage =
    card.category === "처방약" || card.category === "모름"
      ? BLOCKED_MESSAGES[card.category]
      : evidence ? "" : "분류 근거를 고르면 PNG로 내려받을 수 있어요.";

  const exportKey = evidence ? cardKey(card) : "";
  const valid = Boolean(evidence);
  const result = valid && prepared?.key === exportKey && prepared.style === style && prepared.photo === photo && prepared.editing === editing
    ? prepared : null;
  const readyPng = result?.[editing ? side : "front"];
  const pair = canShare && editing && result?.front && result.back
    ? [new File([result.front], filename("front"), { type: "image/png" }),
       new File([result.back], filename("back"), { type: "image/png" })] : null;
  const sharePair = pair && navigator.canShare({ files: pair }) ? pair : null;
  const previewError = result && !readyPng ? "이미지를 만들지 못했어요. 다시 시도해 주세요." : "";

  // Use the same bytes for the live preview, file download and native share sheet.
  useEffect(() => {
    if (!(editing || canShare) || !exportKey || !valid) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const source = { ...card, photo };
      const request = { key: exportKey, style, photo, editing };
      try {
        const front = await createCardPng(source, style, editing ? "front" : "single");
        if (cancelled) return;
        const back = editing ? await createCardPng(source, style, "back") : undefined;
        if (!cancelled) setPrepared({ ...request, front, back });
      } catch {
        if (!cancelled) setPrepared(request);
      }
    }, 140);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [editing, canShare, exportKey, valid, style, card, photo]);

  function closeEditor() {
    if (pending) return;
    setEditing(false);
    setSide("front");
    setStyle(DEFAULT_STYLE);
    setPrepared(null);
    setError("");
  }

  async function saveToPhotos() {
    if (!readyPng || pending) return;

    setError("");
    const files = sharePair ?? [new File([readyPng], filename(editing ? side : undefined), { type: "image/png" })];

    try {
      await navigator.share({ files, title: "모약기록" });
    } catch (shareError) {
      if (shareError instanceof DOMException && shareError.name === "AbortError") return;
      setError("사진으로 저장하지 못했어요. 파일로 내려받기를 눌러 주세요.");
    }
  }

  async function saveEvidence(value: string) {
    if (pending) return;

    const choice = CLASSIFICATION_EVIDENCE_OPTIONS.find((option) => option === value);
    setPending("evidence");
    setError("");

    try {
      onCardChange(await setCardClassificationEvidence(card.id, card.category, choice));
    } catch {
      setError("분류 근거를 저장하지 못했어요. 다시 골라 주세요.");
    } finally {
      setPending(null);
    }
  }

  async function exportCard() {
    if (pending || !valid || (editing && !readyPng)) return;

    setPending("png");
    setError("");

    try {
      const latest = await getMedicineCard(card.id);
      if (!latest) return onCardChange(undefined);

      if (cardKey(latest) !== exportKey) {
        onCardChange(latest);
        setError("기록이나 근거가 바뀌었어요. 내용을 다시 확인해 주세요.");
        return;
      }

      const png = readyPng ?? await createCardPng({ ...latest, photo }, style);
      const current = await getMedicineCard(latest.id);
      if (!current || cardKey(current) !== exportKey) {
        onCardChange(current);
        setError("기록이나 근거가 바뀌었어요. 내용을 다시 확인해 주세요.");
        return;
      }
      downloadPng(png, editing ? side : undefined);
    } catch {
      setError("PNG를 만들지 못했어요. 다시 눌러 주세요.");
    } finally {
      setPending(null);
    }
  }

  function actions(busy = false) {
    const waiting = !!pending || busy || !valid || (editing && !readyPng);
    return (
      <div className="space-y-3">
        {(error || previewError) && <p role="alert" className="font-medium text-danger">{error || previewError}</p>}
        {previewError && <button type="button" className="btn-secondary w-full" onClick={() => setStyle({ ...style })}>다시 시도</button>}
        {canShare && (
          <>
            <button type="button" onClick={() => void saveToPhotos()} disabled={waiting || !readyPng}
              aria-describedby={blockedMessage ? "card-export-status" : undefined} className="btn-primary w-full">
              {valid && !result ? "이미지 준비 중…" : sharePair ? "두 장 함께 저장" : editing ? SIDES[side] + " 저장" : "사진으로 저장"}
            </button>
            {!editing && <p className="text-muted">공유 창에서 이미지 저장이나 갤러리·사진 앱을 고르면 사진첩에 남아요.</p>}
          </>
        )}
        <button type="button" onClick={() => void exportCard()} disabled={waiting}
          aria-describedby={blockedMessage ? "card-export-status" : undefined}
          className={canShare ? "btn-secondary w-full" : "btn-primary w-full"}>
          {pending === "png" ? "PNG 만드는 중…" : editing ? SIDES[side] + (canShare ? " PNG" : " PNG 내려받기") : canShare ? "파일로 내려받기" : "PNG 내려받기"}
        </button>
      </div>
    );
  }

  return (
    <section aria-labelledby="card-export-heading" className="panel space-y-4 break-keep">
      <h2 id="card-export-heading" className="text-xl font-bold">모약기록 이미지</h2>
      {allowedCategory && (
        <label className="block font-medium">
          분류 근거
          <select
            value={evidence ?? ""}
            onChange={(event) => void saveEvidence(event.currentTarget.value)}
            disabled={pending !== null}
            className="field font-medium"
          >
            <option value="">선택해 주세요</option>
            {CLASSIFICATION_EVIDENCE_OPTIONS.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
      )}
      {blockedMessage && <p id="card-export-status">{blockedMessage}</p>}
      {evidence && (
        <button type="button" onClick={() => { setError(""); setEditing(true); }} disabled={!!pending}
          className="btn-secondary w-full gap-2" aria-haspopup="dialog">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
            <path d="m10 4 2 7 7 2-7 2-2 7-2-7-7-2 7-2ZM19 1v7m-3-4h6"/>
          </svg>
          공유 카드 꾸미기
        </button>
      )}
      {editing && evidence ? (
        <CardDesigner style={style} side={side} onSide={setSide} onChange={(next) => { setError(""); setStyle(next); }}
          onClose={closeEditor} disabled={!!pending} png={readyPng} failed={!!previewError} actions={actions} />
      ) : actions()}
    </section>
  );
}

function cardKey(card: SavedCard) {
  return JSON.stringify([card.id, card.name, card.purpose, card.instructions, card.expiryDate,
    card.category, card.source, getCardExportEvidence(card)]);
}
