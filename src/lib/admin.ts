// Panel admin: akses penuh ke semua akun, file, berbagi, dan link (melewati aturan peran biasa).
// Operasi file memakai fungsi Drive yang sama dengan pelaku = pemilik item, jadi aturan data (nama rapi,
// tidak pindah ke dalam dirinya sendiri, file ikut terhapus dari disk) tetap terjaga.
import "server-only";
import { randomBytes } from "node:crypto";
import { adminByEmail, dbs, itemById, KUOTA_AWAL, penggunaByEmail, penggunaById, transaksi, GB, type Admin, type Item, type Pengguna } from "./db";
import { Galat, diSampah, rantai, type Pelaku } from "./akses";
import { hapusBaris, keKlien, lupakanNamaPemilik, terpakai, turunan, type ItemKlien } from "./drive";
import { cekSandiBaru, hashSandi } from "./sandi";
import { sisaDisk } from "./unggah";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const KUOTA_MAKS = 1024 * GB;

/** Password sementara yang mudah dibaca/diketik (tanpa huruf mirip seperti l/1/O/0). */
export function sandiAcak(): string {
  const huruf = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return [...randomBytes(12)].map((b) => huruf[b % huruf.length]).join("");
}

// ---------- akun pengguna ----------

export type BarisPengguna = {
  id: number; email: string; nama: string; kuota: number; terpakai: number; jumlahFile: number; sampah: number;
  harusGanti: boolean; dibuat: number;
};

function barisPengguna(u: Pengguna): BarisPengguna {
  const r = dbs().prepare(`SELECT COUNT(*) AS n, COALESCE(SUM(CASE WHEN dihapus IS NOT NULL THEN ukuran ELSE 0 END), 0) AS sampah
    FROM item WHERE pemilik = ? AND jenis = 'file' AND siap = 1`).get(u.id) as { n: number; sampah: number };
  return {
    id: u.id, email: u.email, nama: u.nama, kuota: u.kuota, terpakai: terpakai(u.id), jumlahFile: r.n, sampah: r.sampah,
    harusGanti: !!u.harus_ganti, dibuat: u.dibuat,
  };
}

export function daftarPengguna(): BarisPengguna[] {
  return (dbs().prepare("SELECT * FROM pengguna ORDER BY nama COLLATE NOCASE").all() as Pengguna[]).map(barisPengguna);
}

function wajibPengguna(id: number): Pengguna {
  const u = penggunaById(id);
  if (!u) throw new Galat(404, "Akun tidak ditemukan.");
  return u;
}

function cekEmail(email: string, kecuali?: number) {
  const e = email.trim();
  if (!EMAIL.test(e) || e.length > 200) throw new Galat(400, "Email tidak valid.");
  const ada = penggunaByEmail(e);
  if (ada && ada.id !== kecuali) throw new Galat(409, "Email itu sudah dipakai akun lain.");
  return e;
}

function cekNama(nama: string) {
  const n = nama.trim().replace(/\s+/g, " ");
  if (!n || n.length > 60) throw new Galat(400, "Nama harus 1–60 karakter.");
  return n;
}

function cekKuota(kuota: number) {
  if (!Number.isFinite(kuota) || kuota < 0 || kuota > KUOTA_MAKS) throw new Galat(400, "Kuota tidak valid.");
  return Math.round(kuota);
}

/** Buat akun baru. Password kosong = dibuatkan acak. Akun baru selalu wajib ganti password saat pertama masuk. */
export function buatPengguna(m: { email: string; nama: string; kuota?: number; sandi?: string }): { pengguna: BarisPengguna; sandi: string } {
  const email = cekEmail(m.email), nama = cekNama(m.nama), kuota = cekKuota(m.kuota ?? KUOTA_AWAL);
  const sandi = m.sandi?.length ? m.sandi : sandiAcak();
  if (m.sandi?.length && m.sandi.length < 8) throw new Galat(400, "Password minimal 8 karakter.");
  const r = dbs().prepare("INSERT INTO pengguna (email, nama, hash, harus_ganti, kuota, dibuat) VALUES (?, ?, ?, 1, ?, ?)")
    .run(email, nama, hashSandi(sandi), kuota, Date.now());
  return { pengguna: barisPengguna(penggunaById(Number(r.lastInsertRowid))!), sandi };
}

export function ubahPengguna(id: number, m: { email?: string; nama?: string; kuota?: number }): BarisPengguna {
  const u = wajibPengguna(id);
  const email = m.email !== undefined ? cekEmail(m.email, id) : u.email;
  const nama = m.nama !== undefined ? cekNama(m.nama) : u.nama;
  const kuota = m.kuota !== undefined ? cekKuota(m.kuota) : u.kuota;
  dbs().prepare("UPDATE pengguna SET email = ?, nama = ?, kuota = ? WHERE id = ?").run(email, nama, kuota, id);
  lupakanNamaPemilik();
  return barisPengguna(penggunaById(id)!);
}

