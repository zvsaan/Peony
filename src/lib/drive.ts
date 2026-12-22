// Operasi file & folder: isi folder, buat, ganti nama, pindah, sampah, pulihkan, hapus permanen, statistik.
import "server-only";
import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import { dbs, itemById, jalurBerkas, jalurPratinjau, jalurSementara, jalurThumb, penggunaById, transaksi, type Item } from "./db";
import { Galat, cukup, diSampah, peranAtas, rantai, tautanBerlaku, wajibPeran, type Pelaku, type Peran } from "./akses";
import { jenisFile, rapikanNama, type JenisFile } from "./format";

export const SIMPAN_SAMPAH_HARI = 30;
export const idBaru = () => randomBytes(12).toString("base64url");

export type ItemKlien = {
  id: string; induk: string | null; jenis: "folder" | "file"; nama: string; ukuran: number; mime: string | null;
  thumb: boolean; pratinjau: boolean; dibuat: number; diubah: number; dihapus: number | null;
  isi?: { jumlah: number; ukuran: number }; dibagikan?: boolean; pemilik?: string;
};

const NAMA_PEMILIK = new Map<number, string>();
/** Dipanggil setelah admin mengubah nama akun. */
export const lupakanNamaPemilik = () => NAMA_PEMILIK.clear();
const namaPemilik = (id: number) => {
  if (!NAMA_PEMILIK.has(id)) NAMA_PEMILIK.set(id, penggunaById(id)?.nama ?? "");
  return NAMA_PEMILIK.get(id)!;
};

/** Jumlah & total ukuran file di dalam folder (semua tingkat, yang tidak di sampah). */
export function ringkasFolder(id: string): { jumlah: number; ukuran: number } {
  const r = dbs().prepare(`
    WITH RECURSIVE t(id) AS (SELECT id FROM item WHERE induk = ? AND dihapus IS NULL
      UNION ALL SELECT i.id FROM item i JOIN t ON i.induk = t.id WHERE i.dihapus IS NULL)
    SELECT COUNT(*) AS jumlah, COALESCE(SUM(i.ukuran), 0) AS ukuran FROM t JOIN item i ON i.id = t.id WHERE i.jenis = 'file' AND i.siap = 1`)
    .get(id) as { jumlah: number; ukuran: number };
  return { jumlah: r.jumlah, ukuran: r.ukuran };
}

const adaBagi = (id: string) => !!dbs().prepare("SELECT 1 FROM tautan WHERE item = ? UNION SELECT 1 FROM bagi WHERE item = ? LIMIT 1").get(id, id);

export function keKlien(i: Item, opsi: { isi?: boolean; pemilikUntuk?: number } = {}): ItemKlien {
  return {
    id: i.id, induk: i.induk, jenis: i.jenis, nama: i.nama, ukuran: i.ukuran, mime: i.mime, thumb: !!i.thumb, pratinjau: !!i.pratinjau,
    dibuat: i.dibuat, diubah: i.diubah, dihapus: i.dihapus,
    ...(i.jenis === "folder" && opsi.isi ? { isi: ringkasFolder(i.id) } : {}),
    ...(opsi.pemilikUntuk === i.pemilik ? { dibagikan: adaBagi(i.id) } : {}),
    ...(opsi.pemilikUntuk !== undefined && opsi.pemilikUntuk !== i.pemilik ? { pemilik: namaPemilik(i.pemilik) } : {}),
  };
}

const URUT = "ORDER BY jenis = 'file', nama COLLATE NOCASE";

export type IsiFolder = {
  folder: ItemKlien | null;
  jalur: { id: string | null; nama: string }[];
  peran: Peran;
  item: ItemKlien[];
};

