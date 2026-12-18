// Berbagi: satu tautan per item ("siapa saja yang punya link": bisa lihat / bisa edit),
// plus bagi langsung ke akun lain (muncul di "Dibagikan ke saya").
import "server-only";
import { randomBytes } from "node:crypto";
import { dbs, penggunaByEmail, type Tautan } from "./db";
import { Galat, wajibPeran, type Pelaku } from "./akses";

export type PeranBagi = "lihat" | "edit";
export type InfoBagi = {
  tautan: { token: string; peran: PeranBagi; kedaluwarsa: number | null } | null;
  orang: { pengguna: number; nama: string; email: string; peran: PeranBagi }[];
  calon: { email: string; nama: string }[];
};

export function infoBagi(item: string, p: Pelaku): InfoBagi {
  const { item: i } = wajibPeran(item, p, "pemilik");
  const t = dbs().prepare("SELECT * FROM tautan WHERE item = ?").get(item) as Tautan | undefined;
  const orang = dbs().prepare("SELECT bagi.pengguna, bagi.peran, pengguna.nama, pengguna.email FROM bagi JOIN pengguna ON pengguna.id = bagi.pengguna WHERE bagi.item = ? ORDER BY pengguna.nama")
    .all(item) as InfoBagi["orang"];
  const calon = (dbs().prepare("SELECT email, nama FROM pengguna WHERE id != ? ORDER BY nama").all(i.pemilik) as InfoBagi["calon"])
    .filter((c) => !orang.some((o) => o.email === c.email));
  return { tautan: t ? { token: t.token, peran: t.peran, kedaluwarsa: t.kedaluwarsa } : null, orang, calon };
}

/** Nyalakan/ubah tautan. peran null = matikan tautan (link lama langsung tidak berlaku).
 *  kedaluwarsa: waktu habis, null = tanpa batas, undefined = biarkan seperti sebelumnya. */
export function aturTautan(item: string, peran: PeranBagi | null, kedaluwarsa: number | null | undefined, p: Pelaku): InfoBagi {
  wajibPeran(item, p, "pemilik");
  const d = dbs();
  if (peran === null) d.prepare("DELETE FROM tautan WHERE item = ?").run(item);
  else {
    if (kedaluwarsa != null && kedaluwarsa <= Date.now()) throw new Galat(400, "Tanggal kedaluwarsa sudah lewat.");
    const ada = d.prepare("SELECT kedaluwarsa FROM tautan WHERE item = ?").get(item) as { kedaluwarsa: number | null } | undefined;
    const berlaku = kedaluwarsa === undefined ? ada?.kedaluwarsa ?? null : kedaluwarsa;
    if (ada) d.prepare("UPDATE tautan SET peran = ?, kedaluwarsa = ? WHERE item = ?").run(peran, berlaku, item);
    else d.prepare("INSERT INTO tautan (token, item, peran, dibuat, kedaluwarsa) VALUES (?, ?, ?, ?, ?)").run(randomBytes(18).toString("base64url"), item, peran, Date.now(), berlaku);
  }
  return infoBagi(item, p);
}

/** Bagikan ke akun lain lewat email; peran null = berhenti membagikan ke orang itu. */
export function aturOrang(item: string, email: string, peran: PeranBagi | null, p: Pelaku): InfoBagi {
  const { item: i } = wajibPeran(item, p, "pemilik");
  const u = penggunaByEmail(email);
  if (!u) throw new Galat(404, "Akun dengan email itu tidak ada.");
  if (u.id === i.pemilik) throw new Galat(400, "Itu akunmu sendiri.");
  if (peran === null) dbs().prepare("DELETE FROM bagi WHERE item = ? AND pengguna = ?").run(item, u.id);
  else dbs().prepare("INSERT INTO bagi (item, pengguna, peran, dibuat) VALUES (?, ?, ?, ?) ON CONFLICT (item, pengguna) DO UPDATE SET peran = excluded.peran").run(item, u.id, peran, Date.now());
  return infoBagi(item, p);
}

/** Semua tautan aktif milik pengguna (untuk halaman Pengaturan). */
export function tautanSaya(pengguna: number) {
  return dbs().prepare(`SELECT tautan.token, tautan.peran, tautan.kedaluwarsa, item.id, item.nama, item.jenis FROM tautan JOIN item ON item.id = tautan.item
    WHERE item.pemilik = ? AND item.dihapus IS NULL ORDER BY tautan.dibuat DESC`).all(pengguna) as
    { token: string; peran: PeranBagi; kedaluwarsa: number | null; id: string; nama: string; jenis: "folder" | "file" }[];
}
