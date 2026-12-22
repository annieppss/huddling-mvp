"use client";

import { useLabelScan } from "@/app/cards/use-label-scan";
import { PhotoPicker } from "@/app/cards/photo-picker";
import { useRouter } from "next/navigation";
import { startTransition, useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { CabinetGuide, useCabinetGuide } from "@/app/cards/cabinet-guide";
import { ExampleScan } from "@/app/cards/example-record";
import { CardFields, readCardFields } from "@/app/cards/card-fields";
import { useSaveNotice } from "@/app/cards/save-notice";
import { addMedicineCard } from "@/app/cards/card.store";
import { requestFeedback } from "@/app/cards/feedback.store";
import { isDeviceApp } from "@/app/cards/app-platform";
import { PhotoPrivacyNotice } from "@/app/cards/photo-privacy-notice";

export function CardForm() {
  const router = useRouter();
  const { active: guiding } = useCabinetGuide();
  const input = useRef<HTMLInputElement>(null);
  const [practice, setPractice] = useState(false);
  const notify = useSaveNotice();
  const [photos, setPhotos] = useState<Blob[]>([]);
  const [photo, backPhoto, extraPhoto] = photos;
  const scan = useLabelScan(photos, true);
  const [checking, setChecking] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [reviewRequested, setReviewRequested] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const saving = useRef(false);
  // Changing the key remounts the form, which clears every input including the file.
  const [formKey, setFormKey] = useState(0);

  const startEmptyForm = useCallback(() => {
    saving.current = false;
    setPractice(false);
    setFormKey((key) => key + 1);
    setPhotos([]);
    setChecking(false);
    setReviewRequested(false);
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

    if (!photo || checking || scan.busy || saving.current) return;

    const form = new FormData(event.currentTarget);
    saving.current = true;
    setIsSaving(true);
    setSaveError("");

    try {
      await addMedicineCard({
        id: crypto.randomUUID(),
        photo,
        backPhoto,
        extraPhoto,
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

  if (practice) return (
    <ExampleScan onBack={startEmptyForm} onStart={startEmptyForm}
      onFinish={() => requestFeedback("practice")} />
  );

  return (
    <form key={formKey} onSubmit={saveCard} className="[&_:is(input,textarea,select,button)]:scroll-mb-28"
      onChange={() => setReviewRequested(false)}
      onInvalid={event => {
        const field = event.target;
        if (!(field instanceof HTMLInputElement)) return;
        if (field.type === "checkbox" && field.validity.valueMissing && !field.validity.customError) {
          setReviewRequested(true);
          event.preventDefault();
          field.focus({ preventScroll: true });
        }
        field.scrollIntoView({ block: "center" });
      }}>
      {guiding && (
        <CabinetGuide
          step={2}
          onPhoto={() => input.current?.click()}
          onPractice={() => setPractice(true)}
        />
      )}
      <fieldset disabled={isSaving} className="min-w-0 space-y-3 pb-4">
        <p className="text-sm break-keep text-muted">
          {photo ? "사진만 저장하고 나중에 내용을 채워도 돼요." : isDeviceApp
            ? "사진 한 장부터 저장해요. 기록은 이 앱에서만 보여요." : "사진 한 장부터 저장해요. 기록은 이 브라우저에서만 보여요."}
        </p>
        <PhotoPicker compact input={input} photos={photos} onChange={setPhotos}
          checking={checking} onChecking={busy => { setChecking(busy); setSaveError(""); }} />
        {!photo && <PhotoPrivacyNotice />}
        <CardFields scan={scan} />
      </fieldset>
      <div className="sticky bottom-0 z-10 -mx-5 border-t border-line-subtle bg-background px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
        {reviewRequested && (
          <p className="mb-2 text-sm font-medium text-brand-ink" role="alert">
            자동 입력된 내용을 포장과 대조한 뒤 체크해 주세요.
          </p>
        )}
        {saveError && <p role="alert" className="mb-2 text-sm font-medium text-danger">{saveError}</p>}
        <button
          type="submit"
          disabled={!photo || checking || scan.busy || isSaving}
          className="btn-primary w-full"
        >
          {isSaving ? "저장 중…" : checking ? "사진 확인 중…" : scan.busy ? "스캔 중…"
            : photo ? "내 약장에 저장" : "사진을 고르면 저장할 수 있어요"}
        </button>
      </div>
    </form>
  );
}
