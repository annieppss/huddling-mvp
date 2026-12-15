import type { MedicineCardFields } from "@/app/cards/card.store";

export function getCardDisplayFields(card: MedicineCardFields) {
  return [
    { label: "이름", value: card.name || "미확인" },
    { label: "용도", value: card.purpose || "미확인" },
    { label: "쓰는 법", value: card.instructions || "미확인" },
    { label: "유통기한", value: card.expiryDate || "모름" },
    { label: "분류", value: card.category },
    { label: "출처", value: card.source },
  ];
}

export function getCardNotice(category: MedicineCardFields["category"]) {
  return category === "의약품 아님"
    ? "작성자가 적은 내용이며 제품 설명서 확인이 필요합니다"
    : "작성자가 적은 내용이며 설명서·약사 확인이 필요합니다";
}
