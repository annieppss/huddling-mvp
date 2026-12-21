import { getCardDisplayFields } from "@/app/cards/card-display";
import { productKind } from "./product-title";
import type { MedicineCardFields } from "@/app/cards/card.types";

function FieldValue({ value }: { value: string }) {
  return value === "미확인" || value === "모름" ? (
    <span className="chip">{value}</span>
  ) : (
    value
  );
}

export function CardSummary({ card }: { card: MedicineCardFields }) {
  const displayFields = getCardDisplayFields(card);
  return (
    <>
      <h2 className="[overflow-wrap:anywhere] text-xl font-bold">
        <FieldValue value={displayFields[0].value} />
      </h2>
      {card.originalName && (
        <p className="text-sm text-muted [overflow-wrap:anywhere]">원문 · {card.originalName}</p>
      )}
      <dl className="space-y-4">
        {displayFields.slice(1, 3).map(({ label, value }) => (
          <div key={label}>
            <dt className="text-sm font-medium text-muted">{label}</dt>
            <dd className="whitespace-pre-wrap [overflow-wrap:anywhere] text-base">
              <FieldValue value={value} />
            </dd>
          </div>
        ))}
      </dl>
      <dl className="panel space-y-3">
        {displayFields.slice(3).map(({ label, value }) => (
          <div key={label} className="flex min-w-0 items-center justify-between gap-4">
            <dt className="text-sm font-medium text-muted">{label}</dt>
            <dd className="break-words">
              <FieldValue value={value} />
            </dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-4">
          <dt className="text-sm font-medium text-muted">제품 종류</dt>
          <dd>{productKind(card)}</dd>
        </div>
      </dl>
    </>
  );
}
