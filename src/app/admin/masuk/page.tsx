import { redirect } from "next/navigation";
import { adminSesi } from "@/lib/sesi";
import FormMasukAdmin from "./FormMasukAdmin";

export const metadata = { title: "Admin · Peony" };

export default async function HalamanMasukAdmin() {
  if (await adminSesi()) redirect("/admin");
  return (
    <main className="layar-masuk">
      <div className="masuk-kartu">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="masuk-logo" src="/logo-peony.svg" alt="" width={72} height={72} />
        <h1 className="logo logo--besar">Peony<span>.</span></h1>
        <p className="masuk-sub">Panel admin</p>
        <FormMasukAdmin />
      </div>
    </main>
  );
}
