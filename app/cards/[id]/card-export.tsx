import { useState } from "react";
import { createCardPng } from "@/app/cards/card-png";
import {
  CLASSIFICATION_EVIDENCE_OPTIONS,
  getCardExportEvidence,
  getMedicineCard,
  isExportableCategory,
  setCardClassificationEvidence,
} from "@/app/cards/card.store";
import type { MedicineCard } from "@/app/cards/card.store";

const BLOCKED_MESSAGES = {
  처방약: "처방약 카드는 PNG로 내려받을 수 없어요.",
  모름: "분류가 모름인 카드는 PNG로 내려받을 수 없어요.",
};

function downloadPng(png: Blob) {
  const url = URL.createObjectURL(png);
  const link = document.createElement("a");
  link.href = url;
  link.download = "약-설명-카드.png";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function CardExport({
  card,
  onCardChange,
}: {
  card: MedicineCard;
  onCardChange: (card: MedicineCard | undefined) => void;
}) {
  const [pending, setPending] = useState<"evidence" | "png" | null>(null);
  const [error, setError] = useState("");
  const allowedCategory = isExportableCategory(card.category);
  const evidence = getCardExportEvidence(card);
  const blockedMessage =
    card.category === "처방약" || card.category === "모름"
      ? BLOCKED_MESSAGES[card.category]
      : evidence ? "" : "분류 근거를 고르면 PNG로 내려받을 수 있어요.";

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
    if (pending || !evidence) return;

    setPending("png");
    setError("");

    try {
      const latest = await getMedicineCard(card.id);
      onCardChange(latest);
      if (!latest) return;

      const savedEvidence = getCardExportEvidence(latest);
      if (latest.category !== card.category || savedEvidence !== evidence) {
        setError("분류나 근거가 바뀌었어요. 카드 내용을 확인해 주세요.");
        return;
      }

      const png = await createCardPng(latest);
      const current = await getMedicineCard(latest.id);
      if (!current || current.category !== latest.category || getCardExportEvidence(current) !== savedEvidence) {
        onCardChange(current);
        setError("분류나 근거가 바뀌었어요. 카드 내용을 확인해 주세요.");
        return;
      }

      downloadPng(png);
    } catch {
      setError("PNG를 만들지 못했어요. 다시 눌러 주세요.");
    } finally {
      setPending(null);
    }
  }

  return (
    <section aria-labelledby="card-export-heading" className="space-y-3 border-t border-foreground/20 pt-4">
      <h2 id="card-export-heading" className="text-lg font-semibold">카드 이미지</h2>
      {allowedCategory && (
        <label className="block">
          분류 근거
          <select
            value={evidence ?? ""}
            onChange={(event) => void saveEvidence(event.currentTarget.value)}
            disabled={pending !== null}
            className="mt-1 block w-full rounded-md border border-foreground/30 bg-background px-3 py-2 text-foreground"
          >
            <option value="">선택해 주세요</option>
            {CLASSIFICATION_EVIDENCE_OPTIONS.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
      )}
      {blockedMessage && <p id="card-export-status" className="text-sm">{blockedMessage}</p>}
      {error && <p role="alert" className="text-sm font-medium">{error}</p>}
      <button
        type="button"
        onClick={() => void exportCard()}
        disabled={!evidence || pending !== null}
        aria-describedby={blockedMessage ? "card-export-status" : undefined}
        className="rounded-md bg-foreground px-4 py-2 font-medium text-background disabled:opacity-40"
      >
        {pending === "png" ? "PNG 만드는 중…" : "PNG 내려받기"}
      </button>
    </section>
  );
}
