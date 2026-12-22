import { jawab } from "@/lib/api";
import { wajibAdmin } from "@/lib/sesi";
import { sebagaiPemilik } from "@/lib/admin";
import { kirimBerkas, kirimPratinjau, kirimThumb } from "@/lib/kirim";

/** Buka file akun mana pun. ?bagian=thumb|pratinjau, ?unduh=1 = paksa unduh. */
export const GET = jawab(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  await wajibAdmin();
  const { item } = sebagaiPemilik((await params).id);
  const bagian = new URL(req.url).searchParams.get("bagian");
  if (bagian === "thumb") return kirimThumb(item);
  if (bagian === "pratinjau") return kirimPratinjau(item);
  return kirimBerkas(item, req);
});
