"use client";
// Kerangka panel admin: sidebar tetap di layar lebar, jadi menu geser (dari kiri) di HP.
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Ikon, { type NamaIkon } from "@/components/Ikon";
import { PenyediaToast } from "@/components/Lembar";
import { api } from "@/components/klien";

const MENU: { href: string; label: string; ikon: NamaIkon }[] = [
  { href: "/admin", label: "Ringkasan", ikon: "beranda" },
  { href: "/admin/pengguna", label: "Akun", ikon: "orangDua" },
  { href: "/admin/file", label: "File & folder", ikon: "folder" },
  { href: "/admin/bagi", label: "Berbagi", ikon: "bagikan" },
  { href: "/admin/tautan", label: "Link", ikon: "tautan" },
  { href: "/admin/keamanan", label: "Admin & keamanan", ikon: "gembok" },
];

export default function Rangka({ nama, email, children }: { nama: string; email: string; children: React.ReactNode }) {
  const jalur = usePathname();
  const router = useRouter();
  const [buka, aturBuka] = useState(false);
  const aktif = (href: string) => (href === "/admin" ? jalur === "/admin" : jalur.startsWith(href));

  // pindah halaman = menu geser tertutup
  const [jalurTerakhir, aturJalurTerakhir] = useState(jalur);
  if (jalur !== jalurTerakhir) { aturJalurTerakhir(jalur); aturBuka(false); }
  useEffect(() => {
    if (!buka) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") aturBuka(false); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [buka]);

  return (
    <PenyediaToast>
      <div className={`admin ${buka ? "admin--buka" : ""}`}>
        <header className="admin-atas">
          <button type="button" className="tombol-bulat" onClick={() => aturBuka(true)} aria-label="Buka menu" aria-expanded={buka}>
            <Ikon nama="menu" ukuran={22} />
          </button>
          <b className="logo">Peony<span>.</span> <small>admin</small></b>
          <span className="kepala-kosong" />
        </header>
        <div className="admin-latar" onClick={() => aturBuka(false)} aria-hidden="true" />
        <nav className="admin-samping" aria-label="Menu admin">
          <div className="admin-merek">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-peony.svg" alt="" width={36} height={36} />
            <span className="baris-teks"><b className="logo">Peony<span>.</span></b><small>Panel admin</small></span>
          </div>
          <ul className="admin-nav">
            {MENU.map((m) => (
              <li key={m.href}>
                <Link href={m.href} className={aktif(m.href) ? "aktif" : ""} aria-current={aktif(m.href) ? "page" : undefined} prefetch>
                  <span className="menu-ikon"><Ikon nama={m.ikon} ukuran={19} /></span>{m.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="admin-saya">
            <span className="avatar">{nama[0]}</span>
            <span className="baris-teks"><b>{nama}</b><small>{email}</small></span>
            <button type="button" className="tombol-ikon" aria-label="Keluar" onClick={async () => {
              await api("/api/admin/keluar", { metode: "POST" }).catch(() => null);
              router.replace("/admin/masuk"); router.refresh();
            }}><Ikon nama="keluar" ukuran={20} /></button>
          </div>
        </nav>
        <main className="admin-utama">{children}</main>
      </div>
    </PenyediaToast>
  );
}