/** Atur password baru (kosong = acak). Semua perangkat akun itu keluar dan wajib ganti password saat masuk lagi. */
export function resetSandiPengguna(id: number, sandi?: string): string {
  wajibPengguna(id);
  const baru = sandi?.length ? sandi : sandiAcak();
  if (sandi?.length && sandi.length < 8) throw new Galat(400, "Password minimal 8 karakter.");
  dbs().prepare("UPDATE pengguna SET hash = ?, harus_ganti = 1, versi_sesi = versi_sesi + 1 WHERE id = ?").run(hashSandi(baru), id);
  return baru;
}

/** Keluarkan akun dari semua perangkat. */
export function keluarkanPengguna(id: number) {
  wajibPengguna(id);
  dbs().prepare("UPDATE pengguna SET versi_sesi = versi_sesi + 1 WHERE id = ?").run(id);
}

/** Hapus akun beserta SEMUA file & folder miliknya (dari disk juga), berbagi ke/dari akun itu, dan link-nya. */
export function hapusPengguna(id: number): { file: number } {
  wajibPengguna(id);
  const d = dbs();
  // item paling atas milik akun ini; turunan() mengurutkan anak dulu baru induk
  const atas = d.prepare(`SELECT i.* FROM item i LEFT JOIN item p ON p.id = i.induk WHERE i.pemilik = ? AND (i.induk IS NULL OR p.pemilik != i.pemilik)`).all(id) as Item[];
  const semua = new Map<string, Item>();
  for (const a of atas) for (const t of turunan(a.id)) semua.set(t.id, t);
  // sisa yang tidak terjangkau dari atas (seharusnya tidak ada) tetap ikut dihapus
  for (const i of d.prepare("SELECT * FROM item WHERE pemilik = ?").all(id) as Item[]) if (!semua.has(i.id)) for (const t of turunan(i.id)) semua.set(t.id, t);
  const daftar = [...semua.values()];
  const file = daftar.filter((i) => i.jenis === "file").length;
  d.prepare("DELETE FROM bagi WHERE pengguna = ?").run(id);
  hapusBaris(daftar);
  d.prepare("DELETE FROM pengguna WHERE id = ?").run(id);
  lupakanNamaPemilik();
  return { file };
}

// ---------- file & folder ----------

export type ItemAdmin = ItemKlien & { pemilikId: number; pemilikNama: string; adaDiSampah: boolean };

const namaAkun = new Map<number, string>();
function keAdmin(i: Item): ItemAdmin {
  if (!namaAkun.has(i.pemilik)) namaAkun.set(i.pemilik, penggunaById(i.pemilik)?.nama ?? "?");
  return { ...keKlien(i, { isi: true, pemilikUntuk: i.pemilik }), pemilikId: i.pemilik, pemilikNama: namaAkun.get(i.pemilik)!, adaDiSampah: diSampah(rantai(i.id)) };
}

/** Pelaku "pemilik" untuk item ini: admin bertindak atas nama pemiliknya. */
export function sebagaiPemilik(id: string): { item: Item; p: Pelaku } {
  const item = itemById(id);
  if (!item) throw new Galat(404, "File atau folder tidak ditemukan.");
  return { item, p: { pengguna: item.pemilik } };
}

export type MintaItem = { tampil: "jelajah" | "semua" | "sampah"; pemilik?: number; induk?: string | null; q?: string; urut?: "baru" | "besar" | "nama"; mulai?: number };
export type HasilItem = { item: ItemAdmin[]; lagi: boolean; total: number; jalur: { id: string | null; nama: string }[] };
const BATAS = 100;

