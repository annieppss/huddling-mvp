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
      router.replace("/cards");
    } catch {
      setError("모약기록을 지우지 못했어요. 다시 눌러 주세요.");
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
        className="btn-danger w-full"
      >
        모약기록 삭제
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="card-delete-title"
        aria-describedby="card-delete-description"
        onCancel={(event) => {
          if (isDeleting) event.preventDefault();
        }}
        className="m-auto w-md max-w-[calc(100%-40px)] rounded-2xl border border-line-subtle bg-surface p-5 text-foreground backdrop:bg-black/50"
      >
        <h2 id="card-delete-title" className="text-xl font-bold">이 모약기록을 삭제할까요?</h2>
        <p id="card-delete-description" className="mt-2 break-keep">
          저장된 사진과 설명이 함께 지워져요. 삭제한 모약기록은 되돌릴 수 없어요.
        </p>
        {error && <p role="alert" className="mt-3 font-medium text-danger">{error}</p>}
        <div className="mt-4 grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            disabled={isDeleting}
            className="btn-secondary"
          >
            취소
          </button>
          <button
            type="button"
            onClick={() => void confirmDelete()}
            disabled={isDeleting}
            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-danger px-3 font-semibold text-on-danger disabled:opacity-40"
          >
            {isDeleting ? "삭제 중…" : "삭제 확인"}
          </button>
        </div>
      </dialog>
    </>
  );
}
