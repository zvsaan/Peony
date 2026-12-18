// Kartu penyimpanan gaya datar (seperti "Cloud Storage" di contoh): cincin persen + terpakai + tautan kelola.
import Link from "next/link";
import { ukuranTeks } from "@/lib/format";

export function Cincin({ persen, ukuran = 76, tebal = 8 }: { persen: number; ukuran?: number; tebal?: number }) {
  const r = (ukuran - tebal) / 2, keliling = 2 * Math.PI * r;
  const label = persen > 0 && persen < 1 ? "<1%" : `${Math.round(persen)}%`;
  return (
    <span className="cincin" style={{ width: ukuran, height: ukuran }}>
      <svg viewBox={`0 0 ${ukuran} ${ukuran}`} width={ukuran} height={ukuran} aria-hidden="true">
        <circle cx={ukuran / 2} cy={ukuran / 2} r={r} fill="none" stroke="var(--garis)" strokeWidth={tebal} />
        <circle cx={ukuran / 2} cy={ukuran / 2} r={r} fill="none" stroke="var(--pink)" strokeWidth={tebal} strokeLinecap="round"
          strokeDasharray={`${(Math.max(persen, 0.8) / 100) * keliling} ${keliling}`} transform={`rotate(-90 ${ukuran / 2} ${ukuran / 2})`} />
      </svg>
      <b style={{ fontSize: Math.round(ukuran * 0.2) }}>{label}</b>
    </span>
  );
}

export default function KartuRuang({ terpakai, kuota }: { terpakai: number; kuota: number }) {
  const persen = Math.min(100, (terpakai / kuota) * 100);
  return (
    <Link href="/bersihkan" className="kartu-ruang">
      <Cincin persen={persen} />
      <span className="kartu-ruang-teks">
        <small>Penyimpanan terpakai</small>
        <b>{ukuranTeks(terpakai)} dari {ukuranTeks(kuota)}</b>
        <span className="tautan-teks">Kelola penyimpanan</span>
      </span>
    </Link>
  );
}
