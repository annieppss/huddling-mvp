import type { MedicineCardFields } from "@/app/cards/card.types";

export const EXAMPLE_PHOTOS = ["/landing/sana-front.webp", "/landing/sana-label.webp"] as const;

export const EXAMPLE_FIELDS = {
  name: "사나 나메라카혼포 링클 아이크림 N 20g",
  originalName: "サナ なめらか本舗リンクルアイクリーム N 20g",
  purpose: "눈가 보습",
  instructions: "",
  expiryDate: "",
  category: "의약품 아님",
  source: "기억이나 메모",
} satisfies MedicineCardFields;
