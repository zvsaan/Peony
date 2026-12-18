import { jawab } from "@/lib/api";
import { wajibMasuk } from "@/lib/sesi";
import { isiSampah, kosongkanSampah, SIMPAN_SAMPAH_HARI } from "@/lib/drive";

export const GET = jawab(async () => ({ ...isiSampah((await wajibMasuk()).id), hari: SIMPAN_SAMPAH_HARI }));
export const DELETE = jawab(async () => ({ dihapus: kosongkanSampah((await wajibMasuk()).id) }));
