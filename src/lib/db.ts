// SQLite bawaan Node (node:sqlite): satu berkas data/peony.db. File asli di data/berkas, thumbnail di data/thumb.
// Folder data bisa dipindah lewat env PEONY_DATA. Dua akun dibuat sekali saat database masih kosong.
import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { hashSandi } from "./sandi";

export const GB = 1024 ** 3;
export const MB = 1024 ** 2;
export const KUOTA_AWAL = 7 * GB;
export const SANDI_AWAL = "password";

export const dirData = () => process.env.PEONY_DATA ?? join(process.cwd(), "data");
export const dirBerkas = () => join(dirData(), "berkas");
export const dirThumb = () => join(dirData(), "thumb");
export const dirPratinjau = () => join(dirData(), "pratinjau");
export const jalurBerkas = (id: string) => join(dirBerkas(), id);
export const jalurSementara = (id: string) => join(dirBerkas(), `${id}.part`);
export const jalurThumb = (id: string) => join(dirThumb(), `${id}.jpg`);
export const jalurPratinjau = (id: string) => join(dirPratinjau(), `${id}.jpg`);

const AKUN_AWAL = [
  { email: "fauzyy@gmail.com", nama: "Fauzy" },
  { email: "renasya@gmail.com", nama: "Renasya" },
];

export type Pengguna = {
  id: number; email: string; nama: string; hash: string; harus_ganti: number; kuota: number; versi_sesi: number; dibuat: number;
};
export type Item = {
  id: string; pemilik: number; induk: string | null; jenis: "folder" | "file"; nama: string; ukuran: number; mime: string | null;
  thumb: number; pratinjau: number; dibuat: number; diubah: number; dihapus: number | null; siap: number; pengunggah: string | null;
};
/** Akun admin: terpisah dari pengguna Drive (tidak punya drive, tidak bisa dibagikan, hanya masuk ke /admin). */
export type Admin = { id: number; email: string; nama: string; hash: string; harus_ganti: number; versi_sesi: number; dibuat: number };
export type Tautan = { token: string; item: string; peran: "lihat" | "edit"; dibuat: number; kedaluwarsa: number | null };
export type Bagi = { item: string; pengguna: number; peran: "lihat" | "edit"; dibuat: number };

const SKEMA = `
CREATE TABLE IF NOT EXISTS pengguna (
  id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, nama TEXT NOT NULL, hash TEXT NOT NULL,
  harus_ganti INTEGER NOT NULL DEFAULT 1, kuota INTEGER NOT NULL, versi_sesi INTEGER NOT NULL DEFAULT 0, dibuat INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS item (
  id TEXT PRIMARY KEY, pemilik INTEGER NOT NULL REFERENCES pengguna(id), induk TEXT REFERENCES item(id),
  jenis TEXT NOT NULL CHECK (jenis IN ('folder', 'file')), nama TEXT NOT NULL, ukuran INTEGER NOT NULL DEFAULT 0, mime TEXT,
  thumb INTEGER NOT NULL DEFAULT 0, pratinjau INTEGER NOT NULL DEFAULT 0, dibuat INTEGER NOT NULL, diubah INTEGER NOT NULL, dihapus INTEGER,
  siap INTEGER NOT NULL DEFAULT 1, pengunggah TEXT
);
CREATE INDEX IF NOT EXISTS item_induk ON item (induk);
CREATE INDEX IF NOT EXISTS item_pemilik ON item (pemilik, induk);
CREATE TABLE IF NOT EXISTS tautan (
  token TEXT PRIMARY KEY, item TEXT NOT NULL UNIQUE REFERENCES item(id) ON DELETE CASCADE,
  peran TEXT NOT NULL CHECK (peran IN ('lihat', 'edit')), dibuat INTEGER NOT NULL, kedaluwarsa INTEGER
);
CREATE TABLE IF NOT EXISTS bagi (
  item TEXT NOT NULL REFERENCES item(id) ON DELETE CASCADE, pengguna INTEGER NOT NULL REFERENCES pengguna(id),
  peran TEXT NOT NULL CHECK (peran IN ('lihat', 'edit')), dibuat INTEGER NOT NULL, PRIMARY KEY (item, pengguna)
);
CREATE TABLE IF NOT EXISTS admin (
  id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, nama TEXT NOT NULL, hash TEXT NOT NULL,
  harus_ganti INTEGER NOT NULL DEFAULT 1, versi_sesi INTEGER NOT NULL DEFAULT 0, dibuat INTEGER NOT NULL
);
`;

let db: DatabaseSync | null = null;

export function dbs(): DatabaseSync {
  if (db) return db;
  mkdirSync(dirBerkas(), { recursive: true });
  mkdirSync(dirThumb(), { recursive: true });
  mkdirSync(dirPratinjau(), { recursive: true });
  const d = new DatabaseSync(join(dirData(), "peony.db"));
  d.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  d.exec(SKEMA);
  // database lama (sebelum ada pratinjau): tambah kolomnya
  const kolom = d.prepare("PRAGMA table_info(item)").all() as { name: string }[];
  if (!kolom.some((k) => k.name === "pratinjau")) d.exec("ALTER TABLE item ADD COLUMN pratinjau INTEGER NOT NULL DEFAULT 0");
  const { n } = d.prepare("SELECT COUNT(*) AS n FROM pengguna").get() as { n: number };
  if (!n) {
    const tambah = d.prepare("INSERT INTO pengguna (email, nama, hash, harus_ganti, kuota, dibuat) VALUES (?, ?, ?, 1, ?, ?)");
    for (const a of AKUN_AWAL) tambah.run(a.email, a.nama, hashSandi(SANDI_AWAL), KUOTA_AWAL, Date.now());
  }
  // admin pertama dari .env (ADMIN_EMAIL + ADMIN_SANDI_AWAL); wajib ganti password saat pertama masuk
  const adm = d.prepare("SELECT COUNT(*) AS n FROM admin").get() as { n: number };
  const emailAdmin = process.env.ADMIN_EMAIL?.trim(), sandiAdmin = process.env.ADMIN_SANDI_AWAL;
  if (!adm.n && emailAdmin && sandiAdmin && sandiAdmin.length >= 8)
    d.prepare("INSERT INTO admin (email, nama, hash, harus_ganti, dibuat) VALUES (?, 'Admin', ?, 1, ?)").run(emailAdmin, hashSandi(sandiAdmin), Date.now());
  db = d;
  return d;
}

/** Untuk tes: tutup koneksi supaya folder data sementara bisa dihapus. */
export function tutupDb() {
  db?.close();
  db = null;
}

/** Jalankan f dalam satu transaksi. */
export function transaksi<T>(f: () => T): T {
  const d = dbs();
  d.exec("BEGIN IMMEDIATE");
  try {
    const hasil = f();
    d.exec("COMMIT");
    return hasil;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}

export const penggunaById = (id: number) => dbs().prepare("SELECT * FROM pengguna WHERE id = ?").get(id) as Pengguna | undefined;
export const penggunaByEmail = (email: string) => dbs().prepare("SELECT * FROM pengguna WHERE email = ?").get(email.trim()) as Pengguna | undefined;
export const itemById = (id: string) => dbs().prepare("SELECT * FROM item WHERE id = ?").get(id) as Item | undefined;
export const adminById = (id: number) => dbs().prepare("SELECT * FROM admin WHERE id = ?").get(id) as Admin | undefined;
export const adminByEmail = (email: string) => dbs().prepare("SELECT * FROM admin WHERE email = ?").get(email.trim()) as Admin | undefined;
