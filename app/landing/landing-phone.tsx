"use client";

import Image from "next/image";
import { useInView } from "motion/react";
import { useRef, useState, useSyncExternalStore } from "react";
import { ScanExample } from "./scan-example";

interface LandingPhoneProps {
  frames: "scan" | readonly [string, string, string];
  label: string;
}

const motionPreference = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(onChange: () => void) {
  const query = window.matchMedia(motionPreference);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function LandingPhone({ frames, label }: LandingPhoneProps) {
  const phone = useRef<HTMLDivElement>(null);
  const visible = useInView(phone, { margin: frames === "scan" ? "0px 0px -160px" : "0px" });
  const reducedMotion = useSyncExternalStore(
    subscribeToMotion,
    () => window.matchMedia(motionPreference).matches,
    () => true,
  );
  const [playback, setPlayback] = useState<"auto" | "play" | "pause">("auto");
  const showStill = reducedMotion && playback === "auto";
  const paused = showStill || playback === "pause";

  return (
    <div className="relative mx-auto w-full max-w-[376px]">
      <div
        ref={phone}
        aria-hidden={frames !== "scan"}
        className="landing-phone mx-auto overflow-hidden border-foreground bg-background"
        data-static={showStill}
        data-playing={visible && !paused}
      >
        <div className="mx-auto my-2 h-5 w-20 rounded-full bg-foreground" />
        <div className="relative aspect-[3/4] overflow-hidden">
          {frames === "scan" ? (
            <ScanExample />
          ) : (
            <>
              {frames.map((frame) => (
                <Image
                  key={frame}
                  src={`/landing/${frame}.png`}
                  alt=""
                  fill
                  unoptimized
                  className="landing-frame bg-background object-contain"
                />
              ))}
              <span data-target={frames[0]} className="landing-tap absolute size-8 rounded-full border-2 border-foreground bg-background/60" />
            </>
          )}
        </div>
      </div>
      <button
        type="button"
        aria-label={`${label} 시연 ${paused ? "재생" : "일시 정지"}`}
        onClick={() => setPlayback(paused ? "play" : "pause")}
        className="absolute right-0 bottom-4 grid size-11 cursor-pointer place-items-center rounded-full border border-line-subtle bg-background shadow-sm hover:bg-surface"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
          <path d={paused ? "M4 2v14l12-7Z" : "M4 3h3v12H4zM11 3h3v12h-3z"} />
        </svg>
      </button>
    </div>
  );
}
