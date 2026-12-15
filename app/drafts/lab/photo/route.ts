import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Personal preview files stay outside public/ and are only served by local dev.
export async function GET(request: Request) {
  if (process.env.NODE_ENV !== "development") return new Response(null, { status: 404 });
  const host = request.headers.get("host") ?? "";
  const file = new URL(request.url).searchParams.get("file") ?? "";
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
      !/^[1-9]\d*-(front|back)\.jpg$/.test(file)) {
    return new Response(null, { status: 404 });
  }

  const photo = await readFile(join(process.cwd(), ".lab-photos", file)).catch(() => null);
  if (!photo) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(photo), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, no-store",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}
