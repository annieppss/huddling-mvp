"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { readCardPhoto } from "@/app/cards/card.store";

type Result = { source: Blob | string; url: string; blob: Blob } | "error" | null;

export function useCardPhoto(source: Blob | string | null) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result>(null);

  useEffect(() => {
    if (!source) return;
    let active = true;
    let url: string | undefined;

    async function load(value: Blob | string) {
      try {
        const blob = await readCardPhoto(value, attempt > 0);
        if (!active) return;
        url = URL.createObjectURL(blob);
        // A successful download may still contain an unreadable file.
        const image = new window.Image();
        image.src = url;
        await image.decode();
        if (active) setResult({ source: value, url, blob });
      } catch {
        if (active) setResult("error");
      }
    }

    void load(source);
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [source, attempt]);

  const loaded = result && result !== "error" && result.source === source ? result : null;
  return {
    url: loaded?.url,
    blob: loaded?.blob,
    failed: result === "error",
    retry() {
      setResult(null);
      setAttempt((number) => number + 1);
    },
  };
}

export function CardPhoto({ photo, alt = "저장한 약 사진" }: { photo: ReturnType<typeof useCardPhoto>; alt?: string }) {
  if (photo.url) {
    return <Image src={photo.url} alt={alt} fill unoptimized className="object-contain" />;
  }

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-2 text-center text-sm break-keep text-muted">
      {photo.failed ? (
        <>
          <p>사진을 불러오지 못했어요.</p>
          <button type="button" className="btn-secondary relative z-10" onClick={photo.retry}>
            다시 시도
          </button>
        </>
      ) : (
        <p>사진을 불러오는 중이에요.</p>
      )}
    </div>
  );
}