export function daftarItem(m: MintaItem): HasilItem {
  namaAkun.clear();
  const d = dbs();
  const mulai = Math.max(0, m.mulai ?? 0);
  const urut = m.urut === "besar" ? "i.ukuran DESC, i.id" : m.urut === "nama" ? "i.nama COLLATE NOCASE, i.id" : "i.diubah DESC, i.id";
  const syarat: string[] = ["i.siap = 1"], arg: (string | number)[] = [];
  if (m.pemilik !== undefined) { syarat.push("i.pemilik = ?"); arg.push(m.pemilik); }
  const kata = m.q?.trim();
  if (kata) { syarat.push("i.nama LIKE ? ESCAPE '\\'"); arg.push(`%${kata.replace(/[%_\\]/g, (c) => `\\${c}`)}%`); }
  let jalur: HasilItem["jalur"] = [];

  if (m.tampil === "jelajah" && !kata) {
    if (m.induk) {
      const f = itemById(m.induk);
      if (!f || f.jenis !== "folder") throw new Galat(404, "Folder tidak ditemukan.");
      syarat.push("i.induk = ?", "i.dihapus IS NULL"); arg.push(m.induk);
      const pemilik = penggunaById(f.pemilik);
      jalur = [{ id: null, nama: pemilik?.nama ?? "?" }, ...rantai(f.id).reverse().map((r) => ({ id: r.id, nama: r.nama }))];
    } else {
      if (m.pemilik === undefined) throw new Galat(400, "Pilih akun dulu.");
      syarat.push("i.induk IS NULL", "i.dihapus IS NULL");
      jalur = [{ id: null, nama: penggunaById(m.pemilik)?.nama ?? "?" }];
    }
    const sql = `FROM item i WHERE ${syarat.join(" AND ")}`;
    const total = (d.prepare(`SELECT COUNT(*) AS n ${sql}`).get(...arg) as { n: number }).n;
    const rows = d.prepare(`SELECT i.* ${sql} ORDER BY i.jenis = 'file', ${m.urut ? urut : "i.nama COLLATE NOCASE, i.id"} LIMIT ? OFFSET ?`).all(...arg, BATAS, mulai) as Item[];
    return { item: rows.map(keAdmin), lagi: mulai + rows.length < total, total, jalur };
  }

  if (m.tampil === "sampah") {
    // hanya item paling atas yang dibuang (isinya ikut di dalamnya)
    syarat.push("i.dihapus IS NOT NULL", "(i.induk IS NULL OR p.dihapus IS NULL)");
    const sql = `FROM item i LEFT JOIN item p ON p.id = i.induk WHERE ${syarat.join(" AND ")}`;
    const rows = (d.prepare(`SELECT i.* ${sql} ORDER BY ${m.urut ? urut : "i.dihapus DESC, i.id"}`).all(...arg) as Item[])
      .filter((i) => i.induk === null || !diSampah(rantai(i.induk)));
    return { item: rows.slice(mulai, mulai + BATAS).map(keAdmin), lagi: mulai + BATAS < rows.length, total: rows.length, jalur };
  }

  // semua file (atau hasil cari: file & folder) dari semua akun, termasuk yang ada di sampah
  if (!kata) syarat.push("i.jenis = 'file'");
  const sql = `FROM item i WHERE ${syarat.join(" AND ")}`;
  const total = (d.prepare(`SELECT COUNT(*) AS n ${sql}`).get(...arg) as { n: number }).n;
  const rows = d.prepare(`SELECT i.* ${sql} ORDER BY ${urut} LIMIT ? OFFSET ?`).all(...arg, BATAS, mulai) as Item[];
  return { item: rows.map(keAdmin), lagi: mulai + rows.length < total, total, jalur };
}

/** Folder milik akun (untuk pilihan "Pindahkan"), dengan jalur lengkapnya. */
export function folderAkun(pemilik: number): { id: string; jalur: string }[] {
  const rows = dbs().prepare("SELECT * FROM item WHERE pemilik = ? AND jenis = 'folder' AND dihapus IS NULL").all(pemilik) as Item[];
  return rows.filter((f) => !diSampah(rantai(f.id)))
    .map((f) => ({ id: f.id, jalur: rantai(f.id).reverse().map((r) => r.nama).join(" / ") }))
    .sort((a, b) => a.jalur.localeCompare(b.jalur, "id"));
}

/** Hapus permanen tanpa harus ke sampah dulu. */
export function hapusPaksa(id: string): { file: number } {
  sebagaiPemilik(id);
  const t = turunan(id);
  hapusBaris(t);
  return { file: t.filter((i) => i.jenis === "file").length };
}

/** Pindahkan item (beserta seluruh isinya) ke akun lain; ditaruh di akar Drive akun itu. */
export function pindahPemilik(id: string, pemilikBaru: number) {
  const { item } = sebagaiPemilik(id);
  wajibPengguna(pemilikBaru);
  if (item.pemilik === pemilikBaru) return;
  transaksi(() => {
    const d = dbs();
    const ids = turunan(id).map((i) => i.id);
    const u = d.prepare("UPDATE item SET pemilik = ? WHERE id = ?");
    for (const x of ids) u.run(pemilikBaru, x);
    d.prepare("UPDATE item SET induk = NULL, diubah = ? WHERE id = ?").run(Date.now(), id);
    // berbagi ke pemilik baru jadi tidak perlu lagi (sudah miliknya)
    const hapusBagi = d.prepare("DELETE FROM bagi WHERE item = ? AND pengguna = ?");
    for (const x of ids) hapusBagi.run(x, pemilikBaru);
  });
}

// ---------- berbagi & link ----------

