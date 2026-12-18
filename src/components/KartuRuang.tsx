// Banner penyimpanan persis banner status Navo: kartu pink polos, teks kiri + tombol putih, cincin di kanan
// di atas lingkaran putih transparan. Cincin juga dipakai halaman Penyimpanan & Akun.
import Link from "next/link";
import { ukuranTeks } from "@/lib/format";

export function Cincin({ persen, ukuran = 76, tebal = 8, warna = "var(--pink)", jalur = "var(--pink-muda)", children }: {
  persen: number; ukuran?: number; tebal?: number; warna?: string; jalur?: string; children?: React.ReactNode;
}) {
  const r = (ukuran - tebal) / 2, keliling = 2 * Math.PI * r;
  return (
    <span className="cincin" style={{ width: ukuran, height: ukuran }}>
      <svg viewBox={`0 0 ${ukuran} ${ukuran}`} width={ukuran} height={ukuran} aria-hidden="true">
        <circle cx={ukuran / 2} cy={ukuran / 2} r={r} fill="none" stroke={jalur} strokeWidth={tebal} />
        <circle cx={ukuran / 2} cy={ukuran / 2} r={r} fill="none" stroke={warna} strokeWidth={tebal} strokeLinecap="round"
          strokeDasharray={`${(Math.max(persen, 1) / 100) * keliling} ${keliling}`} transform={`rotate(-90 ${ukuran / 2} ${ukuran / 2})`} />
      </svg>
      {children}
    </span>
  );
}

export const teksPersen = (persen: number) => (persen > 0 && persen < 1 ? "<1%" : `${Math.round(persen)}%`);

export default function KartuRuang({ terpakai, kuota }: { terpakai: number; kuota: number }) {
  const persen = Math.min(100, (terpakai / kuota) * 100);
  return (
    <Link href="/bersihkan" className="b-banner">
      <span className="b-banner-teks">
        <small>Penyimpanan kamu</small>
        <b>{ukuranTeks(terpakai)} dari {ukuranTeks(kuota)}</b>
        <small>Sisa {ukuranTeks(Math.max(0, kuota - terpakai))}</small>
        <span className="b-banner-tombol">Kelola</span>
      </span>
      <span className="b-banner-cincin">
        <Cincin persen={persen} ukuran={92} tebal={10} warna="#fff" jalur="rgba(255,255,255,.28)">
          <b>{teksPersen(persen)}</b>
        </Cincin>
      </span>
    </Link>
  );
}
