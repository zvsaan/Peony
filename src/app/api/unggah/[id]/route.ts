import { jawab } from "@/lib/api";
import { pelakuDari } from "@/lib/sesi";
import { Galat } from "@/lib/akses";
import { batalUnggah, POTONGAN, selesaiUnggah, statusUnggah, terimaPotongan } from "@/lib/unggah";

type Ctx = { params: Promise<{ id: string }> };

/** Sudah berapa byte diterima (untuk melanjutkan setelah koneksi putus). */
export const GET = jawab(async (req: Request, { params }: Ctx) => statusUnggah((await params).id, await pelakuDari(req)));

/** Satu potongan: PUT ?mulai=<byte> dengan isi mentah. */
export const PUT = jawab(async (req: Request, { params }: Ctx) => {
  const p = await pelakuDari(req);
  const mulai = Number(new URL(req.url).searchParams.get("mulai"));
  if (!Number.isSafeInteger(mulai) || mulai < 0) throw new Galat(400, "Posisi tidak valid.");
  if (Number(req.headers.get("content-length") ?? 0) > POTONGAN) throw new Galat(413, "Potongan terlalu besar.");
  const data = new Uint8Array(await req.arrayBuffer());
  return terimaPotongan((await params).id, mulai, data, p);
});

/** Selesai: semua potongan sudah masuk. */
export const POST = jawab(async (req: Request, { params }: Ctx) => selesaiUnggah((await params).id, await pelakuDari(req)));

export const DELETE = jawab(async (req: Request, { params }: Ctx) => batalUnggah((await params).id, await pelakuDari(req)));