export type BarisBagi = { item: string; nama: string; jenis: "folder" | "file"; pemilik: string; pengguna: number; penggunaNama: string; email: string; peran: "lihat" | "edit"; dibuat: number };
export function daftarBagi(): BarisBagi[] {
  return dbs().prepare(`SELECT b.item, i.nama, i.jenis, o.nama AS pemilik, b.pengguna, u.nama AS penggunaNama, u.email, b.peran, b.dibuat
    FROM bagi b JOIN item i ON i.id = b.item JOIN pengguna u ON u.id = b.pengguna JOIN pengguna o ON o.id = i.pemilik ORDER BY b.dibuat DESC`).all() as BarisBagi[];
}

export type BarisTautan = { token: string; item: string; nama: string; jenis: "folder" | "file"; pemilik: string; peran: "lihat" | "edit"; dibuat: number; kedaluwarsa: number | null; berlaku: boolean };
export function daftarTautan(kini = Date.now()): BarisTautan[] {
  const rows = dbs().prepare(`SELECT t.token, t.item, i.nama, i.jenis, o.nama AS pemilik, t.peran, t.dibuat, t.kedaluwarsa
    FROM tautan t JOIN item i ON i.id = t.item JOIN pengguna o ON o.id = i.pemilik ORDER BY t.dibuat DESC`).all() as Omit<BarisTautan, "berlaku">[];
  return rows.map((r) => ({ ...r, berlaku: (r.kedaluwarsa === null || r.kedaluwarsa > kini) && !diSampah(rantai(r.item)) }));
}

// ---------- ringkasan ----------

export function ringkasan() {
  const d = dbs();
  const pengguna = daftarPengguna();
  const n = (sql: string) => (d.prepare(sql).get() as { n: number }).n;
  const terbaru = (d.prepare("SELECT * FROM item WHERE jenis = 'file' AND siap = 1 AND dihapus IS NULL ORDER BY dibuat DESC LIMIT 6").all() as Item[]).map(keAdmin);
  return {
    pengguna,
    total: {
      file: n("SELECT COUNT(*) AS n FROM item WHERE jenis = 'file' AND siap = 1"),
      folder: n("SELECT COUNT(*) AS n FROM item WHERE jenis = 'folder'"),
      ukuran: n("SELECT COALESCE(SUM(ukuran), 0) AS n FROM item WHERE jenis = 'file'"),
      sampah: pengguna.reduce((a, u) => a + u.sampah, 0),
      tautan: n("SELECT COUNT(*) AS n FROM tautan"),
      bagi: n("SELECT COUNT(*) AS n FROM bagi"),
    },
    sisaDisk: sisaDisk(),
    terbaru,
  };
}

// ---------- akun admin ----------

export type BarisAdmin = { id: number; email: string; nama: string; harusGanti: boolean; dibuat: number };
const keBarisAdmin = (a: Admin): BarisAdmin => ({ id: a.id, email: a.email, nama: a.nama, harusGanti: !!a.harus_ganti, dibuat: a.dibuat });

export function daftarAdmin(): BarisAdmin[] {
  return (dbs().prepare("SELECT * FROM admin ORDER BY nama COLLATE NOCASE").all() as Admin[]).map(keBarisAdmin);
}

export function buatAdmin(m: { email: string; nama: string }): { admin: BarisAdmin; sandi: string } {
  const email = m.email.trim();
  if (!EMAIL.test(email) || email.length > 200) throw new Galat(400, "Email tidak valid.");
  if (adminByEmail(email)) throw new Galat(409, "Email itu sudah jadi admin.");
  const nama = cekNama(m.nama), sandi = sandiAcak();
  const r = dbs().prepare("INSERT INTO admin (email, nama, hash, harus_ganti, dibuat) VALUES (?, ?, ?, 1, ?)").run(email, nama, hashSandi(sandi), Date.now());
  return { admin: keBarisAdmin(dbs().prepare("SELECT * FROM admin WHERE id = ?").get(Number(r.lastInsertRowid)) as Admin), sandi };
}

export function hapusAdmin(id: number, olehId: number) {
  if (id === olehId) throw new Galat(400, "Tidak bisa menghapus akun admin sendiri.");
  const r = dbs().prepare("DELETE FROM admin WHERE id = ?").run(id);
  if (!r.changes) throw new Galat(404, "Admin tidak ditemukan.");
}

/** Ganti password admin sendiri (sesi lain otomatis keluar). */
export function gantiSandiAdmin(id: number, baru: string) {
  const salah = cekSandiBaru(baru);
  if (salah) throw new Galat(400, salah);
  dbs().prepare("UPDATE admin SET hash = ?, harus_ganti = 0, versi_sesi = versi_sesi + 1 WHERE id = ?").run(hashSandi(baru), id);
}
