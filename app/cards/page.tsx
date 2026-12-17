import type { Metadata } from "next";
import { CardList } from "@/app/cards/card-list";

export const metadata: Metadata = {
  title: "내 약장 · 이게모약?",
  robots: { index: false },
};

export default function CabinetPage() {
  return (
    <main className="app-screen">
      <CardList />
    </main>
  );
}
