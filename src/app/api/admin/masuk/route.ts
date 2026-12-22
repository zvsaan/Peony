import { z } from "zod";
import { jawab, bacaJson } from "@/lib/api";
import { Galat } from "@/lib/akses";
import { adminByEmail } from "@/lib/db";
import { cocokSandi } from "@/lib/sandi";
import { buatSesiAdmin } from "@/lib/sesi";

const Masukan = z.object({ email: z.string().trim().max(200), sandi: z.string().max(200) });

// batas percobaan: 5 kali gagal per 15 menit untuk satu IP + email
const gagal = new Map<string, { n: number; sampai: number }>();
const kunci = (req: Request, email: string) => `${req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "lokal"}|${email.toLowerCase()}`;

export const POST = jawab(async (req: Request) => {
  const { email, sandi } = await bacaJson(req, Masukan);
  const k = kunci(req, email), kini = Date.now();
  const g = gagal.get(k);
  if (g && g.sampai > kini && g.n >= 5) throw new Galat(429, "Terlalu banyak percobaan. Coba lagi 15 menit lagi.");
  const a = adminByEmail(email);
  if (!a || !cocokSandi(sandi, a.hash)) {
    gagal.set(k, { n: (g && g.sampai > kini ? g.n : 0) + 1, sampai: kini + 15 * 60_000 });
    if (gagal.size > 5000) gagal.clear();
    throw new Galat(401, "Email atau password salah.");
  }
  gagal.delete(k);
  await buatSesiAdmin(a);
  return { harusGanti: !!a.harus_ganti };
});
