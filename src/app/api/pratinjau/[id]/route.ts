import { readFileSync } from "node:fs";
import { jawab } from "@/lib/api";
import { pelakuDari } from "@/lib/sesi";
import { Galat, wajibPeran } from "@/lib/akses";
import { jalurPratinjau } from "@/lib/db";
import { simpanPratinjau } from "@/lib/unggah";

type Ctx = { params: Promise<{ id: string }> };

export const GET = jawab(async (req: Request, { params }: Ctx) => {
  const { item } = wajibPeran((await params).id, await pelakuDari(req), "lihat");
  if (!item.pratinjau) throw new Galat(404, "Tidak ada pratinjau.");
  return new Response(new Uint8Array(readFileSync(jalurPratinjau(item.id))), {
    headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=604800", "x-content-type-options": "nosniff" },
  });
});

export const PUT = jawab(async (req: Request, { params }: Ctx) => {
  const p = await pelakuDari(req);
  simpanPratinjau((await params).id, new Uint8Array(await req.arrayBuffer()), p);
});
