import { redirect } from "next/navigation";
import { penggunaSesi } from "@/lib/sesi";
import GantiSandiAwal from "./GantiSandiAwal";

export const metadata = { title: "Buat password · Peony" };

export default async function HalamanGantiSandi() {
  const u = await penggunaSesi();
  if (!u) redirect("/masuk");
  if (!u.harus_ganti) redirect("/pengaturan");
  return (
    <main className="layar-masuk">
      <div className="masuk-kartu">
        <h1 className="masuk-judul">Halo, {u.nama}!</h1>
        <p className="masuk-sub">Ini pertama kali kamu masuk. Buat password baru dulu, pengganti password awal.</p>
        <GantiSandiAwal />
      </div>
    </main>
  );
}
