import { z } from "zod";
import { jawab, bacaJson } from "@/lib/api";
import { wajibAdmin } from "@/lib/sesi";
import { buatAdmin, daftarAdmin } from "@/lib/admin";

export const GET = jawab(async () => {
  const a = await wajibAdmin();
  return { admin: daftarAdmin(), saya: a.id };
});

const Baru = z.object({ email: z.string().max(200), nama: z.string().max(200) });

/** Tambah admin; password sementaranya dikembalikan sekali ini saja. */
export const POST = jawab(async (req: Request) => {
  await wajibAdmin();
  return buatAdmin(await bacaJson(req, Baru));
});
