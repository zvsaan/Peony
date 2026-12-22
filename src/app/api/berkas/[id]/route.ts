import { jawab } from "@/lib/api";
import { pelakuDari } from "@/lib/sesi";
import { wajibPeran } from "@/lib/akses";
import { kirimBerkas } from "@/lib/kirim";

/** Isi file, mendukung Range (video bisa digeser). ?unduh=1 = paksa unduh. Jenis berisiko selalu diunduh. */
export const GET = jawab(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { item } = wajibPeran((await params).id, await pelakuDari(req), "lihat");
  return kirimBerkas(item, req);
});
