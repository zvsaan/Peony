import { z } from "zod";
import { jawab, bacaJson } from "@/lib/api";
import { pelakuDari } from "@/lib/sesi";
import { wajibPeran } from "@/lib/akses";
import { gantiNama, hapusPermanen, keKlien, keSampah, pindahkan } from "@/lib/drive";

type Ctx = { params: Promise<{ id: string }> };

export const GET = jawab(async (req: Request, { params }: Ctx) => {
  const p = await pelakuDari(req);
  const { item, peran } = wajibPeran((await params).id, p, "lihat");
  return { ...keKlien(item, { isi: true, pemilikUntuk: p.pengguna }), peran };
});

const Ubah = z.union([z.object({ nama: z.string().max(300) }), z.object({ induk: z.string().max(64).nullable() })]);
export const PATCH = jawab(async (req: Request, { params }: Ctx) => {
  const p = await pelakuDari(req);
  const id = (await params).id;
  const u = await bacaJson(req, Ubah);
  return "nama" in u ? gantiNama(id, u.nama, p) : pindahkan(id, u.induk, p);
});

/** DELETE = ke sampah; ?permanen=1 = hapus selamanya (hanya dari sampah). */
export const DELETE = jawab(async (req: Request, { params }: Ctx) => {
  const p = await pelakuDari(req);
  const id = (await params).id;
  if (new URL(req.url).searchParams.get("permanen")) hapusPermanen(id, p);
  else keSampah(id, p);
});