/** Isi folder (induk null = akar Drive saya). Jalur hanya sampai batas yang boleh dilihat pelaku. */
export function isiFolder(induk: string | null, p: Pelaku): IsiFolder {
  const d = dbs();
  if (induk === null) {
    if (p.pengguna === undefined) throw new Galat(404, "Folder tidak ditemukan.");
    const rows = d.prepare(`SELECT * FROM item WHERE pemilik = ? AND induk IS NULL AND dihapus IS NULL AND siap = 1 ${URUT}`).all(p.pengguna) as Item[];
    return { folder: null, jalur: [{ id: null, nama: "Drive saya" }], peran: "pemilik", item: rows.map((i) => keKlien(i, { isi: true, pemilikUntuk: p.pengguna })) };
  }
  const { item, peran } = wajibPeran(induk, p, "lihat");
  if (item.jenis !== "folder") throw new Galat(400, "Ini bukan folder.");
  if (item.dihapus !== null || diSampah(rantai(induk))) throw new Galat(404, "Folder ini ada di sampah.");
  const rows = d.prepare(`SELECT * FROM item WHERE induk = ? AND dihapus IS NULL AND siap = 1 ${URUT}`).all(induk) as Item[];
  // jalur: dari akar yang boleh dilihat sampai folder ini
  const jalur: IsiFolder["jalur"] = [];
  for (const r of rantai(induk)) {
    jalur.unshift({ id: r.id, nama: r.nama });
    if (!cukup(peranAtas(r.induk ?? "", p), "lihat")) break;
  }
  if (p.pengguna !== undefined && item.pemilik === p.pengguna) jalur.unshift({ id: null, nama: "Drive saya" });
  const untuk = p.pengguna;
  return { folder: keKlien(item, { isi: true, pemilikUntuk: untuk }), jalur, peran, item: rows.map((i) => keKlien(i, { isi: true, pemilikUntuk: untuk })) };
}

/** Pemilik untuk item baru di induk ini: pemilik folder induknya (seperti Drive), atau pengguna itu sendiri di akar. */
function pemilikTujuan(induk: string | null, p: Pelaku): number {
  if (induk === null) {
    if (p.pengguna === undefined) throw new Galat(403, "Tidak boleh menambah di sini.");
    return p.pengguna;
  }
  const { item } = wajibPeran(induk, p, "edit");
  if (item.jenis !== "folder") throw new Galat(400, "Tujuan bukan folder.");
  return item.pemilik;
}

export function buatFolder(induk: string | null, nama: string, p: Pelaku): ItemKlien {
  const n = rapikanNama(nama);
  if (!n) throw new Galat(400, "Nama folder tidak valid.");
  const pemilik = pemilikTujuan(induk, p);
  const kini = Date.now(), id = idBaru();
  dbs().prepare("INSERT INTO item (id, pemilik, induk, jenis, nama, dibuat, diubah) VALUES (?, ?, ?, 'folder', ?, ?, ?)").run(id, pemilik, induk, n, kini, kini);
  return keKlien(itemById(id)!, { isi: true, pemilikUntuk: p.pengguna });
}

export function gantiNama(id: string, nama: string, p: Pelaku): ItemKlien {
  const n = rapikanNama(nama);
  if (!n) throw new Galat(400, "Nama tidak valid.");
  wajibPeran(id, p, "edit");
  dbs().prepare("UPDATE item SET nama = ?, diubah = ? WHERE id = ?").run(n, Date.now(), id);
  return keKlien(itemById(id)!, { isi: true, pemilikUntuk: p.pengguna });
}

/** Pindah hanya oleh pemilik, ke folder miliknya sendiri (atau akar), dan tidak boleh ke dalam dirinya sendiri. */
export function pindahkan(id: string, tujuan: string | null, p: Pelaku): ItemKlien {
  const { item } = wajibPeran(id, p, "pemilik");
  if (tujuan !== null) {
    const { item: t } = wajibPeran(tujuan, p, "pemilik");
    if (t.jenis !== "folder") throw new Galat(400, "Tujuan bukan folder.");
    if (diSampah(rantai(tujuan))) throw new Galat(400, "Folder tujuan ada di sampah.");
    if (rantai(tujuan).some((r) => r.id === item.id)) throw new Galat(400, "Folder tidak bisa dipindah ke dalam dirinya sendiri.");
  }
  dbs().prepare("UPDATE item SET induk = ?, diubah = ? WHERE id = ?").run(tujuan, Date.now(), id);
  return keKlien(itemById(id)!, { isi: true, pemilikUntuk: p.pengguna });
}

/** Ke sampah. Lewat tautan edit boleh, kecuali item yang dibagikan itu sendiri. */
export function keSampah(id: string, p: Pelaku) {
  wajibPeran(id, p, "edit");
  if (p.token !== undefined && tautanBerlaku(p.token)?.item === id) throw new Galat(403, "Folder yang dibagikan tidak bisa dihapus dari tautan.");
  dbs().prepare("UPDATE item SET dihapus = ? WHERE id = ? AND dihapus IS NULL").run(Date.now(), id);
}

