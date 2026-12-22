import { z } from "zod";
import { jawab } from "@/lib/api";
import { Galat } from "@/lib/akses";
import { wajibMasuk } from "@/lib/sesi";
import { fileMenurutJenis } from "@/lib/drive";

const Jenis = z.enum(["foto", "video", "audio", "dokumen", "lainnya"]);

export const GET = jawab(async (req: Request) => {
  const q = new URL(req.url).searchParams;
  const j = Jenis.safeParse(q.get("j"));
  const mulai = z.coerce.number().int().min(0).max(1_000_000).catch(0).parse(q.get("mulai") ?? 0);
  if (!j.success) throw new Galat(400, "Jenis tidak dikenal.");
  return fileMenurutJenis((await wajibMasuk()).id, j.data, mulai, 200);
});
