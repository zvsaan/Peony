import { redirect } from "next/navigation";
import { adminSesi } from "@/lib/sesi";
import Rangka from "@/components/admin/Rangka";
import SandiAwalAdmin from "@/components/admin/SandiAwalAdmin";

export const metadata = { title: "Admin · Peony" };

export default async function LayoutAdmin({ children }: { children: React.ReactNode }) {
  const a = await adminSesi();
  if (!a) redirect("/admin/masuk");
  return (
    <Rangka nama={a.nama} email={a.email}>
      {/* masih password awal: panel belum boleh dipakai sebelum password diganti */}
      {a.harus_ganti ? <SandiAwalAdmin /> : children}
    </Rangka>
  );
}
