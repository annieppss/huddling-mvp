import type { Metadata } from "next";
import Link from "next/link";
import { CardForm } from "@/app/cards/new/card-form";

export const metadata: Metadata = { title: "카드 만들기 | 약 설명 카드" };

export default function NewCardPage() {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6">
      <Link
        href="/"
        prefetch={false}
        className="rounded-sm text-sm underline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        내 약장으로
      </Link>
      <h1 className="mb-6 mt-3 text-2xl font-semibold">카드 만들기</h1>
      <CardForm />
    </main>
  );
}
