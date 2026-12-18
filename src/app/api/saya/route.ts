import { jawab } from "@/lib/api";
import { wajibMasuk } from "@/lib/sesi";
import { terpakai } from "@/lib/drive";

export const GET = jawab(async () => {
  const u = await wajibMasuk();
  return { id: u.id, nama: u.nama, email: u.email, kuota: u.kuota, terpakai: terpakai(u.id) };
});
