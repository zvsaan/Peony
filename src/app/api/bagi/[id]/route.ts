import { z } from "zod";
import { jawab, bacaJson } from "@/lib/api";
import { wajibMasuk } from "@/lib/sesi";
import { aturOrang, aturTautan, infoBagi } from "@/lib/bagikan";

type Ctx = { params: Promise<{ id: string }> };
const Peran = z.enum(["lihat", "edit"]).nullable();
const Ubah = z.union([
  // hari: masa berlaku dari sekarang (0 = tanpa batas); tidak diisi = tetap
  z.object({ tautan: z.object({ peran: Peran, hari: z.number().int().min(0).max(365).optional() }) }),
  z.object({ orang: z.object({ email: z.string().max(200), peran: Peran }) }),
]);

export const GET = jawab(async (_req: Request, { params }: Ctx) => infoBagi((await params).id, { pengguna: (await wajibMasuk()).id }));

export const POST = jawab(async (req: Request, { params }: Ctx) => {
  const p = { pengguna: (await wajibMasuk()).id };
  const id = (await params).id;
  const u = await bacaJson(req, Ubah);
  return "tautan" in u
    ? aturTautan(id, u.tautan.peran, u.tautan.hari === undefined ? undefined : u.tautan.hari ? Date.now() + u.tautan.hari * 86_400_000 : null, p) : aturOrang(id, u.orang.email, u.orang.peran, p);
});
