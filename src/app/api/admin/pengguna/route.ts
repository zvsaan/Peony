import { z } from "zod";
import { jawab, bacaJson } from "@/lib/api";
import { wajibAdmin } from "@/lib/sesi";
import { buatPengguna, daftarPengguna } from "@/lib/admin";
import { GB } from "@/lib/db";

export const GET = jawab(async () => {
  await wajibAdmin();
  return { pengguna: daftarPengguna() };
});

const Baru = z.object({ email: z.string().max(200), nama: z.string().max(200), kuotaGb: z.number().min(0).max(1024).optional(), sandi: z.string().max(200).optional() });

/** Buat akun baru; password sementaranya dikembalikan sekali ini saja. */
export const POST = jawab(async (req: Request) => {
  await wajibAdmin();
  const m = await bacaJson(req, Baru);
  return buatPengguna({ email: m.email, nama: m.nama, kuota: m.kuotaGb === undefined ? undefined : m.kuotaGb * GB, sandi: m.sandi });
});
