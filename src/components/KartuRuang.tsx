// Kartu "Ruang tersedia" (pink, berlapis seperti contoh). Ketuk → halaman Bersihkan.
import Link from "next/link";
import { ukuranTeks } from "@/lib/format";
import Ikon from "./Ikon";

export default function KartuRuang({ terpakai, kuota }: { terpakai: number; kuota: number }) {
  const persen = Math.min(100, (terpakai / kuota) * 100);
  return (
    <Link href="/bersihkan" className="kartu-ruang">
      <span className="kartu-ruang-pola" aria-hidden="true" />
      <span className="kartu-ruang-ikon" aria-hidden="true">
        <Ikon nama="folder" ukuran={34} />
        <span className="kartu-ruang-lencana"><Ikon nama="unggah" ukuran={12} /></span>
      </span>
      <span className="kartu-ruang-teks">
        <b>Ruang tersedia</b>
        <small>{ukuranTeks(terpakai)} dari {ukuranTeks(kuota)} terpakai</small>
        <span className="bilah bilah--putih" role="progressbar" aria-valuenow={Math.round(persen)} aria-valuemin={0} aria-valuemax={100} aria-label="Penyimpanan terpakai">
          <span style={{ width: `${Math.max(persen, 2)}%` }} />
        </span>
      </span>
    </Link>
  );
}
