import { useState } from "react";
import { Capacitor } from "@capacitor/core";
import { clearMedicineCards } from "@/app/cards/card-local.store";
import Link from "./router";
import { clearSharedFiles } from "./platform";
import { remindersEnabled, setReminders, refreshReminders } from "./notifications";

export function Settings() {
  const [enabled, setEnabled] = useState(remindersEnabled);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function updateNotifications() {
    setBusy(true);
    setMessage("");
    try {
      const next = await setReminders(!enabled);
      setEnabled(next);
      setMessage(!enabled && !next ? "기기 설정에서 알림을 허용해 주세요." : next ? "유통기한 알림을 켰어요." : "알림을 껐어요.");
    } catch {
      setEnabled(remindersEnabled());
      setMessage("알림 설정을 변경하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  async function clearData() {
    setBusy(true);
    setMessage("");
    try {
      // Stop future reminders before removing their source records.
      if (Capacitor.isNativePlatform()) await setReminders(false);
      await clearSharedFiles();
      await clearMedicineCards();
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith("igemoyak") || key.startsWith("igemwoyak")) localStorage.removeItem(key);
      }
      await refreshReminders();
      window.location.replace(window.location.pathname + "#/cards");
      window.location.reload();
    } catch {
      setMessage("모든 데이터를 지우지 못했어요. 다시 시도해 주세요.");
      setBusy(false);
    }
  }

  return (
    <main className="app-screen space-y-5 break-keep">
      <Link href="/cards" className="inline-flex min-h-11 items-center font-semibold">‹ 내 약장</Link>
      <h1 className="text-2xl font-bold">알림 및 개인정보 설정</h1>
      <section className="panel space-y-3">
        <h2 className="text-lg font-bold">유통기한 알림</h2>
        <p className="text-muted">유통기한 7일 전, 하루 전, 당일 오전 9시에 약장을 확인할 수 있게 알려줘요.</p>
        <button type="button" role="switch" aria-checked={enabled} disabled={busy}
          className="btn-secondary w-full" onClick={() => void updateNotifications()}>
          {enabled ? "유통기한 알림 켜짐" : "유통기한 알림 꺼짐"}
        </button>
        <p className="text-sm text-muted">알림 시간은 기기 설정에 따라 달라질 수 있어요.</p>
      </section>
      <section className="panel space-y-3">
        <h2 className="text-lg font-bold">내 데이터 관리</h2>
        <Link className="btn-secondary w-full" href="/privacy">개인정보 처리방침</Link>
        <Link className="btn-secondary w-full" href="/support">도움말 및 문의</Link>
        <button type="button" disabled={busy} className="min-h-11 w-full font-semibold text-danger" onClick={() => setConfirm(true)}>모든 기록과 설정 지우기</button>
        {confirm && <div className="space-y-3 rounded-xl bg-surface p-4">
          <p>저장한 사진과 모든 모약기록, 별명, 알림 설정이 삭제돼요. 이미 사진첩에 공유한 이미지는 남아요.</p>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" disabled={busy} className="btn-secondary" onClick={() => setConfirm(false)}>취소</button>
            <button type="button" disabled={busy} className="btn-primary bg-danger" onClick={() => void clearData()}>{busy ? "삭제 중…" : "모두 삭제"}</button>
          </div>
        </div>}
      </section>
      {message && <p role="status">{message}</p>}
    </main>
  );
}
