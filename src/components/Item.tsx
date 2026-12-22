"use client";
// Tampilan satu item, mengikuti komponen Navo: baris di dalam satu kartu (jd-daftar), dan ubin abu-abu untuk grid (folder & file sama).
// Ikon: folder dua warna, file = ubin warna solid dengan glyph putih (seperti contoh), atau thumbnail.
import { jenisFile, pisahEkstensi, ukuranTeks, waktuRelatif, type JenisFile } from "@/lib/format";
import { denganToken, useKini, type ItemKlien } from "./klien";
import Ikon from "./Ikon";

// warna folder seperti contoh: kuning, hijau, biru, merah (+ ungu, oranye, pink)
const WARNA_FOLDER = ["#f8c13f", "#4cd38b", "#3ba2f4", "#f8615f", "#9b7bf2", "#f7894a", "#ec5b93"];
export const warnaFolder = (nama: string) => WARNA_FOLDER[[...nama].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % WARNA_FOLDER.length];

const WARNA_JENIS: Record<JenisFile, string> = { foto: "#d665d6", video: "#f25c5c", audio: "#4fbf63", dokumen: "#f7894a", lainnya: "#7d8aa5" };
export const warnaJenis = (j: JenisFile) => WARNA_JENIS[j];

/** Folder isi penuh dengan garis putih pendek di tengah (seperti contoh). */
export function IkonFolder({ warna, ukuran = 30 }: { warna: string; ukuran?: number }) {
  return (
    <svg width={ukuran} height={ukuran} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M3 8.5A3.5 3.5 0 0 1 6.5 5h6.1a3 3 0 0 1 2.1.9l1.6 1.6h9.2A3.5 3.5 0 0 1 29 11v12.5a3.5 3.5 0 0 1-3.5 3.5h-19A3.5 3.5 0 0 1 3 23.5z" fill={warna} />
      <path d="M11.5 16h9" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/** Ubin kecil untuk baris: folder di latar warna lembut, file di ubin warna solid (atau thumbnail). */
export function UbinItem({ item, t, besar, srcThumb }: { item: ItemKlien; t?: string | null; besar?: boolean; /** alamat thumbnail lain (panel admin) */ srcThumb?: string }) {
  const kelas = `ubin ${besar ? "ubin--besar" : ""}`;
  if (item.jenis === "folder") {
    const w = warnaFolder(item.nama);
    return <span className={kelas} style={{ background: `color-mix(in srgb, ${w} 14%, #fff)` }}><IkonFolder warna={w} ukuran={besar ? 34 : 26} /></span>;
  }
  const j = jenisFile(item.mime, item.nama);
  return (
    <span className={kelas} style={{ background: WARNA_JENIS[j] }}>
      {item.thumb
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={srcThumb ?? denganToken(`/api/thumb/${item.id}`, t)} alt="" loading="lazy" decoding="async" />
        : <Ikon nama={j} ukuran={besar ? 28 : 20} />}
      {item.thumb && j === "video" && <TandaPutar />}
    </span>
  );
}

const TandaPutar = () => (
  <span className="tanda-putar" aria-hidden="true"><svg viewBox="0 0 24 24" width="11" height="11"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg></span>
);

export function keteranganItem(item: ItemKlien, kini: number | null) {
  if (item.jenis === "folder") return `${item.isi?.jumlah ?? 0} file · ${ukuranTeks(item.isi?.ukuran ?? 0)}`;
  return [ukuranTeks(item.ukuran), kini ? waktuRelatif(item.diubah, kini) : ""].filter(Boolean).join(" · ");
}

/** Satu baris di dalam kartu daftar (<ul className="jd-daftar">). */
export function BarisItem({ item, t, onBuka, onMenu, ket }: { item: ItemKlien; t?: string | null; onBuka: () => void; onMenu?: () => void; ket?: string }) {
  const kini = useKini();
  return (
    <li className="baris">
      <button type="button" className="baris-utama" onClick={onBuka}>
        <UbinItem item={item} t={t} />
        <span className="baris-teks">
          <b>{item.nama}</b>
          <small>
            {ket ?? keteranganItem(item, kini)}
            {item.dibagikan && <> · <Ikon nama="orangDua" ukuran={13} className="ikon-sebaris" /><span className="sr-only">dibagikan</span></>}
          </small>
        </span>
      </button>
      {onMenu && <button type="button" className="baris-menu" onClick={onMenu} aria-label={`Menu ${item.nama}`}><Ikon nama="titik" ukuran={20} /></button>}
    </li>
  );
}

/** Kartu folder seperti contoh: ubin abu-abu muda, ikon folder kiri atas, menu ⋮ kanan atas, nama + jumlah file. */
export function KartuFolder({ item, onBuka, onMenu }: { item: ItemKlien; onBuka: () => void; onMenu?: () => void }) {
  return (
    <div className="kartu-folder">
      <button type="button" className="kartu-folder-buka" onClick={onBuka}>
        <IkonFolder warna={warnaFolder(item.nama)} ukuran={34} />
        <b>{item.nama}</b>
        <small>{item.isi?.jumlah ?? 0} file</small>
      </button>
      {onMenu && <button type="button" className="kartu-folder-menu" onClick={onMenu} aria-label={`Menu ${item.nama}`}><Ikon nama="titikTegak" ukuran={20} /></button>}
    </div>
  );
}

/** Ubin grid untuk file: gambar/ikon di atas, nama (tanpa ekstensi, supaya tidak terpotong jelek) + "JPG · ukuran" + menu ⋮. */
export function KartuItem({ item, t, onBuka, onMenu }: { item: ItemKlien; t?: string | null; onBuka: () => void; onMenu?: () => void }) {
  const folder = item.jenis === "folder";
  const j = folder ? null : jenisFile(item.mime, item.nama);
  const w = folder ? warnaFolder(item.nama) : WARNA_JENIS[j!];
  const [dasar, ext] = folder ? [item.nama, ""] : pisahEkstensi(item.nama);
  return (
    <div className="kartu-item">
      <button type="button" className="kartu-item-buka" onClick={onBuka}>
        <span className="kartu-item-gambar" style={item.thumb ? undefined : { background: `color-mix(in srgb, ${w} 12%, #fff)` }}>
          {folder ? <IkonFolder warna={w} ukuran={56} />
            : item.thumb
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={denganToken(`/api/thumb/${item.id}`, t)} alt="" loading="lazy" decoding="async" />
              : <span className="ubin ubin--besar" style={{ background: w }}><Ikon nama={j!} ukuran={26} /></span>}
          {item.thumb && j === "video" && <TandaPutar />}
        </span>
        <span className="kartu-item-teks">
          <b title={item.nama}>{dasar}</b>
          <small>{folder ? `${item.isi?.jumlah ?? 0} file · ${ukuranTeks(item.isi?.ukuran ?? 0)}` : `${ext ? `${ext.slice(1).toUpperCase()} · ` : ""}${ukuranTeks(item.ukuran)}`}</small>
        </span>
      </button>
      {onMenu && <button type="button" className="kartu-item-menu" onClick={onMenu} aria-label={`Menu ${item.nama}`}><Ikon nama="titikTegak" ukuran={20} /></button>}
    </div>
  );
}

/** Keadaan kosong langsung di latar halaman (gaya Navo): ikon bulat, judul, petunjuk. */
export function Kosong({ ikon, judul, isi, children }: { ikon: React.ComponentProps<typeof Ikon>["nama"]; judul: string; isi?: string; children?: React.ReactNode }) {
  return (
    <div className="kosong">
      <span className="kosong-ikon"><Ikon nama={ikon} ukuran={34} /></span>
      <b>{judul}</b>
      {isi && <p>{isi}</p>}
      {children}
    </div>
  );
}

export function Kerangka({ baris = 3 }: { baris?: number }) {
  return (
    <ul className="jd-daftar kerangka" aria-label="Memuat">
      {Array.from({ length: baris }, (_, i) => <li key={i}><span /><i /></li>)}
    </ul>
  );
}
