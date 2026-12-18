"use client";
// Pilihan tampilan daftar/grid (disimpan di perangkat) + isi folder: folder dulu, lalu file.
//  grid   → kartu putih 2 kolom
//  daftar → satu kartu berisi baris-baris bergaris pemisah (gaya Navo)
import { useSyncExternalStore } from "react";
import type { ItemKlien } from "./klien";
import { BarisItem, KartuFolder, KartuItem } from "./Item";
import Ikon from "./Ikon";

export type Tampilan = "daftar" | "grid";
const KUNCI = "peony:tampilan";
const pendengar = new Set<() => void>();

export function useTampilan(awal: Tampilan = "grid"): [Tampilan, (t: Tampilan) => void] {
  const t = useSyncExternalStore(
    (f) => { pendengar.add(f); return () => { pendengar.delete(f); }; },
    () => (localStorage.getItem(KUNCI) as Tampilan | null) ?? awal,
    () => awal,
  );
  return [t, (v) => { localStorage.setItem(KUNCI, v); pendengar.forEach((f) => f()); }];
}

/** Baris judul seksi: "4 item" di kiri, tombol ganti tampilan di kanan. */
export function BarisTampilan({ judul, nilai, atur }: { judul: React.ReactNode; nilai: Tampilan; atur: (t: Tampilan) => void }) {
  const lain = nilai === "grid" ? "daftar" : "grid";
  return (
    <div className="seksi-kepala">
      <h2 className="judul-seksi">{judul}</h2>
      <button type="button" className="tombol-ikon--kecil" onClick={() => atur(lain)} aria-label={lain === "grid" ? "Tampilan grid" : "Tampilan daftar"}>
        <Ikon nama={lain} ukuran={18} />
      </button>
    </div>
  );
}

export function IsiItem({ items, tampilan, t, onBuka, onMenu }: {
  items: ItemKlien[]; tampilan: Tampilan; t?: string | null; onBuka: (i: ItemKlien) => void; onMenu: (i: ItemKlien) => void;
}) {
  const folder = items.filter((i) => i.jenis === "folder");
  const file = items.filter((i) => i.jenis === "file");
  const urut = [...folder, ...file];
  return tampilan === "grid" ? (
    <>
      {folder.length > 0 && (
        <div className="grid-kartu">
          {folder.map((i) => <KartuFolder key={i.id} item={i} onBuka={() => onBuka(i)} onMenu={() => onMenu(i)} />)}
        </div>
      )}
      {file.length > 0 && (
        <div className="grid-kartu">
          {file.map((i) => <KartuItem key={i.id} item={i} t={t} onBuka={() => onBuka(i)} onMenu={() => onMenu(i)} />)}
        </div>
      )}
    </>
  ) : (
    <ul className="jd-daftar">
      {urut.map((i) => <BarisItem key={i.id} item={i} t={t} onBuka={() => onBuka(i)} onMenu={() => onMenu(i)} />)}
    </ul>
  );
}
