"use client";
// Menu bawah persis Navo: 4 menu, garis kecil di atas menu aktif. Tombol + bulat melayang di atasnya
// hanya di Beranda, Folder, dan halaman jenis (mengunggah ke folder yang sedang dibuka).
import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Ikon, { type NamaIkon } from "./Ikon";
import TombolTambah from "./TombolTambah";
import { useFolderAktif, useSaya } from "./Penyedia";
import { hangatkan } from "./klien";

// data tiap menu, diambil lebih dulu saat senggang supaya pindah menu langsung berisi
const DATA_MENU = ["/api/beranda", "/api/folder", "/api/dibagikan", "/api/saya", "/api/tautan"];

const MENU: { href: string; label: string; ikon: NamaIkon; juga?: string[] }[] = [
  { href: "/", label: "Beranda", ikon: "beranda", juga: ["/jenis", "/cari", "/bersihkan"] },
  { href: "/folder", label: "Folder", ikon: "folder" },
  { href: "/dibagikan", label: "Dibagikan", ikon: "orangDua" },
  { href: "/pengaturan", label: "Akun", ikon: "orang", juga: ["/sampah"] },
];

export default function NavBawah() {
  const jalan = usePathname();
  const { aktif } = useFolderAktif();
  const { harusGanti } = useSaya();
  useEffect(() => {
    if (harusGanti) return;
    const jalan = () => hangatkan(DATA_MENU);
    if ("requestIdleCallback" in window) { const id = requestIdleCallback(jalan, { timeout: 2500 }); return () => cancelIdleCallback(id); }
    const t = setTimeout(jalan, 800);
    return () => clearTimeout(t);
  }, [harusGanti]);
  const aktifKah = (m: (typeof MENU)[0]) => (m.href === "/" ? jalan === "/" : jalan.startsWith(m.href)) || !!m.juga?.some((j) => jalan.startsWith(j));
  return (
    <>
      <nav className="nav-bawah" aria-label="Menu utama">
        {MENU.map((m) => (
          <Link key={m.href} href={m.href} prefetch className={aktifKah(m) ? "aktif" : ""} aria-current={aktifKah(m) ? "page" : undefined}>
            <Ikon nama={m.ikon} ukuran={23} />
            <span>{m.label}</span>
          </Link>
        ))}
      </nav>
      {aktif.bisaTambah && (jalan === "/" || jalan.startsWith("/folder") || jalan.startsWith("/jenis")) && <TombolTambah induk={aktif.id} />}
    </>
  );
}
