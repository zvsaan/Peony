import { redirect } from "next/navigation";
import { penggunaSesi } from "@/lib/sesi";
import Penyedia from "@/components/Penyedia";
import NavBawah from "@/components/NavBawah";

export default async function LayoutAplikasi({ children }: { children: React.ReactNode }) {
  const u = await penggunaSesi();
  if (!u) redirect("/masuk");
  if (u.harus_ganti) redirect("/ganti-sandi");
  return (
    <Penyedia saya={{ nama: u.nama, email: u.email }}>
      <main className="aplikasi">{children}</main>
      <NavBawah />
    </Penyedia>
  );
}
