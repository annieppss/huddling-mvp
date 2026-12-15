import type { Metadata } from "next";
import { SaveNoticeProvider } from "@/app/cards/save-notice";
import "./globals.css";

export const metadata: Metadata = {
  title: "이게뭐약?",
  description:
    "해외 선물로 받은 약이나 연고, 화장품 등의 이름과 쓰는 법을 사진과 함께 뭐약기록 한 장에 남기고, 이미지로 저장해 건네는 서비스 (국내 제품도 가능)",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="" />
      </head>
      <body className="min-h-full flex flex-col">
        <SaveNoticeProvider>{children}</SaveNoticeProvider>
      </body>
    </html>
  );
}
