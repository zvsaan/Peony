"use client";
// Pilihan tampilan daftar/grid (disimpan di perangkat) + isi folder: folder dulu (grid), lalu file.
import { useSyncExternalStore } from "react";
import type { ItemKlien } from "./klien";
import { BarisItem, KartuFile, KartuFolder } from "./Item";
import Ikon from "./Ikon";

export type Tampilan = "daftar" | "grid";
const KUNCI = "peony:tampilan";
const pendengar = new Set<() => void>();

export function useTampilan(awal: Tampilan = "daftar"): [Tampilan, (t: Tampilan) => void] {
  const t = useSyncExternalStore(
    (f) => { pendengar.add(f); return () => { pendengar.delete(f); }; },
    () => (localStorage.getItem(KUNCI) as Tampilan | null) ?? awal,
    () => awal,
  );
  return [t, (v) => { localStorage.setItem(KUNCI, v); pendengar.forEach((f) => f()); }];
}

/** Dua tombol kecil seperti di contoh: daftar | grid. */
export function PilihTampilan({ nilai, atur }: { nilai: Tampilan; atur: (t: Tampilan) => void }) {
  return (
    <div className="pilih-tampilan" role="group" aria-label="Tampilan">
      <button type="button" className={nilai === "daftar" ? "aktif" : ""} aria-pressed={nilai === "daftar"} aria-label="Tampilan daftar" onClick={() => atur("daftar")}><Ikon nama="daftar" ukuran={18} /></button>
      <button type="button" className={nilai === "grid" ? "aktif" : ""} aria-pressed={nilai === "grid"} aria-label="Tampilan grid" onClick={() => atur("grid")}><Ikon nama="grid" ukuran={18} /></button>
    </div>
  );
}

export function IsiItem({ items, tampilan, t, onBuka, onMenu }: {
  items: ItemKlien[]; tampilan: Tampilan; t?: string | null; onBuka: (i: ItemKlien) => void; onMenu: (i: ItemKlien) => void;
}) {
  const folder = items.filter((i) => i.jenis === "folder");
  const file = items.filter((i) => i.jenis === "file");
  return (
    <>
      {folder.length > 0 && (
        <div className="grid-2">
          {folder.map((f) => <KartuFolder key={f.id} item={f} onBuka={() => onBuka(f)} onMenu={() => onMenu(f)} />)}
        </div>
      )}
      {file.length > 0 && (tampilan === "grid" ? (
        <div className="grid-2">
          {file.map((f) => <KartuFile key={f.id} item={f} t={t} onBuka={() => onBuka(f)} onMenu={() => onMenu(f)} />)}
        </div>
      ) : (
        <div className="daftar">
          {file.map((f) => <BarisItem key={f.id} item={f} t={t} onBuka={() => onBuka(f)} onMenu={() => onMenu(f)} />)}
        </div>
      ))}
    </>
  );
}
