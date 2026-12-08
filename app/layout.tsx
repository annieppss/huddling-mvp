import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "약 설명 카드",
  description:
    "선물로 주고받는 약의 이름과 쓰는 법을 사진과 함께 카드 한 장에 남기고, 이미지로 내려받아 건네는 서비스",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
