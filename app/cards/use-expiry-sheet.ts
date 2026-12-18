import { animate, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef } from "react";
import type { PointerEvent } from "react";

type Grip = {
  id: number;
  offset: number;
  height: number;
  last: number;
  time: number;
  velocity: number;
};

export function useExpirySheet() {
  const sheet = useRef<HTMLDialogElement>(null);
  const grip = useRef<Grip | null>(null);
  // A fraction of the live sheet height also works for the shorter month view.
  const progress = useMotionValue(1);
  const y = useTransform(progress, [0, 1], ["0%", "100%"]);
  const dim = useTransform(progress, [0, 1], [0.4, 0]);

  useEffect(() => () => {
    progress.stop();
    grip.current = null;
    sheet.current?.close();
  }, [progress]);

  function settle(target: 0 | 1, velocity = progress.getVelocity(), apply?: () => void) {
    grip.current = null;
    function finish() {
      if (target === 1 && sheet.current?.open) {
        sheet.current.close();
        apply?.();
      }
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      progress.jump(target);
      finish();
      return;
    }
    animate(progress, target, {
      type: "spring", stiffness: 625, damping: 50, velocity,
      restDelta: 0.001, restSpeed: 0.02, onComplete: finish,
    });
  }

  function open() {
    if (!sheet.current || sheet.current.open) return;
    sheet.current.showModal();
    sheet.current.scrollTop = 0;
    settle(0, 0);
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || !sheet.current || grip.current) return;
    const height = sheet.current.offsetHeight;
    event.currentTarget.setPointerCapture(event.pointerId);
    progress.stop();
    grip.current = {
      id: event.pointerId, height, offset: progress.get(),
      last: event.clientY, time: event.timeStamp, velocity: 0,
    };
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const drag = grip.current;
    if (!drag || drag.id !== event.pointerId) return;
    const delta = event.clientY - drag.last;
    const elapsed = Math.max(8, event.timeStamp - drag.time);
    const speed = (event.clientY - drag.last) * 1000 / elapsed;
    drag.velocity = elapsed > 80 ? speed : 0.5 * (speed + drag.velocity);
    drag.last = event.clientY;
    drag.time = event.timeStamp;
    drag.offset = Math.max(0, Math.min(1, drag.offset + delta / drag.height));
    progress.set(drag.offset);
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    const drag = grip.current;
    if (!drag || drag.id !== event.pointerId) return;
    const velocity = event.timeStamp - drag.time > 80 ? 0 : drag.velocity / drag.height;
    // A flick can help a deliberate pull, but a small slip must never dismiss.
    const projected = progress.get() + Math.max(-0.18, Math.min(0.18, velocity * 0.09));
    const close = event.type === "pointerup" && projected >= 1 / 3;
    settle(close ? 1 : 0, close ? Math.max(0, velocity) : Math.min(0, velocity));
  }

  return {
    sheetRef: sheet, open, close: () => settle(1), apply: (commit: () => void) => settle(1, undefined, commit),
    style: { y, "--expiry-dim": dim },
    handle: {
      onPointerDown: start, onPointerMove: move, onPointerUp: release,
      onPointerCancel: release, onLostPointerCapture: release,
    },
  };
}
