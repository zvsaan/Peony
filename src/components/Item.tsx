"use client";
// Tampilan satu item: ubin ikon/thumbnail, baris file (daftar), kartu folder (grid seperti contoh).
import { jenisFile, ukuranTeks, waktuRelatif } from "@/lib/format";
import { denganToken, useKini, type ItemKlien } from "./klien";
import Ikon from "./Ikon";

/** Warna folder dari namanya, tetap dalam keluarga pink supaya serasi. */
const WARNA = ["#ec5b93", "#f08a5d", "#b05fd6", "#e0679f", "#f2a03d", "#d9467a"];
export const warnaFolder = (nama: string) => WARNA[[...nama].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % WARNA.length];

export function UbinItem({ item, t, besar }: { item: ItemKlien; t?: string | null; besar?: boolean }) {
  if (item.jenis === "folder")
    return <span className={`ubin ${besar ? "ubin--besar" : ""}`} style={{ color: warnaFolder(item.nama) }}><Ikon nama="folder" ukuran={besar ? 30 : 24} /></span>;
  const j = jenisFile(item.mime, item.nama);
  return (
    <span className={`ubin ubin--${j} ${besar ? "ubin--besar" : ""}`}>
      {item.thumb
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={denganToken(`/api/thumb/${item.id}`, t)} alt="" loading="lazy" decoding="async" />
        : <Ikon nama={j} ukuran={besar ? 30 : 24} />}
      {item.thumb && j === "video" && <span className="ubin-putar" aria-hidden="true"><svg viewBox="0 0 24 24" width="12" height="12"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg></span>}
    </span>
  );
}

export function keteranganItem(item: ItemKlien, kini: number | null) {
  const waktu = kini ? waktuRelatif(item.diubah, kini) : "";
  if (item.jenis === "folder") return `${item.isi?.jumlah ?? 0} file · ${ukuranTeks(item.isi?.ukuran ?? 0)}`;
  return [ukuranTeks(item.ukuran), waktu].filter(Boolean).join(" · ");
}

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
            {item.dibagikan && <><span className="titik-pisah" aria-hidden="true">·</span><Ikon nama="orangDua" ukuran={13} className="ikon-sebaris" /><span className="sr">dibagikan</span></>}
          </small>
        </span>
      </button>
      {onMenu && <button type="button" className="baris-menu" onClick={onMenu} aria-label={`Menu ${item.nama}`}><Ikon nama="titikTegak" ukuran={20} /></button>}
    </div>
  );
}

export function KartuFolder({ item, onBuka, onMenu }: { item: ItemKlien; onBuka: () => void; onMenu?: () => void }) {
  const w = warnaFolder(item.nama);
  return (
    <div className="kartu-folder" style={{ "--warna": w } as React.CSSProperties}>
      <span className="kartu-folder-tab" aria-hidden="true" />
      <button type="button" className="kartu-folder-isi" onClick={onBuka}>
        <span className="kartu-folder-ikon"><Ikon nama="folder" ukuran={30} /></span>
        <b className="potong">{item.nama}</b>
        <small>{keteranganItem(item, null)}</small>
      </button>
      {onMenu && <button type="button" className="kartu-folder-menu" onClick={onMenu} aria-label={`Menu ${item.nama}`}><Ikon nama="titik" ukuran={18} /></button>}
    </div>
  );
}

export function Kosong({ ikon, judul, isi, children }: { ikon: React.ComponentProps<typeof Ikon>["nama"]; judul: string; isi?: string; children?: React.ReactNode }) {
  return (
    <div className="kosong">
      <span className="kosong-ikon"><Ikon nama={ikon} ukuran={30} /></span>
      <b>{judul}</b>
      {isi && <p>{isi}</p>}
      {children}
    </div>
  );
}

export function Kerangka({ baris = 3 }: { baris?: number }) {
  return <div className="kerangka" aria-label="Memuat">{Array.from({ length: baris }, (_, i) => <span key={i} />)}</div>;
}
