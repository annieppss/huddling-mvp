import { CabinetGuideProvider } from "@/app/cards/cabinet-guide";
import "./cabinet-guide.css";

export default function CardsLayout({ children }: { children: React.ReactNode }) {
  return <CabinetGuideProvider>{children}</CabinetGuideProvider>;
}
