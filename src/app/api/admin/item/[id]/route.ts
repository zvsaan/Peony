import { z } from "zod";
import { jawab, bacaJson } from "@/lib/api";
import { Galat } from "@/lib/akses";
import { wajibAdmin } from "@/lib/sesi";
import { hapusPaksa, pindahPemilik, sebagaiPemilik } from "@/lib/admin";
import { gantiNama, keSampah, pindahkan, pulihkan } from "@/lib/drive";

type Ctx = { params: Promise<{ id: string }> };

const Ubah = z.union([
  z.object({ nama: z.string().max(200) }),
  z.object({ induk: z.string().max(64).nullable() }),
  z.object({ pemilik: z.number().int().positive() }),
]);

/** Ganti nama, pindah folder (di akun yang sama), atau pindah ke akun lain. */
export const PATCH = jawab(async (req: Request, { params }: Ctx) => {
  await wajibAdmin();
  const id = (await params).id;
  const m = await bacaJson(req, Ubah);
  const { p } = sebagaiPemilik(id);
  if ("nama" in m) return gantiNama(id, m.nama, p);
  if ("induk" in m) return pindahkan(id, m.induk, p);
  pindahPemilik(id, m.pemilik);
});

const Aksi = z.object({ aksi: z.enum(["sampah", "pulihkan"]) });

export const POST = jawab(async (req: Request, { params }: Ctx) => {
  await wajibAdmin();
  const id = (await params).id;
  const { aksi } = await bacaJson(req, Aksi);
  const { item, p } = sebagaiPemilik(id);
  if (aksi === "sampah") { keSampah(id, p); return; }
  if (item.dihapus === null) throw new Galat(400, "Item ini tidak ada di sampah.");
  return pulihkan(id, p);
});

/** Hapus permanen (langsung, tanpa harus ke sampah dulu). */
export const DELETE = jawab(async (_req: Request, { params }: Ctx) => {
  await wajibAdmin();
  return hapusPaksa((await params).id);
});
