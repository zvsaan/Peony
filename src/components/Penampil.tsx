"use client";
// Penampil file layar penuh (gaya galeri):
//  atas   : tombol tutup bulat + nama & posisi
//  tengah : foto (ketuk = sembunyikan bar), video dengan pemutar sendiri, audio/lainnya dalam kartu
//  bawah  : deretan thumbnail untuk pindah file + bar aksi (Bagikan · Unduh · Hapus · Lainnya)
// Geser kiri/kanan atau tombol panah keyboard untuk file berikutnya; panah di layar hanya di perangkat ber-mouse.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { bolehInline, jenisFile, ukuranTeks } from "@/lib/format";
import { denganToken, type ItemKlien } from "./klien";
import { UbinItem, warnaJenis } from "./Item";
import Ikon from "./Ikon";

const SEKITAR = 30;

export default function Penampil({ item, daftar, t, onPilih, onTutup, onMenu, aksi, tanpaTutup }: {
  item: ItemKlien; daftar: ItemKlien[]; t?: string | null; onPilih: (i: ItemKlien) => void; onTutup: () => void; onMenu?: () => void;
  /** aksi cepat di bar bawah, hanya yang boleh untuk peran ini */
  aksi?: { bagikan?: () => void; hapus?: () => void };
  /** tamu yang membuka link satu file: tidak ada halaman di belakangnya */
  tanpaTutup?: boolean;
}) {
  const files = daftar.filter((i) => i.jenis === "file");
  const posisi = files.findIndex((i) => i.id === item.id);
  const geser = (arah: number) => { const n = files[posisi + arah]; if (n) onPilih(n); };
  const sentuh = useRef<{ x: number; y: number } | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [ui, aturUi] = useState(true);

  useEffect(() => {
    const tombol = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !tanpaTutup) onTutup();
      if (e.key === "ArrowRight") geser(1);
      if (e.key === "ArrowLeft") geser(-1);
    };
    document.addEventListener("keydown", tombol);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", tombol); document.body.style.overflow = ""; };
  });

  // thumbnail yang aktif selalu kelihatan di deretan bawah
  useEffect(() => {
    strip.current?.querySelector(".aktif")?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [item.id]);

  // foto sebelum & sesudahnya dimuat diam-diam supaya geser terasa langsung
  useEffect(() => {
    for (const f of [files[posisi - 1], files[posisi + 1]]) {
      if (f?.pratinjau) new Image().src = denganToken(`/api/pratinjau/${f.id}`, t);
    }
  }, [files, posisi, t]);

  const j = jenisFile(item.mime, item.nama);
  const src = denganToken(`/api/berkas/${item.id}`, t);
  // foto memakai pratinjau ~1600px kalau ada (file asli bisa 3–8 MB); Unduh tetap file asli
  const srcFoto = item.pratinjau ? denganToken(`/api/pratinjau/${item.id}`, t) : src;
  const unduh = denganToken(`/api/berkas/${item.id}?unduh=1`, t);
  const inline = bolehInline(item.mime);
  const poster = item.thumb ? denganToken(`/api/thumb/${item.id}`, t) : undefined;

  return createPortal(
    <div className={`penampil ${ui ? "" : "penampil--polos"}`} role="dialog" aria-modal="true" aria-label={item.nama}>
      <header className="penampil-atas">
        {tanpaTutup ? <span className="penampil-merek">Peony<span>.</span></span>
          : <button type="button" className="penampil-bulat" onClick={onTutup} aria-label="Tutup"><Ikon nama="tutup" ukuran={20} /></button>}
        <span className="penampil-judul">
          <b>{item.nama}</b>
          <small>{files.length > 1 ? `${posisi + 1} dari ${files.length} · ` : ""}{ukuranTeks(item.ukuran)}</small>
        </span>
      </header>

      <div className="penampil-panggung" key={item.id}
        onTouchStart={(e) => { sentuh.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
        onTouchEnd={(e) => {
          const s = sentuh.current; sentuh.current = null;
          if (!s || (e.target as HTMLElement).closest(".pemutar-kontrol")) return;
          const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) geser(dx < 0 ? 1 : -1);
        }}>
        {j === "foto" && inline ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="penampil-foto" src={srcFoto} alt={item.nama} onClick={() => aturUi(!ui)} />
        ) : j === "video" && inline ? (
          <PemutarVideo src={src} poster={poster} />
        ) : (
          <div className="penampil-kartu">
            <span className="penampil-kartu-ikon" style={{ background: warnaJenis(j) }}><Ikon nama={j} ukuran={44} /></span>
            <b>{item.nama}</b>
            <small>{ukuranTeks(item.ukuran)}</small>
            {j === "audio" && inline ? <audio src={src} controls autoPlay /> : (
              <>
                <p>{inline ? "Buka di tab baru atau unduh untuk melihat isinya." : "Pratinjau belum tersedia untuk jenis file ini."}</p>
                <div className="penampil-kartu-tombol">
                  {inline && <a className="tombol tombol--gelap" href={src} target="_blank" rel="noopener">Buka</a>}
                  <a className="tombol" href={unduh} download>Unduh</a>
                </div>
              </>
            )}
          </div>
        )}
        {posisi > 0 && <button type="button" className="penampil-panah penampil-panah--kiri" onClick={() => geser(-1)} aria-label="Sebelumnya"><Ikon nama="kembali" ukuran={22} /></button>}
        {posisi < files.length - 1 && <button type="button" className="penampil-panah penampil-panah--kanan" onClick={() => geser(1)} aria-label="Berikutnya"><Ikon nama="maju" ukuran={22} /></button>}
      </div>

      <footer className="penampil-bawah">
        {files.length > 1 && (
          <div className="penampil-strip" ref={strip}>
            {/* hanya thumbnail di sekitar foto aktif: folder ribuan foto tidak membuat ribuan tombol */}
            {files.slice(Math.max(0, posisi - SEKITAR), posisi + SEKITAR + 1).map((f) => (
              <button key={f.id} type="button" className={f.id === item.id ? "aktif" : ""} onClick={() => onPilih(f)} aria-label={f.nama} aria-current={f.id === item.id}>
                <UbinItem item={f} t={t} />
              </button>
            ))}
          </div>
        )}
        <nav className="penampil-aksi" aria-label="Aksi file">
          {aksi?.bagikan && <button type="button" onClick={aksi.bagikan}><Ikon nama="bagikan" ukuran={22} /><span>Bagikan</span></button>}
          <a href={unduh} download><Ikon nama="unduh" ukuran={22} /><span>Unduh</span></a>
          {aksi?.hapus && <button type="button" onClick={aksi.hapus}><Ikon nama="sampah" ukuran={22} /><span>Hapus</span></button>}
          {onMenu && <button type="button" onClick={onMenu}><Ikon nama="titik" ukuran={22} /><span>Lainnya</span></button>}
        </nav>
      </footer>
    </div>,
    document.body,
  );
}

