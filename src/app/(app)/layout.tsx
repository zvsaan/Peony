import { redirect } from "next/navigation";
import { penggunaSesi } from "@/lib/sesi";
import Penyedia from "@/components/Penyedia";
import NavBawah from "@/components/NavBawah";
import SandiAwal from "@/components/SandiAwal";
import HalamanBeranda from "./page";

export default async function LayoutAplikasi({ children }: { children: React.ReactNode }) {
  const u = await penggunaSesi();
  if (!u) redirect("/masuk");
  const harusGanti = !!u.harus_ganti;
  return (
    <Penyedia saya={{ nama: u.nama, email: u.email, harusGanti }}>
      {/* masih password awal: tampilkan Beranda (tanpa data) dengan lembar ganti password di atasnya */}
      <main className="aplikasi">{harusGanti ? <HalamanBeranda /> : children}</main>
      <NavBawah />
      {harusGanti && <SandiAwal nama={u.nama} />}
    </Penyedia>
  );
}
