import { Suspense } from "react";
import { CardDetails } from "@/app/cards/[id]/card-details";
import { CabinetBackLink } from "@/app/cards/cabinet-back-link";

export default function CardPage({ params }: PageProps<"/cards/[id]">) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6">
      <CabinetBackLink />
      <h1 className="mb-6 mt-1 text-2xl font-bold">뭐약기록 상세</h1>
      <Suspense fallback={<p role="status">뭐약기록을 불러오는 중이에요.</p>}>
        {params.then(({ id }) => <CardDetails key={id} id={id} />)}
      </Suspense>
    </main>
  );
}
