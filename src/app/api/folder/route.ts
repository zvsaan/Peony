import { z } from "zod";
import { jawab, bacaJson } from "@/lib/api";
import { pelakuDari } from "@/lib/sesi";
import { buatFolder, isiFolder } from "@/lib/drive";

/** GET ?id=<folder> (tanpa id = akar Drive saya) · tamu menambahkan &t=<token>. */
export const GET = jawab(async (req: Request) => {
  const id = new URL(req.url).searchParams.get("id");
  return isiFolder(id || null, await pelakuDari(req));
});

const Baru = z.object({ induk: z.string().max(64).nullable(), nama: z.string().max(300) });
export const POST = jawab(async (req: Request) => {
  const p = await pelakuDari(req);
  const { induk, nama } = await bacaJson(req, Baru);
  return buatFolder(induk, nama, p);
});
