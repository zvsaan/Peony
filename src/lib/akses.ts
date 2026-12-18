// Siapa boleh apa. Pelaku = pengguna yang masuk, atau tamu yang membuka tautan bagikan (token).
// Peran turun ke semua isi folder: tautan/bagi untuk folder X berlaku juga untuk subfolder & file di dalamnya.
import "server-only";
import { dbs, itemById, type Item, type Tautan } from "./db";

export type Peran = "pemilik" | "edit" | "lihat";
export type Pelaku = { pengguna: number; token?: undefined } | { token: string; pengguna?: undefined };

export class Galat extends Error {
  constructor(public status: number, pesan: string) { super(pesan); }
}

const TINGKAT: Record<Peran, number> = { lihat: 1, edit: 2, pemilik: 3 };
export const cukup = (p: Peran | null, minimal: Peran) => !!p && TINGKAT[p] >= TINGKAT[minimal];
const tertinggi = (a: Peran | null, b: Peran | null) => (!a ? b : !b ? a : TINGKAT[a] >= TINGKAT[b] ? a : b);

/** Item itu sendiri lalu induknya sampai ke akar. */
export function rantai(id: string): Item[] {
  return dbs().prepare(`
    WITH RECURSIVE r(id, d) AS (SELECT ?, 0 UNION ALL SELECT i.induk, r.d + 1 FROM item i JOIN r ON i.id = r.id WHERE i.induk IS NOT NULL AND r.d < 100)
    SELECT item.* FROM r JOIN item ON item.id = r.id ORDER BY r.d`).all(id) as Item[];
}

export const diSampah = (r: Item[]) => r.some((i) => i.dihapus !== null);

/** Tautan yang masih berlaku (belum kedaluwarsa, itemnya tidak di sampah). */
export function tautanBerlaku(token: string, kini = Date.now()): Tautan | null {
  if (!/^[\w-]{10,64}$/.test(token)) return null;
  const t = dbs().prepare("SELECT * FROM tautan WHERE token = ?").get(token) as Tautan | undefined;
  if (!t || (t.kedaluwarsa !== null && t.kedaluwarsa <= kini)) return null;
  if (diSampah(rantai(t.item))) return null;
  return t;
}

/** Peran pelaku atas item. Item di sampah hanya bisa dibuka pemiliknya; item yang belum selesai diunggah tidak terlihat. */
export function peranAtas(id: string, p: Pelaku): Peran | null {
  const r = rantai(id);
  const item = r[0];
  if (!item) return null;
  if (p.pengguna !== undefined) {
    if (item.pemilik === p.pengguna) return "pemilik";
    if (diSampah(r) || !item.siap) return null;
    const ids = r.map((i) => i.id);
    const baris = dbs().prepare(`SELECT peran FROM bagi WHERE pengguna = ? AND item IN (${ids.map(() => "?").join(",")})`)
      .all(p.pengguna, ...ids) as { peran: Peran }[];
    return baris.reduce<Peran | null>((a, b) => tertinggi(a, b.peran), null);
  }
  const t = tautanBerlaku(p.token);
  if (!t || diSampah(r) || !item.siap) return null;
  return r.some((i) => i.id === t.item) ? t.peran : null;
}

/** Lempar 404 kalau tidak boleh melihat (jangan bocorkan bahwa item itu ada), 403 kalau bisa lihat tapi kurang hak. */
export function wajibPeran(id: string, p: Pelaku, minimal: Peran): { item: Item; peran: Peran } {
  const peran = peranAtas(id, p);
  if (!peran) throw new Galat(404, "File atau folder tidak ditemukan.");
  if (!cukup(peran, minimal)) throw new Galat(403, minimal === "pemilik" ? "Hanya pemilik yang bisa melakukan ini." : "Kamu hanya bisa melihat.");
  return { item: itemById(id)!, peran };
}
