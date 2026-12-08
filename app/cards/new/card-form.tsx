"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import {
  addMedicineCard,
  CARD_CATEGORIES,
  CARD_SOURCES,
} from "@/app/cards/card.store";

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_SIZE = 10_000_000;
const FIELD_CLASS =
  "mt-1 block w-full min-w-0 rounded-md border border-foreground/30 bg-background px-3 py-2 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2";

type PhotoSelection =
  | { status: "empty" | "checking" }
  | { status: "error"; message: string }
  | { status: "ready"; file: File; previewUrl: string };

function readOptionalText(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" && value.trim() ? value : "";
}

export function CardForm() {
  const router = useRouter();
  const [photo, setPhoto] = useState<PhotoSelection>({ status: "empty" });
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const photoRequest = useRef(0);
  const currentPreview = useRef<string | null>(null);
  const saving = useRef(false);

  useEffect(() => {
    return () => {
      photoRequest.current += 1;

      if (currentPreview.current) {
        URL.revokeObjectURL(currentPreview.current);
        currentPreview.current = null;
      }
    };
  }, []);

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
        name: readOptionalText(form, "name"),
        purpose: readOptionalText(form, "purpose"),
        instructions: readOptionalText(form, "instructions"),
        expiryDate: readOptionalText(form, "expiryDate"),
        category:
          CARD_CATEGORIES.find((category) => category === form.get("category")) ??
          CARD_CATEGORIES[0],
        source:
          CARD_SOURCES.find((source) => source === form.get("source")) ??
          CARD_SOURCES[0],
        createdAt: Date.now(),
      });
    } catch {
      setSaveError("이 브라우저에 카드를 저장하지 못했어요. 다시 눌러 주세요.");
      saving.current = false;
      setIsSaving(false);
      return;
    }

    router.replace("/");
  }

  return (
    <form onSubmit={saveCard}>
      <fieldset disabled={isSaving} className="min-w-0 space-y-4">
        <div>
          <label htmlFor="card-photo" className="font-medium">
            약 사진
          </label>
          <p id="photo-hint" className="mt-1 text-sm">
            JPEG, PNG, WebP 사진 1장 · 최대 10MB
          </p>
          <input
            id="card-photo"
            type="file"
            accept={PHOTO_TYPES.join(",")}
            aria-describedby={photo.status === "error" ? "photo-hint photo-error" : "photo-hint"}
            aria-invalid={photo.status === "error"}
            onChange={choosePhoto}
            className="mt-2 block w-full min-w-0 rounded-sm text-sm file:mr-2 file:rounded-md file:border-0 file:bg-foreground/10 file:px-3 file:py-2 file:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2"
          />
          {photo.status === "checking" && (
            <p role="status" className="mt-2 text-sm">사진을 확인하고 있어요.</p>
          )}
          {photo.status === "error" && (
            <p id="photo-error" role="alert" className="mt-2 text-sm font-medium">
              {photo.message}
            </p>
          )}
          {photo.status === "ready" && (
            <div className="relative mt-3 h-48 overflow-hidden rounded-md border border-foreground/20 bg-foreground/5">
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

        <label className="block">
          이름 (선택)
          <input name="name" className={FIELD_CLASS} />
        </label>
        <label className="block">
          용도 (선택)
          <input name="purpose" className={FIELD_CLASS} />
        </label>
        <label className="block">
          쓰는 법 (선택)
          <input name="instructions" className={FIELD_CLASS} />
        </label>
        <label className="block">
          유통기한 (선택)
          <input name="expiryDate" type="date" className={FIELD_CLASS} />
        </label>
        <label className="block">
          분류
          <select name="category" defaultValue={CARD_CATEGORIES[0]} className={FIELD_CLASS}>
            {CARD_CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
        <label className="block">
          출처
          <select name="source" defaultValue={CARD_SOURCES[0]} className={FIELD_CLASS}>
            {CARD_SOURCES.map((source) => (
              <option key={source}>{source}</option>
            ))}
          </select>
        </label>

        {saveError && <p role="alert" className="text-sm font-medium">{saveError}</p>}
        <button
          type="submit"
          disabled={photo.status !== "ready" || isSaving}
          className="w-full rounded-md bg-foreground px-4 py-3 font-medium text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:opacity-40"
        >
          {isSaving ? "저장 중…" : "저장"}
        </button>
      </fieldset>
    </form>
  );
}
