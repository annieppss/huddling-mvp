import type { Metadata } from "next";
import Link from "next/link";
import { CardList } from "@/app/cards/card-list";

export const metadata: Metadata = { title: "내 약장 | 약 설명 카드" };

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">내 약장</h1>
        <Link
          href="/cards/new"
          prefetch={false}
          className="btn-primary shrink-0"
        >
          카드 만들기
        </Link>
      </header>
      <CardList />
    </main>
  );
}
