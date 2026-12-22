import { jawab } from "@/lib/api";
import { hapusSesiAdmin } from "@/lib/sesi";

export const POST = jawab(async () => {
  await hapusSesiAdmin();
});
