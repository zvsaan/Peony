import { jawab } from "@/lib/api";
import { wajibMasuk } from "@/lib/sesi";
import { cari } from "@/lib/drive";

export const GET = jawab(async (req: Request) => ({ item: cari((await wajibMasuk()).id, (new URL(req.url).searchParams.get("q") ?? "").slice(0, 100)) }));
