import { readFileSync } from "node:fs";
import { jawab } from "@/lib/api";
import { pelakuDari } from "@/lib/sesi";
import { Galat, wajibPeran } from "@/lib/akses";
import { jalurThumb } from "@/lib/db";
import { simpanThumb } from "@/lib/unggah";

type Ctx = { params: Promise<{ id: string }> };

export const GET = jawab(async (req: Request, { params }: Ctx) => {
  const { item } = wajibPeran((await params).id, await pelakuDari(req), "lihat");
  if (!item.thumb) throw new Galat(404, "Tidak ada thumbnail.");
  const data = readFileSync(jalurThumb(item.id));
  const webp = data.subarray(8, 12).toString("latin1") === "WEBP";
  return new Response(new Uint8Array(data), {
    headers: { "content-type": webp ? "image/webp" : "image/jpeg", "cache-control": "private, max-age=604800", "x-content-type-options": "nosniff" },
  });
});

export const PUT = jawab(async (req: Request, { params }: Ctx) => {
  const p = await pelakuDari(req);
  simpanThumb((await params).id, new Uint8Array(await req.arrayBuffer()), p);
});
