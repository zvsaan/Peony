import { jawab } from "@/lib/api";
import { Galat } from "@/lib/akses";
import { wajibAdmin } from "@/lib/sesi";
import { folderAkun } from "@/lib/admin";

/** Semua folder milik satu akun (pilihan tujuan "Pindahkan"). */
export const GET = jawab(async (req: Request) => {
  await wajibAdmin();
  const pemilik = Number(new URL(req.url).searchParams.get("pemilik"));
  if (!Number.isInteger(pemilik) || pemilik <= 0) throw new Galat(400, "Akun tidak valid.");
  return { folder: folderAkun(pemilik) };
});
