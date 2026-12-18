import { jawab } from "@/lib/api";
import { wajibMasuk } from "@/lib/sesi";
import { tautanSaya } from "@/lib/bagikan";

export const GET = jawab(async () => ({ tautan: tautanSaya((await wajibMasuk()).id) }));
