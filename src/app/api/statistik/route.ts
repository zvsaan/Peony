import { jawab } from "@/lib/api";
import { wajibMasuk } from "@/lib/sesi";
import { statistik } from "@/lib/drive";

export const GET = jawab(async () => statistik((await wajibMasuk()).id));
