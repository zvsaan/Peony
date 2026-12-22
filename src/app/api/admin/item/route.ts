import { z } from "zod";
import { jawab, bacaJson } from "@/lib/api";
import { Galat } from "@/lib/akses";
import { wajibAdmin } from "@/lib/sesi";
import { daftarItem } from "@/lib/admin";
import { buatFolder } from "@/lib/drive";
import { penggunaById } from "@/lib/db";

const Minta = z.object({
  tampil: z.enum(["jelajah", "semua", "sampah"]).catch("jelajah"),
  pemilik: z.coerce.number().int().positive().optional().catch(undefined),
  induk: z.string().max(64).optional().catch(undefined),
  q: z.string().max(100).optional().catch(undefined),
  urut: z.enum(["baru", "besar", "nama"]).optional().catch(undefined),
  mulai: z.coerce.number().int().min(0).max(1_000_000).catch(0),
});

/** Daftar item lintas akun: ?tampil=jelajah|semua|sampah &pemilik= &induk= &q= &urut= &mulai= */
export const GET = jawab(async (req: Request) => {
  await wajibAdmin();
  const p = Object.fromEntries(new URL(req.url).searchParams);
  const m = Minta.parse({ ...p, pemilik: p.pemilik || undefined, induk: p.induk || undefined, q: p.q || undefined, urut: p.urut || undefined });
  return daftarItem(m);
});

const Folder = z.object({ pemilik: z.number().int().positive(), induk: z.string().max(64).nullable(), nama: z.string().max(200) });

/** Buat folder di Drive akun mana pun (di akar atau di dalam folder miliknya). */
export const POST = jawab(async (req: Request) => {
  await wajibAdmin();
  const m = await bacaJson(req, Folder);
  if (!penggunaById(m.pemilik)) throw new Galat(404, "Akun tidak ditemukan.");
  return buatFolder(m.induk, m.nama, { pengguna: m.pemilik });
});
