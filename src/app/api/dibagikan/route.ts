import { jawab } from "@/lib/api";
import { wajibMasuk } from "@/lib/sesi";
import { dibagikanKeSaya } from "@/lib/drive";

export const GET = jawab(async () => ({ item: dibagikanKeSaya((await wajibMasuk()).id) }));
