"use client";
// Menu bawah: Beranda · Folder · [+] · Bersihkan · Pengaturan.
import Link from "next/link";
import { usePathname } from "next/navigation";
import Ikon, { type NamaIkon } from "./Ikon";
import TombolTambah from "./TombolTambah";
import { useFolderAktif } from "./Penyedia";

const MENU: { href: string; label: string; ikon: NamaIkon }[][] = [
  [{ href: "/", label: "Beranda", ikon: "beranda" }, { href: "/folder", label: "Folder", ikon: "folder" }],
  [{ href: "/bersihkan", label: "Bersihkan", ikon: "bersih" }, { href: "/pengaturan", label: "Pengaturan", ikon: "pengaturan" }],
];

export default function NavBawah() {
  const jalan = usePathname();
  const { aktif } = useFolderAktif();
  const aktifKah = (href: string) => (href === "/" ? jalan === "/" : jalan.startsWith(href));
  const tautan = (m: (typeof MENU)[0][0]) => (
    <Link key={m.href} href={m.href} className={`nav-item ${aktifKah(m.href) ? "aktif" : ""}`} aria-current={aktifKah(m.href) ? "page" : undefined}>
      <Ikon nama={m.ikon} ukuran={24} />
      <span>{m.label}</span>
    </Link>
  );
  return (
    <nav className="nav-bawah" aria-label="Menu utama">
      {MENU[0].map(tautan)}
      <span className="nav-tengah">{aktif.bisaTambah && <TombolTambah induk={aktif.id} />}</span>
      {MENU[1].map(tautan)}
    </nav>
  );
}
