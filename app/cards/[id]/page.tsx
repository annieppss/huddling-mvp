import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CardDetails } from "@/app/cards/[id]/card-details";

export const metadata: Metadata = { title: "카드 상세 | 약 설명 카드" };

export default function CardPage({ params }: PageProps<"/cards/[id]">) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6">
      <Link
        href="/"
        prefetch={false}
        className="rounded-sm text-sm underline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        내 약장으로
      </Link>
      <h1 className="mb-6 mt-3 text-2xl font-semibold">카드 상세</h1>
      <Suspense fallback={<p role="status">카드를 불러오는 중이에요.</p>}>
        {params.then(({ id }) => <CardDetails key={id} id={id} />)}
      </Suspense>
    </main>
  );
}
