import { z } from "zod";
import { jawab, bacaJson } from "@/lib/api";
import { Galat } from "@/lib/akses";
import { dbs, penggunaById } from "@/lib/db";
import { cekSandiBaru, cocokSandi, hashSandi } from "@/lib/sandi";
import { buatSesi, wajibMasuk } from "@/lib/sesi";

const Masukan = z.object({ lama: z.string().max(200).optional(), baru: z.string().max(200) });

/** Ganti password. Saat masih password awal, password lama tidak ditanya lagi (baru saja dipakai untuk masuk). */
export const POST = jawab(async (req: Request) => {
  const u = await wajibMasuk(true);
  const { lama, baru } = await bacaJson(req, Masukan);
  if (!u.harus_ganti && !cocokSandi(lama ?? "", u.hash)) throw new Galat(400, "Password lama salah.");
  const salah = cekSandiBaru(baru);
  if (salah) throw new Galat(400, salah);
  if (cocokSandi(baru, u.hash)) throw new Galat(400, "Password baru harus beda dengan yang lama.");
  dbs().prepare("UPDATE pengguna SET hash = ?, harus_ganti = 0, versi_sesi = versi_sesi + 1 WHERE id = ?").run(hashSandi(baru), u.id);
  await buatSesi(penggunaById(u.id)!); // sesi di perangkat lain otomatis keluar
});
