"use client";
// Tampilan satu item, gaya datar: ikon folder berwarna, ubin file abu-abu terang, tanpa bayangan.
import { jenisFile, ukuranTeks, waktuRelatif, type JenisFile } from "@/lib/format";
import { denganToken, useKini, type ItemKlien } from "./klien";
import Ikon from "./Ikon";

/** Warna folder dari namanya (seperti contoh: kuning, hijau, biru, merah, oranye, pink, ungu). */
const WARNA = ["#f5b82e", "#3fbf7f", "#3d9bf0", "#f0615f", "#f28a3a", "#ec5b93", "#8b6cf0"];
export const warnaFolder = (nama: string) => WARNA[[...nama].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % WARNA.length];

/** Ikon folder isi penuh dengan garis putih kecil, seperti di contoh. */
export function IkonFolder({ warna, ukuran = 30 }: { warna: string; ukuran?: number }) {
  return (
    <svg width={ukuran} height={ukuran} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M3 8.5A3.5 3.5 0 0 1 6.5 5h6.1a3 3 0 0 1 2.1.9l1.6 1.6h9.2A3.5 3.5 0 0 1 29 11v12.5a3.5 3.5 0 0 1-3.5 3.5h-19A3.5 3.5 0 0 1 3 23.5z" fill={warna} />
      <path d="M11 15.5h10" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

const WARNA_JENIS: Record<JenisFile, string> = { foto: "#ec5b93", video: "#8b6cf0", audio: "#3fbf7f", dokumen: "#3d9bf0", lainnya: "#8a8494" };
export const warnaJenis = (j: JenisFile) => WARNA_JENIS[j];

export function UbinItem({ item, t, besar }: { item: ItemKlien; t?: string | null; besar?: boolean }) {
  const kelas = `ubin ${besar ? "ubin--besar" : ""}`;
  if (item.jenis === "folder") return <span className={kelas}><IkonFolder warna={warnaFolder(item.nama)} ukuran={besar ? 34 : 28} /></span>;
  const j = jenisFile(item.mime, item.nama);
  return (
    <span className={kelas} style={{ color: WARNA_JENIS[j] }}>
      {item.thumb
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={denganToken(`/api/thumb/${item.id}`, t)} alt="" loading="lazy" decoding="async" />
        : <Ikon nama={j} ukuran={besar ? 28 : 22} />}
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

/** Baris daftar: ubin, nama, keterangan, tombol menu. */
export function BarisItem({ item, t, onBuka, onMenu, ket }: { item: ItemKlien; t?: string | null; onBuka: () => void; onMenu?: () => void; ket?: string }) {
  const kini = useKini();
  return (
    <div className="baris">
      <button type="button" className="baris-utama" onClick={onBuka}>
        <UbinItem item={item} t={t} />
        <span className="baris-teks">
          <b className="potong">{item.nama}</b>
          <small className="potong">
            {ket ?? keteranganItem(item, kini)}
            {item.dibagikan && <> · <Ikon nama="orangDua" ukuran={13} className="ikon-sebaris" /><span className="sr">dibagikan</span></>}
          </small>
        </span>
      </button>
      {onMenu && <button type="button" className="tombol-ikon tombol-ikon--redup" onClick={onMenu} aria-label={`Menu ${item.nama}`}><Ikon nama="titikTegak" ukuran={20} /></button>}
    </div>
  );
}

/** Kartu folder (grid 2 kolom): ikon kiri atas, menu kanan atas, nama, jumlah isi. */
export function KartuFolder({ item, onBuka, onMenu }: { item: ItemKlien; onBuka: () => void; onMenu?: () => void }) {
  return (
    <div className="kartu-folder">
      <button type="button" className="kartu-folder-isi" onClick={onBuka}>
        <IkonFolder warna={warnaFolder(item.nama)} ukuran={34} />
        <b className="potong">{item.nama}</b>
        <small className="potong">{keteranganItem(item, null)}</small>
      </button>
      {onMenu && <button type="button" className="tombol-ikon tombol-ikon--redup kartu-folder-menu" onClick={onMenu} aria-label={`Menu ${item.nama}`}><Ikon nama="titikTegak" ukuran={18} /></button>}
    </div>
  );
}

/** Ubin file di tampilan grid: pratinjau persegi + nama. */
export function KartuFile({ item, t, onBuka, onMenu }: { item: ItemKlien; t?: string | null; onBuka: () => void; onMenu?: () => void }) {
  const j = jenisFile(item.mime, item.nama);
  return (
    <div className="kartu-file">
      <button type="button" className="kartu-file-isi" onClick={onBuka}>
        <span className="kartu-file-pratinjau" style={{ color: WARNA_JENIS[j] }}>
          {item.thumb
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={denganToken(`/api/thumb/${item.id}`, t)} alt="" loading="lazy" decoding="async" />
            : <Ikon nama={j} ukuran={30} />}
          {item.thumb && j === "video" && <TandaPutar />}
        </span>
        <b className="potong">{item.nama}</b>
      </button>
      {onMenu && <button type="button" className="tombol-ikon tombol-ikon--redup kartu-file-menu" onClick={onMenu} aria-label={`Menu ${item.nama}`}><Ikon nama="titikTegak" ukuran={18} /></button>}
    </div>
  );
}

export function Kosong({ ikon, judul, isi, children }: { ikon: React.ComponentProps<typeof Ikon>["nama"]; judul: string; isi?: string; children?: React.ReactNode }) {
  return (
    <div className="kosong">
      <span className="kosong-ikon"><Ikon nama={ikon} ukuran={28} /></span>
      <b>{judul}</b>
      {isi && <p>{isi}</p>}
      {children}
    </div>
  );
}

export function Kerangka({ baris = 3 }: { baris?: number }) {
  return <div className="kerangka" aria-label="Memuat">{Array.from({ length: baris }, (_, i) => <span key={i} />)}</div>;
}
