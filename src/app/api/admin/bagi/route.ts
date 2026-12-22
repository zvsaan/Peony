import { z } from "zod";
import { jawab, bacaJson } from "@/lib/api";
import { wajibAdmin } from "@/lib/sesi";
import { daftarBagi, sebagaiPemilik } from "@/lib/admin";
import { aturOrang, infoBagi } from "@/lib/bagikan";

/** Tanpa ?item = semua berbagi; dengan ?item=id = info berbagi & link item itu. */
export const GET = jawab(async (req: Request) => {
  await wajibAdmin();
  const item = new URL(req.url).searchParams.get("item");
  if (item) return infoBagi(item, sebagaiPemilik(item).p);
  return { bagi: daftarBagi() };
});

const Atur = z.object({ item: z.string().max(64), email: z.string().max(200), peran: z.enum(["lihat", "edit"]).nullable() });

/** Tambah / ubah / cabut berbagi item ke akun lain (peran null = cabut). */
export const POST = jawab(async (req: Request) => {
  await wajibAdmin();
  const m = await bacaJson(req, Atur);
  return aturOrang(m.item, m.email, m.peran, sebagaiPemilik(m.item).p);
});
