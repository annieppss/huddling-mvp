"use client";

import { PhotoPicker } from "@/app/cards/photo-picker";
import { useRouter } from "next/navigation";
import { startTransition, useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { CabinetGuide, useCabinetGuide } from "@/app/cards/cabinet-guide";
import { ExamplePhoto, ExampleRecord } from "@/app/cards/example-record";
import type { MedicineCardFields } from "@/app/cards/card.types";
import { CardFields, readCardFields } from "@/app/cards/card-fields";
import { useSaveNotice } from "@/app/cards/save-notice";
import { addMedicineCard } from "@/app/cards/card.store";
import { requestFeedback } from "@/app/cards/feedback.store";

export function CardForm() {
  const router = useRouter();
  const { active: guiding } = useCabinetGuide();
  const input = useRef<HTMLInputElement>(null);
  const [practice, setPractice] = useState(false);
  const notify = useSaveNotice();
  const [photo, setPhoto] = useState<Blob>();
  const [backPhoto, setBackPhoto] = useState<Blob>();
  const [checking, setChecking] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const saving = useRef(false);
  // Changing the key remounts the form, which clears every input including the file.
  const [formKey, setFormKey] = useState(0);

  const startEmptyForm = useCallback(() => {
    saving.current = false;
    setPractice(false);
    setFormKey((key) => key + 1);
    setPhoto(undefined);
    setBackPhoto(undefined);
    setChecking(false);
    setSaveError("");
    setIsSaving(false);
  }, []);

  useEffect(() => {
    // Next.js keeps a page that was left alive and shows it again as it was.
    // Clearing the form when the page is hidden makes every new record start empty.
    return () => {
      startEmptyForm();
    };
  }, [startEmptyForm]);

  async function saveCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!photo || checking || saving.current) return;

    const form = new FormData(event.currentTarget);
    saving.current = true;
    setIsSaving(true);
    setSaveError("");

    try {
      await addMedicineCard({
        id: crypto.randomUUID(),
        photo,
        backPhoto,
        ...readCardFields(form),
        createdAt: Date.now(),
      });
    } catch {
      setSaveError("저장하지 못했어요. 입력한 내용은 그대로예요. 다시 시도해 주세요.");
      saving.current = false;
      setIsSaving(false);
      return;
    }

    requestFeedback("save");
    startTransition(() => {
      router.replace("/cards");
      notify({ text: "내 약장에 저장했어요." });
    });
  }

  if (practice) return <PracticeForm onExit={startEmptyForm} />;

  return (
    <form key={formKey} onSubmit={saveCard}>
      {guiding && (
        <CabinetGuide
          step={2}
          onPhoto={() => input.current?.click()}
          onPractice={() => setPractice(true)}
        />
      )}
      <fieldset disabled={isSaving} className="min-w-0 space-y-4">
        <PhotoPicker input={input} front={photo} back={backPhoto}
          checking={checking} onChecking={busy => { setChecking(busy); setSaveError(""); }}
          onFront={(first, second) => { setPhoto(first); if (second) setBackPhoto(second); }}
          onBack={next => setBackPhoto(next ?? undefined)}
          onSwap={() => { setPhoto(backPhoto); setBackPhoto(photo); }} />
        <p className="text-sm text-muted">제품 정보는 직접 적어 주세요. 사진만 먼저 저장해도 돼요.</p>

        <CardFields />

        {saveError && <p role="alert" className="font-medium text-danger">{saveError}</p>}
        {!photo && !isSaving && (
          <p id="save-hint" className="text-muted">
            사진을 고르면 저장할 수 있어요.
          </p>
        )}
        <button
          type="submit"
          disabled={!photo || checking || isSaving}
          aria-describedby={!photo && !isSaving ? "save-hint" : undefined}
          className="btn-primary w-full"
        >
          {isSaving ? "저장 중…" : "저장"}
        </button>
      </fieldset>
    </form>
  );
}

// Sample data is intentionally disconnected from the photo picker and store.
function PracticeForm({ onExit }: { onExit: () => void }) {
  const [preview, setPreview] = useState<MedicineCardFields | null>(null);
  return (
    <form className="space-y-4" onSubmit={(event) => {
      event.preventDefault();
      setPreview(readCardFields(new FormData(event.currentTarget)));
    }}>
      <section className="panel space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="font-bold">예시 사진으로 체험하기</h2>
          <span className="chip">체험용</span>
        </div>
        <p className="text-sm text-muted">입력한 내용은 내 약장에 저장되지 않아요.</p>
        <div className="flex justify-center"><ExamplePhoto width={240} /></div>
        <button type="button" className="btn-secondary w-full" onClick={onExit}>새 기록으로 전환</button>
      </section>
      <CardFields />
      <button type="submit" className="btn-primary w-full">기록 미리보기</button>
      {preview && <ExampleRecord trial={preview} onBack={() => setPreview(null)} onStart={() => requestFeedback("practice")} />}
    </form>
  );
}