const menit = (d: number) => `${Math.floor(d / 60)}:${String(Math.floor(d % 60)).padStart(2, "0")}`;

/** Pemutar video sendiri: ketuk = putar/jeda, tombol putar besar saat berhenti, bar kontrol di bawah. */
function PemutarVideo({ src, poster }: { src: string; poster?: string }) {
  const v = useRef<HTMLVideoElement>(null);
  const [main, aturMain] = useState(false);
  const [waktu, aturWaktu] = useState(0);
  const [durasi, aturDurasi] = useState(0);
  const [bisu, aturBisu] = useState(false);

  const putar = () => { const el = v.current; if (!el) return; if (el.paused) el.play().catch(() => aturMain(false)); else el.pause(); };
  const ukur = () => {
    const el = v.current; if (!el) return;
    const d = Number.isFinite(el.duration) ? el.duration : el.seekable.length ? el.seekable.end(el.seekable.length - 1) : 0;
    if (d > 0) aturDurasi(d);
  };
  const layarPenuh = () => {
    const el = v.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    const wadah = el?.parentElement;
    if (wadah?.requestFullscreen) wadah.requestFullscreen().catch(() => el?.webkitEnterFullscreen?.());
    else el?.webkitEnterFullscreen?.();
  };

  return (
    <div className={`pemutar ${main ? "pemutar--main" : ""}`} onClick={putar}>
      <video ref={v} src={src} poster={poster} playsInline autoPlay preload="metadata"
        onPlay={() => aturMain(true)} onPause={() => aturMain(false)} onEnded={() => aturMain(false)}
        onLoadedMetadata={ukur} onDurationChange={ukur} onVolumeChange={(e) => aturBisu(e.currentTarget.muted)}
        onTimeUpdate={(e) => { aturWaktu(e.currentTarget.currentTime); if (!durasi) ukur(); }} />
      {!main && <span className="pemutar-besar" aria-hidden="true"><Ikon nama="putar" ukuran={34} /></span>}
      <div className="pemutar-kontrol" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={putar} aria-label={main ? "Jeda" : "Putar"}><Ikon nama={main ? "jeda" : "putar"} ukuran={20} /></button>
        <span className="pemutar-waktu">{menit(waktu)}</span>
        <input type="range" min={0} max={durasi || 1} step={0.01} value={Math.min(waktu, durasi || 1)} aria-label="Posisi video"
          onChange={(e) => { const el = v.current; if (!el) return; el.currentTime = Number(e.target.value); aturWaktu(el.currentTime); }} />
        <span className="pemutar-waktu">{durasi ? menit(durasi) : "–:––"}</span>
        <button type="button" onClick={() => { if (v.current) v.current.muted = !v.current.muted; }} aria-label={bisu ? "Nyalakan suara" : "Matikan suara"}>
          <Ikon nama={bisu ? "bisu" : "suara"} ukuran={20} />
        </button>
        <button type="button" onClick={layarPenuh} aria-label="Layar penuh"><Ikon nama="layarPenuh" ukuran={20} /></button>
      </div>
    </div>
  );
}
