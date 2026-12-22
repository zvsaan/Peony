import { z } from "zod";
import { jawab, bacaJson } from "@/lib/api";
import { wajibAdmin } from "@/lib/sesi";
import { daftarTautan, sebagaiPemilik } from "@/lib/admin";
import { aturTautan } from "@/lib/bagikan";

export const GET = jawab(async () => {
  await wajibAdmin();
  return { tautan: daftarTautan() };
});

const Atur = z.object({ item: z.string().max(64), peran: z.enum(["lihat", "edit"]).nullable(), kedaluwarsa: z.number().int().positive().nullable().optional() });

/** Buat / ubah / matikan link item (peran null = matikan). */
export const POST = jawab(async (req: Request) => {
  await wajibAdmin();
  const m = await bacaJson(req, Atur);
  return aturTautan(m.item, m.peran, m.kedaluwarsa, sebagaiPemilik(m.item).p);
});