/** Pulihkan; kalau folder induknya juga di sampah, item kembali ke akar Drive. */
export function pulihkan(id: string, p: Pelaku): ItemKlien {
  const { item } = wajibPeran(id, p, "pemilik");
  const indukDiSampah = item.induk !== null && diSampah(rantai(item.induk));
  dbs().prepare("UPDATE item SET dihapus = NULL, induk = ? WHERE id = ?").run(indukDiSampah ? null : item.induk, id);
  return keKlien(itemById(id)!, { isi: true, pemilikUntuk: p.pengguna });
}

/** Semua id di bawah item (termasuk dirinya), anak dulu baru induk. */
export function turunan(id: string): Item[] {
  return dbs().prepare(`
    WITH RECURSIVE t(id, d) AS (SELECT ?, 0 UNION ALL SELECT i.id, t.d + 1 FROM item i JOIN t ON i.induk = t.id)
    SELECT item.* FROM t JOIN item ON item.id = t.id ORDER BY t.d DESC`).all(id) as Item[];
}

export function hapusBaris(items: Item[]) {
  transaksi(() => {
    const h = dbs().prepare("DELETE FROM item WHERE id = ?");
    for (const i of items) h.run(i.id);
  });
  for (const i of items) {
    rmSync(jalurBerkas(i.id), { force: true });
    rmSync(jalurSementara(i.id), { force: true });
    rmSync(jalurThumb(i.id), { force: true });
    rmSync(jalurPratinjau(i.id), { force: true });
  }
}

export function hapusPermanen(id: string, p: Pelaku) {
  const { item } = wajibPeran(id, p, "pemilik");
  if (item.dihapus === null) throw new Galat(400, "Pindahkan ke sampah dulu.");
  hapusBaris(turunan(id));
}

/** Item paling atas di sampah milik pengguna (isinya ikut di dalamnya). */
function barisSampah(pengguna: number): Item[] {
  const rows = dbs().prepare("SELECT * FROM item WHERE pemilik = ? AND dihapus IS NOT NULL ORDER BY dihapus DESC").all(pengguna) as Item[];
  return rows.filter((i) => i.induk === null || !diSampah(rantai(i.induk)));
}

export function isiSampah(pengguna: number) {
  const item = barisSampah(pengguna).map((i) => {
    const k = keKlien(i);
    if (i.jenis === "folder") k.isi = ukuranSemua(i.id);
    return k;
  });
  return { item, ukuran: item.reduce((a, i) => a + (i.jenis === "file" ? i.ukuran : i.isi?.ukuran ?? 0), 0) };
}

/** Seperti ringkasFolder tapi termasuk yang ada di sampah (untuk isi folder yang sudah dibuang). */
function ukuranSemua(id: string) {
  const files = turunan(id).filter((i) => i.jenis === "file");
  return { jumlah: files.length, ukuran: files.reduce((a, i) => a + i.ukuran, 0) };
}

export function kosongkanSampah(pengguna: number): number {
  let n = 0;
  for (const i of barisSampah(pengguna)) { const t = turunan(i.id); n += t.length; hapusBaris(t); }
  return n;
}

/** Total byte terpakai (termasuk sampah & unggahan yang sedang berjalan). */
export const terpakai = (pengguna: number) =>
  (dbs().prepare("SELECT COALESCE(SUM(ukuran), 0) AS n FROM item WHERE pemilik = ? AND jenis = 'file'").get(pengguna) as { n: number }).n;

/** File milik pengguna yang tidak berada di sampah, terbaru dulu. */
function fileHidup(pengguna: number, sql: string, ...arg: (string | number)[]): Item[] {
  const rows = dbs().prepare(`SELECT * FROM item WHERE pemilik = ? AND jenis = 'file' AND siap = 1 AND dihapus IS NULL ${sql}`).all(pengguna, ...arg) as Item[];
  return rows.filter((i) => i.induk === null || !diSampah(rantai(i.induk)));
}

export function beranda(pengguna: number) {
  const folder = (dbs().prepare("SELECT * FROM item WHERE pemilik = ? AND induk IS NULL AND jenis = 'folder' AND dihapus IS NULL ORDER BY diubah DESC LIMIT 6").all(pengguna) as Item[])
    .map((i) => keKlien(i, { isi: true, pemilikUntuk: pengguna }));
  const terbaru = fileHidup(pengguna, "ORDER BY diubah DESC LIMIT 40").slice(0, 8).map((i) => keKlien(i, { pemilikUntuk: pengguna }));
  const u = penggunaById(pengguna)!;
  return { folder, terbaru, terpakai: terpakai(pengguna), kuota: u.kuota };
}

