"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

type Notice = { text: string };
const SaveContext = createContext<(notice: Notice) => void>(() => {});

export function useSaveNotice() {
  return useContext(SaveContext);
}

// Keep the live region mounted across the redirect from the form to the cabinet.
export function SaveNoticeProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return (
    <SaveContext.Provider value={setNotice}>
      {children}
      <div role="status" aria-atomic="true" className="save-notice pointer-events-none fixed inset-x-0 bottom-6 z-20 mx-auto w-full max-w-xl px-5">
        {notice && (
          <p className="flex min-h-12 items-center justify-center rounded-xl bg-foreground px-4 font-semibold text-background">
            {notice.text}
          </p>
        )}
      </div>
    </SaveContext.Provider>
  );
}
