import { CabinetBackLink } from "@/app/cards/cabinet-back-link";
import { CardForm } from "@/app/cards/new/card-form";

export default function NewCardPage() {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6">
      <CabinetBackLink />
      <h1 className="mb-6 mt-1 text-2xl font-bold">카드 만들기</h1>
      <CardForm />
    </main>
  );
}
