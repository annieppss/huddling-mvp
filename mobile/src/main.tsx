import { createRoot } from "react-dom/client";
import { useEffect } from "react";
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { CabinetGuideProvider } from "@/app/cards/cabinet-guide";
import { SaveNoticeProvider } from "@/app/cards/save-notice";
import CabinetPage from "@/app/cards/page";
import NewCardPage from "@/app/cards/new/page";
import { CardDetails } from "@/app/cards/[id]/card-details";
import { CabinetBackLink } from "@/app/cards/cabinet-back-link";
import LandingPage from "@/app/page";
import DemoPage from "@/app/demo/page";
import { MobilePrivacy, MobileSupport } from "@/app/mobile-info/notice";
import Link, { usePath, useRouter } from "./router";
import { Settings } from "./settings";
import { refreshReminders } from "./notifications";
import { clearSharedFiles } from "./platform";
import "./app.css";
import "@/app/cards/cabinet-guide.css";

function MobileApp() {
  const path = usePath();
  const router = useRouter();

  useEffect(() => {
    // Rebuild the local reminder queue after creating, editing or deleting a record.
    void refreshReminders().catch(() => {});
  }, [path]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    void clearSharedFiles().catch(() => {});
    const updateReminders = () => { void refreshReminders().catch(() => {}); };
    window.addEventListener("igemoyak-local-records-changed", updateReminders);
    const state = App.addListener("appStateChange", ({ isActive }) => {
      if (isActive) updateReminders();
    });
    const listener = App.addListener("backButton", ({ canGoBack }) => {
      const dialog = document.querySelector<HTMLDialogElement>("dialog[open]");
      if (dialog) {
        const close = dialog.querySelector<HTMLButtonElement>('button[aria-label="꾸미기로 돌아가기"], button[aria-label="꾸미기 닫기"], button[aria-label="닫기"], button[aria-label="안내 닫기"], button[aria-label="체험 닫기"]');
        if (close) { close.click(); return; }
        dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
        return;
      }
      if (canGoBack) router.back();
      else if (window.location.hash !== "#/cards") router.replace("/cards");
      else void App.minimizeApp();
    });
    return () => {
      window.removeEventListener("igemoyak-local-records-changed", updateReminders);
      void listener.then(handle => handle.remove());
      void state.then(handle => handle.remove());
    };
  }, [router]);

  const card = /^\/cards\/([\w-]+)$/.exec(path);
  if (path === "/") return <LandingPage />;
  if (path === "/demo") return <DemoPage />;
  if (path === "/settings") return <Settings />;
  if (["/privacy", "/support", "/mobile/privacy", "/mobile/support"].includes(path)) return <>
    <div className="mx-auto max-w-xl px-5"><Link href="/settings" className="inline-flex min-h-11 items-center font-semibold">‹ 설정</Link></div>
    {path.endsWith("/privacy") ? <MobilePrivacy /> : <MobileSupport />}
  </>;
  if (path === "/cards/new") return <NewCardPage />;
  if (card) return <main className="app-screen">
    <CabinetBackLink />
    <h1 className="text-2xl font-bold">모약기록 상세</h1>
    <CardDetails id={card[1]} key={card[1]} />
  </main>;
  return <CabinetPage />;
}

if (!window.location.hash) window.history.replaceState(null, "", "#/cards");
createRoot(document.getElementById("root")!).render(
  <SaveNoticeProvider><CabinetGuideProvider><MobileApp /></CabinetGuideProvider></SaveNoticeProvider>,
);
