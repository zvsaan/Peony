"use client";
// Lembar bawah (bottom sheet), dialog isian/konfirmasi, dan toast. Esc / ketuk latar = tutup.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Ikon from "./Ikon";
import { pisahEkstensi } from "@/lib/format";

export function Lembar({ buka, onTutup, judul, children, lebar, judulTersembunyi }: {
  buka: boolean; onTutup: () => void; judul?: string; children: React.ReactNode; lebar?: boolean;
  /** judul hanya untuk pembaca layar (isi lembar sudah menampilkan namanya) */
  judulTersembunyi?: boolean;
}) {
  const kotak = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!buka) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onTutup(); };
    document.addEventListener("keydown", esc);
    const sebelum = document.activeElement as HTMLElement | null;
    kotak.current?.focus();
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; sebelum?.focus?.(); };
  }, [buka, onTutup]);
  if (!buka) return null;
  // portal ke body: lapisan fixed tidak ikut terkurung di dalam halaman yang sedang beranimasi
  return createPortal(
    <div className="lembar-latar" onClick={onTutup}>
      <div ref={kotak} className={`lembar ${lebar ? "lembar--lebar" : ""}`} role="dialog" aria-modal="true" aria-label={judul} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <span className="lembar-pegangan" aria-hidden="true" />
        {judul && !judulTersembunyi && <h2 className="lembar-judul">{judul}</h2>}
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function TombolLembar({ ikon, label, onClick, bahaya, ket }: { ikon: React.ComponentProps<typeof Ikon>["nama"]; label: string; onClick: () => void; bahaya?: boolean; ket?: string }) {
  return (
    <button type="button" className={`lembar-tombol ${bahaya ? "lembar-tombol--bahaya" : ""}`} onClick={onClick}>
      <span className="lembar-tombol-ikon"><Ikon nama={ikon} ukuran={20} /></span>
      <span className="lembar-tombol-teks"><b>{label}</b>{ket && <small>{ket}</small>}</span>
    </button>
  );
}

/** Dialog isi nama (folder baru / ganti nama). Nama file: bagian sebelum ekstensi yang terpilih. */
export function DialogNama({ buka, judul, awal = "", tombol, onTutup, onSimpan }: {
  buka: boolean; judul: string; awal?: string; tombol: string; onTutup: () => void; onSimpan: (nama: string) => Promise<void>;
}) {
  const [nilai, aturNilai] = useState(awal);
  const [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState("");
  const isian = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!buka) return;
    const t = setTimeout(() => {
      aturNilai(awal); aturGalat("");
      const el = isian.current;
      if (el) { el.value = awal; el.focus(); el.setSelectionRange(0, pisahEkstensi(awal)[0].length); }
    }, 30);
    return () => clearTimeout(t);
  }, [buka, awal]);
  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nilai.trim()) return;
    aturSibuk(true); aturGalat("");
    try { await onSimpan(nilai); onTutup(); } catch (x) { aturGalat(x instanceof Error ? x.message : "Gagal."); } finally { aturSibuk(false); }
  };
  return (
    <Lembar buka={buka} onTutup={onTutup} judul={judul}>
      <form className="dialog-form" onSubmit={simpan}>
        <input ref={isian} className="isian" defaultValue={awal} onChange={(e) => aturNilai(e.target.value)} maxLength={150} aria-label={judul} enterKeyHint="done" />
        {galat && <p className="pesan-galat">{galat}</p>}
        <div className="dialog-aksi">
          <button type="button" className="tombol tombol--lunak" onClick={onTutup}>Batal</button>
          <button type="submit" className="tombol" disabled={sibuk || !nilai.trim()}>{sibuk ? "Menyimpan…" : tombol}</button>
        </div>
      </form>
    </Lembar>
  );
}

export function DialogYakin({ buka, judul, isi, tombol, onTutup, onYa }: { buka: boolean; judul: string; isi: string; tombol: string; onTutup: () => void; onYa: () => Promise<void> }) {
  const [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState("");
  return (
    <Lembar buka={buka} onTutup={onTutup} judul={judul}>
      <p className="dialog-isi">{isi}</p>
      {galat && <p className="pesan-galat">{galat}</p>}
      <div className="dialog-aksi">
        <button type="button" className="tombol tombol--lunak" onClick={onTutup}>Batal</button>
        <button type="button" className="tombol tombol--bahaya" disabled={sibuk} onClick={async () => {
          aturSibuk(true); aturGalat("");
          try { await onYa(); onTutup(); } catch (x) { aturGalat(x instanceof Error ? x.message : "Gagal."); } finally { aturSibuk(false); }
        }}>{sibuk ? "Memproses…" : tombol}</button>
      </div>
    </Lembar>
  );
}

const CtxToast = createContext<(pesan: string) => void>(() => {});
export const useToast = () => useContext(CtxToast);

export function PenyediaToast({ children }: { children: React.ReactNode }) {
  const [pesan, aturPesan] = useState<{ teks: string; n: number } | null>(null);
  const tampil = useCallback((teks: string) => aturPesan((p) => ({ teks, n: (p?.n ?? 0) + 1 })), []);
  useEffect(() => {
    if (!pesan) return;
    const t = setTimeout(() => aturPesan(null), 2800);
    return () => clearTimeout(t);
  }, [pesan]);
  return (
    <CtxToast.Provider value={tampil}>
      {children}
      <div className="toast-tempat" aria-live="polite">{pesan && <div key={pesan.n} className="toast">{pesan.teks}</div>}</div>
    </CtxToast.Provider>
  );
}
