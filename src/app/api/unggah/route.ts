import { z } from "zod";
import { jawab, bacaJson } from "@/lib/api";
import { pelakuDari } from "@/lib/sesi";
import { mulaiUnggah } from "@/lib/unggah";

const Mulai = z.object({
  induk: z.string().max(64).nullable(), nama: z.string().max(300), ukuran: z.number().int().nonnegative(), mime: z.string().max(200).nullable(),
});

export const POST = jawab(async (req: Request) => {
  const p = await pelakuDari(req);
  return mulaiUnggah(await bacaJson(req, Mulai), p);
});
