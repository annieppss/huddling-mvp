import { useEffect, useState, useSyncExternalStore } from "react";
import { CardDesigner } from "@/app/cards/[id]/card-designer";
import Link from "next/link";
import { DEFAULT_STYLE } from "@/app/cards/share-card";
import { createCardPng } from "@/app/cards/card-png";
import {
  CLASSIFICATION_EVIDENCE_OPTIONS,
  getCardExportEvidence,
  getMedicineCard,
  isExportableCategory,
  setCardClassificationEvidence,
} from "@/app/cards/card.store";
import type { MedicineCardFields, SavedCard } from "@/app/cards/card.store";
import { EXAMPLE_FIELDS } from "@/app/cards/example-card";

const BLOCKED_MESSAGES = {
  처방약: "처방약 모약기록은 PNG로 내려받을 수 없어요.",
  모름: "분류가 모름인 모약기록은 PNG로 내려받을 수 없어요. 수정하기에서 분류를 골라 주세요.",
};

function openGate(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  dialog.showModal();
  return () => dialog.close();
}

function downloadPng(png: Blob, filename: string) {
  const url = URL.createObjectURL(png);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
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

type StoredExport = {
  card: SavedCard;
  photo: Blob;
  onCardChange: (card: SavedCard | undefined) => void;
  onDismiss?: () => void;
};

export function CardExport(props: StoredExport) {
  return <ExportPanel {...props} />;
}

// Practice edits and evidence live only for the lifetime of this dialog.
export function ExampleExport({ trial, label, photo, onDismiss }: {
  trial?: MedicineCardFields;
  label?: Pick<MedicineCardFields, "name" | "purpose">;
  photo: Blob;
  onDismiss: () => void;
}) {
  const [card, setCard] = useState<SavedCard>(() => ({
    id: "example", createdAt: 0, photo,
    ...(trial ?? EXAMPLE_FIELDS),
    name: trial?.name ?? label?.name ?? EXAMPLE_FIELDS.name,
    purpose: trial?.purpose ?? label?.purpose ?? EXAMPLE_FIELDS.purpose,
    classificationEvidence: trial ? undefined : "제품 포장의 표시",
  }));
  return <ExportPanel example card={card} photo={photo} onDismiss={onDismiss}
    onCardChange={next => { if (next) setCard(next); }} />;
}

function ExportPanel({ card, photo, onCardChange, onDismiss, example = false }: StoredExport & { example?: boolean }) {
  const filename = example ? "예시-모약기록.png" : "모약기록.png";
  const [pending, setPending] = useState<"evidence" | "png" | null>(null);
  const [error, setError] = useState("");
  const [style, setStyle] = useState<typeof DEFAULT_STYLE>(example
    ? { ...DEFAULT_STYLE, frame: "foil", sticker: "together" }
    : DEFAULT_STYLE);
  const [editing, setEditing] = useState(Boolean(onDismiss));
  const [prepared, setPrepared] = useState<{
    key: string; style: typeof style; photo: Blob; output?: Awaited<ReturnType<typeof createCardPng>>;
  } | null>(null);
  const canShare = useSyncExternalStore(subscribeToNothing, canShareImageFile, () => false);
  const allowedCategory = isExportableCategory(card.category);
  const evidence = getCardExportEvidence(card);
  const blockedMessage =
    card.category === "처방약" || card.category === "모름"
      ? BLOCKED_MESSAGES[card.category]
      : evidence ? "" : "확인한 방법을 선택하면 공유 카드를 만들 수 있어요.";

  const exportKey = evidence ? cardKey(card) : "";
  const valid = Boolean(evidence);
  const result = valid && prepared?.key === exportKey && prepared.style === style && prepared.photo === photo
    ? prepared : null;
  const readyPng = result?.output?.png;
  const previewError = result && !readyPng ? "이미지를 만들지 못했어요. 다시 시도해 주세요." : "";

  // Retain the drawing while a newer PNG is being prepared. Only export the current one.
  useEffect(() => {
    if (!(editing || canShare) || !exportKey || !valid) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const source = { ...card, photo };
      const request = { key: exportKey, style, photo };
      try {
        const output = await createCardPng(source, style, example);
        if (!cancelled) setPrepared({ ...request, output });
      } catch {
        if (!cancelled) setPrepared(request);
      }
    }, 140);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [editing, canShare, exportKey, valid, style, card, photo, example]);

  function closeEditor() {
    if (pending) return;
    if (onDismiss) return onDismiss();
    setEditing(false);
    setStyle(DEFAULT_STYLE);
    setPrepared(null);
    setError("");
  }

  async function saveToPhotos() {
    if (!readyPng || pending) return;

    setError("");
    const files = [new File([readyPng], filename, { type: "image/png" })];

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
    if (example) {
      onCardChange({ ...card, classificationEvidence: choice });
      return;
    }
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
      if (example) {
        if (readyPng) downloadPng(readyPng, filename);
        return;
      }
      const latest = await getMedicineCard(card.id);
      if (!latest) return onCardChange(undefined);

      if (cardKey(latest) !== exportKey) {
        onCardChange(latest);
        setError("기록이나 근거가 바뀌었어요. 내용을 다시 확인해 주세요.");
        return;
      }

      const png = readyPng ?? (await createCardPng({ ...latest, photo }, style)).png;
      const current = await getMedicineCard(latest.id);
      if (!current || cardKey(current) !== exportKey) {
        onCardChange(current);
        setError("기록이나 근거가 바뀌었어요. 내용을 다시 확인해 주세요.");
        return;
      }
      downloadPng(png, filename);
    } catch {
      setError("PNG를 만들지 못했어요. 다시 눌러 주세요.");
    } finally {
      setPending(null);
    }
  }

  function actions() {
    const waiting = !!pending || !valid || (editing && !readyPng);
    return (
      <div className="space-y-3">
        {(error || previewError) && <p role="alert" className="font-medium text-danger">{error || previewError}</p>}
        {previewError && <button type="button" className="btn-secondary w-full" onClick={() => setStyle({ ...style })}>다시 시도</button>}
        {canShare && (
          <>
            <button type="button" onClick={() => void saveToPhotos()} disabled={waiting || !readyPng}
              aria-describedby={blockedMessage ? "card-export-status" : undefined} className="btn-primary w-full">
              {valid && !result ? "이미지 준비 중…" : "사진으로 저장"}
            </button>
            {!editing && <p className="text-muted">공유 창에서 이미지 저장이나 갤러리·사진 앱을 고르면 사진첩에 남아요.</p>}
          </>
        )}
        <button type="button" onClick={() => void exportCard()} disabled={waiting}
          aria-describedby={blockedMessage ? "card-export-status" : undefined}
          className={canShare ? "btn-secondary w-full" : "btn-primary w-full"}>
          {pending === "png" ? "PNG 만드는 중…" : canShare ? "파일로 내려받기" : "PNG 내려받기"}
        </button>
      </div>
    );
  }

  const classification = (
    <>
      {allowedCategory && (
        <label className="block font-medium">
          이 분류를 어떻게 확인했나요?
          <select
            aria-describedby={blockedMessage ? "card-export-status" : undefined}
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
    </>
  );

  if (editing && evidence) {
    return <CardDesigner style={style} onChange={(next) => { setError(""); setStyle(next); }}
      onClose={closeEditor} disabled={!!pending} art={prepared?.output?.art}
      ready={!!readyPng} failed={!!previewError} actions={actions()} />;
  }

  if (onDismiss) {
    return (
      <dialog ref={openGate} aria-labelledby="export-gate-title" onCancel={event => {
        event.preventDefault();
        closeEditor();
      }} className="m-auto w-[calc(100%-40px)] max-w-md space-y-4 rounded-2xl bg-background p-5 break-keep text-foreground backdrop:bg-foreground/50">
        <h2 id="export-gate-title" className="text-xl font-bold">공유 카드 만들기</h2>
        <div className="space-y-2">
          <p className="text-pretty text-muted [overflow-wrap:anywhere]">{card.name || "이름 미확인"}</p>
          <span className="chip">{card.category}</span>
        </div>
        {classification}
        {error && <p role="alert" className="text-danger">{error}</p>}
        <div className="flex gap-3">
          <button type="button" disabled={!!pending} className="btn-secondary grow" onClick={closeEditor}>
            {pending ? "저장 중…" : "닫기"}
          </button>
          {!example && !allowedCategory && <Link href={`/cards/${encodeURIComponent(card.id)}`} prefetch={false}
            onClick={closeEditor} className="btn-primary grow">기록 보기</Link>}
        </div>
      </dialog>
    );
  }

  return (
    <section aria-labelledby="card-export-heading" className="panel space-y-4 break-keep">
      <h2 id="card-export-heading" className="text-xl font-bold">모약기록 이미지</h2>
      {classification}
      {evidence && (
        <button type="button" onClick={() => { setError(""); setEditing(true); }} disabled={!!pending}
          className="btn-secondary w-full gap-2" aria-haspopup="dialog">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
            <path d="m10 4 2 7 7 2-7 2-2 7-2-7-7-2 7-2ZM19 1v7m-3-4h6"/>
          </svg>
          공유 카드 꾸미기
        </button>
      )}
      {actions()}
    </section>
  );
}

function cardKey(card: SavedCard) {
  return JSON.stringify([card.id, card.name, card.purpose, card.instructions, card.expiryDate,
    card.category, card.source, getCardExportEvidence(card)]);
}
