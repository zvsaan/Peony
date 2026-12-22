import { z } from "zod";
import { jawab, bacaJson } from "@/lib/api";
import { Galat } from "@/lib/akses";
import { adminById } from "@/lib/db";
import { cocokSandi } from "@/lib/sandi";
import { gantiSandiAdmin } from "@/lib/admin";
import { buatSesiAdmin, wajibAdmin } from "@/lib/sesi";

const Masukan = z.object({ lama: z.string().max(200).optional(), baru: z.string().max(200) });

/** Ganti password admin sendiri. Saat masih password awal, password lama tidak ditanya lagi. */
export const POST = jawab(async (req: Request) => {
  const a = await wajibAdmin(true);
  const { lama, baru } = await bacaJson(req, Masukan);
  if (!a.harus_ganti && !cocokSandi(lama ?? "", a.hash)) throw new Galat(400, "Password lama salah.");
  if (cocokSandi(baru, a.hash)) throw new Galat(400, "Password baru harus beda dengan yang lama.");
  gantiSandiAdmin(a.id, baru);
  await buatSesiAdmin(adminById(a.id)!);
});
