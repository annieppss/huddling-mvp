import { Suspense } from "react";
import { CardDetails } from "@/app/cards/[id]/card-details";
import { CabinetBackLink } from "@/app/cards/cabinet-back-link";

export default function CardPage({ params }: PageProps<"/cards/[id]">) {
  return (
    <main className="app-screen">
      <CabinetBackLink />
      <h1 className="text-2xl font-bold">뭐약기록 상세</h1>
      <Suspense fallback={<p role="status">뭐약기록을 불러오는 중이에요.</p>}>
        {params.then(({ id }) => <CardDetails key={id} id={id} />)}
      </Suspense>
    </main>
  );
}