/** Semua file milik pengguna dengan jenis tertentu (galeri Foto, Video, ...), terbaru dulu. */
/** Satu halaman galeri per jenis, terbaru dulu; `lagi` = masih ada halaman berikutnya. */
export function fileMenurutJenis(pengguna: number, jenis: JenisFile, mulai = 0, batas = 200): { item: ItemKlien[]; lagi: boolean; total: number; ukuran: number } {
  const cocok = fileHidup(pengguna, "ORDER BY diubah DESC, id").filter((i) => jenisFile(i.mime, i.nama) === jenis);
  return { item: cocok.slice(mulai, mulai + batas).map((i) => keKlien(i, { pemilikUntuk: pengguna })), lagi: mulai + batas < cocok.length, total: cocok.length, ukuran: cocok.reduce((a, i) => a + i.ukuran, 0) };
}

export function cari(pengguna: number, q: string): ItemKlien[] {
  const kata = q.trim().replace(/[%_\\]/g, (c) => `\\${c}`);
  if (!kata) return [];
  const sendiri = (dbs().prepare(`SELECT * FROM item WHERE pemilik = ? AND siap = 1 AND dihapus IS NULL AND nama LIKE ? ESCAPE '\\' ORDER BY jenis = 'file', diubah DESC LIMIT 80`)
    .all(pengguna, `%${kata}%`) as Item[]).filter((i) => i.induk === null || !diSampah(rantai(i.induk)));
  return sendiri.slice(0, 50).map((i) => keKlien(i, { isi: true, pemilikUntuk: pengguna }));
}

export function dibagikanKeSaya(pengguna: number): (ItemKlien & { peran: "lihat" | "edit" })[] {
  const rows = dbs().prepare("SELECT item.*, bagi.peran AS peran_bagi FROM bagi JOIN item ON item.id = bagi.item WHERE bagi.pengguna = ? ORDER BY bagi.dibuat DESC")
    .all(pengguna) as (Item & { peran_bagi: "lihat" | "edit" })[];
  return rows.filter((i) => !diSampah(rantai(i.id))).map((i) => ({ ...keKlien(i, { isi: true, pemilikUntuk: pengguna }), peran: i.peran_bagi }));
}

export function statistik(pengguna: number) {
  const u = penggunaById(pengguna)!;
  const per: Record<JenisFile, { ukuran: number; jumlah: number }> = {
    foto: { ukuran: 0, jumlah: 0 }, video: { ukuran: 0, jumlah: 0 }, audio: { ukuran: 0, jumlah: 0 }, dokumen: { ukuran: 0, jumlah: 0 }, lainnya: { ukuran: 0, jumlah: 0 },
  };
  const hidup = fileHidup(pengguna, "");
  for (const i of hidup) { const j = per[jenisFile(i.mime, i.nama)]; j.ukuran += i.ukuran; j.jumlah++; }
  const terbesar = [...hidup].sort((a, b) => b.ukuran - a.ukuran).slice(0, 8).map((i) => keKlien(i, { pemilikUntuk: pengguna }));
  return { terpakai: terpakai(pengguna), kuota: u.kuota, perJenis: per, sampah: isiSampah(pengguna).ukuran, terbesar };
}

/** Bersih-bersih berkala: unggahan macet > 24 jam dan sampah > 30 hari. Dipanggil paling sering sekali per jam. */
let rawatTerakhir = 0;
export function rawat(kini = Date.now(), paksa = false) {
  if (!paksa && kini - rawatTerakhir < 3_600_000) return;
  rawatTerakhir = kini;
  const d = dbs();
  const macet = d.prepare("SELECT * FROM item WHERE siap = 0 AND dibuat < ?").all(kini - 86_400_000) as Item[];
  if (macet.length) hapusBaris(macet);
  const lama = d.prepare("SELECT * FROM item WHERE dihapus IS NOT NULL AND dihapus < ?").all(kini - SIMPAN_SAMPAH_HARI * 86_400_000) as Item[];
  for (const i of lama) if (itemById(i.id)) hapusBaris(turunan(i.id));
}
