import { z } from "zod";
import { jawab, bacaJson } from "@/lib/api";
import { Galat } from "@/lib/akses";
import { wajibAdmin } from "@/lib/sesi";
import { hapusPengguna, keluarkanPengguna, resetSandiPengguna, ubahPengguna } from "@/lib/admin";
import { GB } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };
const idDari = async (c: Ctx) => {
  const id = Number((await c.params).id);
  if (!Number.isInteger(id) || id <= 0) throw new Galat(404, "Akun tidak ditemukan.");
  return id;
};

const Ubah = z.object({ email: z.string().max(200).optional(), nama: z.string().max(200).optional(), kuotaGb: z.number().min(0).max(1024).optional() });

export const PATCH = jawab(async (req: Request, c: Ctx) => {
  await wajibAdmin();
  const id = await idDari(c);
  const m = await bacaJson(req, Ubah);
  return ubahPengguna(id, { email: m.email, nama: m.nama, kuota: m.kuotaGb === undefined ? undefined : m.kuotaGb * GB });
});

const Aksi = z.discriminatedUnion("aksi", [
  z.object({ aksi: z.literal("reset"), sandi: z.string().max(200).optional() }),
  z.object({ aksi: z.literal("keluarkan") }),
]);

/** reset = atur password baru (dikembalikan sekali); keluarkan = keluar dari semua perangkat. */
export const POST = jawab(async (req: Request, c: Ctx) => {
  await wajibAdmin();
  const id = await idDari(c);
  const m = await bacaJson(req, Aksi);
  if (m.aksi === "reset") return { sandi: resetSandiPengguna(id, m.sandi) };
  keluarkanPengguna(id);
});

export const DELETE = jawab(async (_req: Request, c: Ctx) => {
  await wajibAdmin();
  return hapusPengguna(await idDari(c));
});
