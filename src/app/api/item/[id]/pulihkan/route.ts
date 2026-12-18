import { jawab } from "@/lib/api";
import { pelakuDari } from "@/lib/sesi";
import { pulihkan } from "@/lib/drive";

export const POST = jawab(async (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  pulihkan((await params).id, await pelakuDari(req)));
