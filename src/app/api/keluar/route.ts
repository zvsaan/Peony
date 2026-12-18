import { jawab } from "@/lib/api";
import { hapusSesi } from "@/lib/sesi";

export const POST = jawab(async () => {
  await hapusSesi();
});
