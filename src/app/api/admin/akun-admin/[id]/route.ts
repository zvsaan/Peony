import { jawab } from "@/lib/api";
import { wajibAdmin } from "@/lib/sesi";
import { hapusAdmin } from "@/lib/admin";

export const DELETE = jawab(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const a = await wajibAdmin();
  hapusAdmin(Number((await params).id), a.id);
});
