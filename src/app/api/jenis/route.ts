import { z } from "zod";
import { jawab } from "@/lib/api";
import { Galat } from "@/lib/akses";
import { wajibMasuk } from "@/lib/sesi";
import { fileMenurutJenis } from "@/lib/drive";

const Jenis = z.enum(["foto", "video", "audio", "dokumen", "lainnya"]);

export const GET = jawab(async (req: Request) => {
  const j = Jenis.safeParse(new URL(req.url).searchParams.get("j"));
  if (!j.success) throw new Galat(400, "Jenis tidak dikenal.");
  return { item: fileMenurutJenis((await wajibMasuk()).id, j.data) };
});
