"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { startTransition, useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { CardFields, readCardFields } from "@/app/cards/card-fields";
import { useSaveNotice } from "@/app/cards/save-notice";
import { addMedicineCard } from "@/app/cards/card.store";

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_SIZE = 10_000_000;

type PhotoSelection =
  | { status: "empty" | "checking" }
  | { status: "error"; message: string }
  | { status: "ready"; file: File; previewUrl: string };

export function CardForm() {
  const router = useRouter();
  const notify = useSaveNotice();
  const [photo, setPhoto] = useState<PhotoSelection>({ status: "empty" });
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const photoRequest = useRef(0);
  const currentPreview = useRef<string | null>(null);
  const saving = useRef(false);
  // Changing the key remounts the form, which clears every input including the file.
  const [formKey, setFormKey] = useState(0);

  const startEmptyForm = useCallback(() => {
    photoRequest.current += 1;

    if (currentPreview.current) {
      URL.revokeObjectURL(currentPreview.current);
      currentPreview.current = null;
    }

    saving.current = false;
    setFormKey((key) => key + 1);
    setPhoto({ status: "empty" });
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

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const request = ++photoRequest.current;
    const file = event.currentTarget.files?.[0];
    setSaveError("");

    if (currentPreview.current) {
      URL.revokeObjectURL(currentPreview.current);
      currentPreview.current = null;
    }

    if (!file) {
      setPhoto({ status: "empty" });
      return;
    }

    if (!PHOTO_TYPES.includes(file.type)) {
      setPhoto({
        status: "error",
        message: "JPEG, PNG, WebP 사진 중에서 다시 선택해 주세요.",
      });
      return;
    }

    if (file.size > MAX_PHOTO_SIZE) {
      setPhoto({
        status: "error",
        message: "10MB 이하의 사진을 다시 선택해 주세요.",
      });
      return;
    }

    setPhoto({ status: "checking" });

    try {
      const image = await createImageBitmap(file);
      image.close();

      if (request !== photoRequest.current) return;

      const previewUrl = URL.createObjectURL(file);
      currentPreview.current = previewUrl;
      setPhoto({ status: "ready", file, previewUrl });
    } catch {
      if (request === photoRequest.current) {
        setPhoto({
          status: "error",
          message: "이 사진을 열 수 없어요. 다른 사진을 선택해 주세요.",
        });
      }
    }
  }

  async function saveCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (photo.status !== "ready" || saving.current) return;

    const form = new FormData(event.currentTarget);
    saving.current = true;
    setIsSaving(true);
    setSaveError("");

    try {
      await addMedicineCard({
        id: crypto.randomUUID(),
        photo: photo.file.slice(0, photo.file.size, photo.file.type),
        ...readCardFields(form),
        createdAt: Date.now(),
      });
    } catch {
      setSaveError("저장하지 못했어요. 입력한 내용은 그대로예요. 다시 시도해 주세요.");
      saving.current = false;
      setIsSaving(false);
      return;
    }

    startTransition(() => {
      router.replace("/cards");
      notify({ text: "내 약장에 저장했어요." });
    });
  }

  return (
    <form key={formKey} onSubmit={saveCard}>
      <fieldset disabled={isSaving} className="min-w-0 space-y-4">
        <div>
          <label htmlFor="card-photo" className="font-semibold">
            약 사진
          </label>
          <p id="photo-hint" className="mt-1 text-muted">
            <span className="block font-medium text-foreground">
              사진 한 장이면 저장할 수 있어요
            </span>
            JPEG, PNG, WebP · 최대 10MB
          </p>
          <input
            id="card-photo"
            type="file"
            accept={PHOTO_TYPES.join(",")}
            aria-describedby={photo.status === "error" ? "photo-hint photo-error" : "photo-hint"}
            aria-invalid={photo.status === "error"}
            onChange={choosePhoto}
            className="mt-2 block w-full min-w-0 rounded-2xl border border-dashed border-line bg-surface p-3 text-base file:mr-3 file:min-h-12 file:rounded-xl file:border file:border-line file:bg-background file:px-4 file:font-semibold file:text-foreground"
          />
          {photo.status === "checking" && (
            <p role="status" className="mt-2 text-muted">사진을 확인하고 있어요.</p>
          )}
          {photo.status === "error" && (
            <p id="photo-error" role="alert" className="mt-2 font-medium text-danger">
              {photo.message}
            </p>
          )}
          {photo.status === "ready" && (
            <div className="relative mt-3 h-48 overflow-hidden rounded-2xl border border-line-subtle bg-surface">
              <Image
                src={photo.previewUrl}
                alt="선택한 사진 미리보기"
                fill
                sizes="(max-width: 576px) 100vw, 528px"
                unoptimized
                className="object-contain"
              />
            </div>
          )}
        </div>

        <CardFields />

        {saveError && <p role="alert" className="font-medium text-danger">{saveError}</p>}
        {photo.status !== "ready" && !isSaving && (
          <p id="save-hint" className="text-muted">
            사진을 고르면 저장할 수 있어요.
          </p>
        )}
        <button
          type="submit"
          disabled={photo.status !== "ready" || isSaving}
          aria-describedby={photo.status !== "ready" && !isSaving ? "save-hint" : undefined}
          className="btn-primary w-full"
        >
          {isSaving ? "저장 중…" : "저장"}
        </button>
      </fieldset>
    </form>
  );
}
