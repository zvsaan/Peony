import { redirect } from "next/navigation";
import { penggunaSesi } from "@/lib/sesi";
import FormMasuk from "./FormMasuk";
import PasangAplikasi from "@/components/PasangAplikasi";

export const metadata = { title: "Masuk · Peony" };

export default async function HalamanMasuk() {
  const u = await penggunaSesi();
  if (u) redirect("/");
  return (
    <main className="layar-masuk">
      <div className="masuk-kartu">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="masuk-logo" src="/logo-peony.svg" alt="" width={72} height={72} />
        <h1 className="logo logo--besar">Peony<span>.</span></h1>
        <p className="masuk-sub">Simpan foto, video, dan file kamu.</p>
        <FormMasuk />
        <PasangAplikasi />
      </div>
    </main>
  );
}
