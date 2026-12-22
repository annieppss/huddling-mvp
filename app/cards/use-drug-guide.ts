import { productApi } from "@/app/cards/app-platform";
import { useEffect, useState } from "react";
import type { DrugGuide, Product } from "@/app/api/products/catalogue";

const compact = (name: string) => name.normalize("NFC").replace(/\s/g, "");

// Fetch only after a person has confirmed a candidate. The item code is the
// only value sent; compare the name (including strength) locally as well.
export function useDrugGuide(product?: Product): DrugGuide | { status: "loading" } | undefined {
  const [result, setResult] = useState<{ product: Product; guide: DrugGuide }>();
  const itemSeq = product?.source === "식약처" ? product.itemSeq : undefined;
  useEffect(() => {
    if (!itemSeq || !product) return;
    const controller = new AbortController();
    // Allow both MFDS attempts and the round trip to the app.
    const timeout = window.setTimeout(() => controller.abort(), 17_000);
    let active = true;
    async function readGuide(candidate: Product) {
      try {
        const response = await productApi("/api/products", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ itemSeq }), signal: controller.signal, credentials: "omit",
        });
        if (!response.ok) throw new Error();
        const guide: DrugGuide = await response.json();
        if (!active) return;
        const matches = guide.status === "found" && guide.itemSeq === itemSeq &&
          compact(guide.name) === compact(candidate.name);
        setResult({ product: candidate, guide: matches || guide.status === "unavailable" ? guide : { status: "missing" } });
      } catch {
        if (active) setResult({ product: candidate, guide: { status: "unavailable" } });
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void readGuide(product);
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [product, itemSeq]);

  if (!itemSeq || !product) return;
  return result?.product === product ? result.guide : { status: "loading" };
}
