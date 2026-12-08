import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { deleteMedicineCard } from "@/app/cards/card.store";

export function CardDelete({ id }: { id: string }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  async function confirmDelete() {
    if (isDeleting) return;

    setIsDeleting(true);
    setError("");
    try {
      await deleteMedicineCard(id);
      dialogRef.current?.close();
      router.replace("/");
    } catch {
      setError("카드를 지우지 못했어요. 다시 눌러 주세요.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("");
          dialogRef.current?.showModal();
        }}
        className="rounded-md border border-foreground/30 px-4 py-2 font-medium"
      >
        카드 삭제
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="card-delete-title"
        aria-describedby="card-delete-description"
        onCancel={(event) => {
          if (isDeleting) event.preventDefault();
        }}
        className="m-auto w-md max-w-[calc(100%-2rem)] rounded-lg border border-foreground/20 bg-background p-5 text-foreground backdrop:bg-black/50"
      >
        <h2 id="card-delete-title" className="text-lg font-semibold">이 카드를 삭제할까요?</h2>
        <p id="card-delete-description" className="mt-2">
          저장된 사진과 설명이 함께 지워져요. 삭제한 카드는 되돌릴 수 없어요.
        </p>
        {error && <p role="alert" className="mt-3 text-sm font-medium">{error}</p>}
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            disabled={isDeleting}
            className="rounded-md border border-foreground/30 px-4 py-2 disabled:opacity-40"
          >
            취소
          </button>
          <button
            type="button"
            onClick={() => void confirmDelete()}
            disabled={isDeleting}
            className="rounded-md bg-red-700 px-4 py-2 font-medium text-white disabled:opacity-40"
          >
            {isDeleting ? "삭제 중…" : "삭제 확인"}
          </button>
        </div>
      </dialog>
    </>
  );
}
