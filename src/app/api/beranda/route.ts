import { jawab } from "@/lib/api";
import { wajibMasuk } from "@/lib/sesi";
import { beranda } from "@/lib/drive";

export const GET = jawab(async () => beranda((await wajibMasuk()).id));
