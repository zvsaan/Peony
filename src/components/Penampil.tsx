"use client";
// Penampil file layar penuh: foto, video, audio; jenis lain cukup ikon + unduh. Panah/geser untuk file berikutnya.
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { bolehInline, jenisFile, ukuranTeks } from "@/lib/format";
import { denganToken, type ItemKlien } from "./klien";
import { UbinItem } from "./Item";
import Ikon from "./Ikon";

export default function Penampil({ item, daftar, t, onPilih, onTutup, onMenu, tanpaTutup }: {
  item: ItemKlien; daftar: ItemKlien[]; t?: string | null; onPilih: (i: ItemKlien) => void; onTutup: () => void; onMenu?: () => void;
  /** tamu yang membuka link satu file: tidak ada halaman di belakangnya */
  tanpaTutup?: boolean;
}) {
  const files = daftar.filter((i) => i.jenis === "file");
  const posisi = files.findIndex((i) => i.id === item.id);
  const geser = (arah: number) => { const n = files[posisi + arah]; if (n) onPilih(n); };
  const sentuh = useRef<number | null>(null);

  useEffect(() => {
    const tombol = (e: KeyboardEvent) => {
      if (e.key === "Escape") onTutup();
      if (e.key === "ArrowRight") geser(1);
      if (e.key === "ArrowLeft") geser(-1);
    };
    document.addEventListener("keydown", tombol);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", tombol); document.body.style.overflow = ""; };
  });

  const j = jenisFile(item.mime, item.nama);
  const src = denganToken(`/api/berkas/${item.id}`, t);
  const unduh = denganToken(`/api/berkas/${item.id}?unduh=1`, t);
  const inline = bolehInline(item.mime);

  return createPortal(
    <div className="penampil" role="dialog" aria-modal="true" aria-label={item.nama}
      onTouchStart={(e) => { sentuh.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (sentuh.current === null || j === "video") return;
        const d = e.changedTouches[0].clientX - sentuh.current;
        if (Math.abs(d) > 60) geser(d < 0 ? 1 : -1);
        sentuh.current = null;
      }}>
      <div className="penampil-atas">
        {tanpaTutup ? <span className="penampil-merek">Peony<span>.</span></span>
          : <button type="button" className="tombol-bulat tombol-bulat--gelap" onClick={onTutup} aria-label="Tutup"><Ikon nama="tutup" ukuran={20} /></button>}
        <span className="penampil-judul">
          <b className="potong">{item.nama}</b>
          <small>{ukuranTeks(item.ukuran)}{files.length > 1 ? ` · ${posisi + 1} dari ${files.length}` : ""}</small>
        </span>
        <a className="tombol-bulat tombol-bulat--gelap" href={unduh} download aria-label="Unduh"><Ikon nama="unduh" ukuran={20} /></a>
        {onMenu && <button type="button" className="tombol-bulat tombol-bulat--gelap" onClick={onMenu} aria-label="Menu lainnya"><Ikon nama="titikTegak" ukuran={20} /></button>}
      </div>
      <div className="penampil-isi" key={item.id}>
        {j === "foto" && inline ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={item.nama} />
        ) : j === "video" && inline ? (
          <video src={src} controls playsInline autoPlay preload="metadata" poster={item.thumb ? denganToken(`/api/thumb/${item.id}`, t) : undefined} />
        ) : j === "audio" && inline ? (
          <div className="penampil-lain"><UbinItem item={item} t={t} besar /><audio src={src} controls autoPlay /></div>
        ) : (
          <div className="penampil-lain">
            <UbinItem item={item} t={t} besar />
            <b>{item.nama}</b>
            <p>{inline ? "Buka di tab baru atau unduh untuk melihat isinya." : "Pratinjau belum tersedia untuk jenis file ini."}</p>
            <div className="penampil-tombol">
              {inline && <a className="tombol tombol--lunak" href={src} target="_blank" rel="noopener">Buka</a>}
              <a className="tombol" href={unduh} download>Unduh</a>
            </div>
          </div>
        )}
      </div>
      {posisi > 0 && <button type="button" className="penampil-panah penampil-panah--kiri" onClick={() => geser(-1)} aria-label="Sebelumnya"><Ikon nama="kembali" ukuran={22} /></button>}
      {posisi < files.length - 1 && <button type="button" className="penampil-panah penampil-panah--kanan" onClick={() => geser(1)} aria-label="Berikutnya"><Ikon nama="maju" ukuran={22} /></button>}
    </div>,
    document.body,
  );
}
