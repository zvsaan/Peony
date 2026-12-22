import { jawab } from "@/lib/api";
import { wajibAdmin } from "@/lib/sesi";
import { ringkasan } from "@/lib/admin";

export const GET = jawab(async () => {
  await wajibAdmin();
  return ringkasan();
});
