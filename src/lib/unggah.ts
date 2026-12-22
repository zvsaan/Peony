// Unggah bertahap: mulai (pesan tempat & cek kuota) → kirim potongan berurutan → selesai.
// Potongan kecil (8 MB) supaya aman lewat nginx dan bisa dilanjutkan kalau sinyal HP putus.
import "server-only";
import { appendFileSync, renameSync, rmSync, statSync, statfsSync, writeFileSync } from "node:fs";
import { GB, MB, dbs, dirData, itemById, jalurBerkas, jalurPratinjau, jalurSementara, jalurThumb, penggunaById } from "./db";
import { Galat, wajibPeran, type Pelaku } from "./akses";
import { idBaru, keKlien, terpakai, type ItemKlien } from "./drive";
import { rapikanNama, ukuranTeks } from "./format";

export const MAKS_FILE = 200 * MB;
export const POTONGAN = 8 * MB;
export const SISA_DISK_MIN = 5 * GB;
const MAKS_THUMB = 400 * 1024;
const MAKS_PRATINJAU = 2 * 1024 * 1024;

const kunciPengunggah = (p: Pelaku) => (p.pengguna !== undefined ? `u:${p.pengguna}` : `t:${p.token}`);

/** Sisa ruang disk server (byte). Bisa ditimpa lewat env untuk tes. */
export function sisaDisk(): number {
  if (process.env.PEONY_SISA_DISK) return Number(process.env.PEONY_SISA_DISK);
  const s = statfsSync(dirData());
  return s.bavail * s.bsize;
}

export function mulaiUnggah(m: { induk: string | null; nama: string; ukuran: number; mime: string | null }, p: Pelaku): { id: string; potongan: number } {
  const nama = rapikanNama(m.nama);
  if (!nama) throw new Galat(400, "Nama file tidak valid.");
  if (!Number.isSafeInteger(m.ukuran) || m.ukuran < 0) throw new Galat(400, "Ukuran file tidak valid.");
  if (m.ukuran > MAKS_FILE) throw new Galat(413, `File maksimal ${ukuranTeks(MAKS_FILE)}.`);
  let pemilik: number;
  if (m.induk === null) {
    if (p.pengguna === undefined) throw new Galat(403, "Tidak boleh mengunggah di sini.");
    pemilik = p.pengguna;
  } else {
    const { item } = wajibPeran(m.induk, p, "edit");
    if (item.jenis !== "folder") throw new Galat(400, "Tujuan bukan folder.");
    pemilik = item.pemilik;
  }
  const u = penggunaById(pemilik)!;
  if (terpakai(pemilik) + m.ukuran > u.kuota) throw new Galat(413, p.pengguna === pemilik ? "Penyimpananmu penuh. Kosongkan sampah atau hapus file dulu." : "Penyimpanan pemilik folder ini penuh.");
  if (sisaDisk() - m.ukuran < SISA_DISK_MIN) throw new Galat(507, "Server sedang penuh. Coba lagi nanti.");
  const id = idBaru(), kini = Date.now();
  const mime = m.mime && /^[\w.+-]+\/[\w.+-]+$/.test(m.mime) ? m.mime.toLowerCase() : null;
  dbs().prepare("INSERT INTO item (id, pemilik, induk, jenis, nama, ukuran, mime, dibuat, diubah, siap, pengunggah) VALUES (?, ?, ?, 'file', ?, ?, ?, ?, ?, 0, ?)")
    .run(id, pemilik, m.induk, nama, m.ukuran, mime, kini, kini, kunciPengunggah(p));
  writeFileSync(jalurSementara(id), new Uint8Array(0));
  return { id, potongan: POTONGAN };
}

function unggahanMilik(id: string, p: Pelaku) {
  const i = itemById(id);
  if (!i || i.siap || i.pengunggah !== kunciPengunggah(p)) throw new Galat(404, "Unggahan tidak ditemukan.");
  return i;
}

const diterima = (id: string) => { try { return statSync(jalurSementara(id)).size; } catch { return -1; } };

export function terimaPotongan(id: string, mulai: number, data: Uint8Array, p: Pelaku): { diterima: number } {
  const i = unggahanMilik(id, p);
  const ada = diterima(id);
  if (ada < 0) throw new Galat(404, "Unggahan tidak ditemukan.");
  if (mulai !== ada) throw new Galat(409, String(ada)); // klien lanjut dari posisi ini
  if (data.byteLength > POTONGAN || ada + data.byteLength > i.ukuran) throw new Galat(400, "Potongan file tidak sesuai.");
  appendFileSync(jalurSementara(id), data);
  return { diterima: ada + data.byteLength };
}

export function statusUnggah(id: string, p: Pelaku) {
  unggahanMilik(id, p);
  return { diterima: Math.max(0, diterima(id)) };
}

export function selesaiUnggah(id: string, p: Pelaku): ItemKlien {
  const i = unggahanMilik(id, p);
  if (diterima(id) !== i.ukuran) throw new Galat(400, "File belum terkirim semua.");
  renameSync(jalurSementara(id), jalurBerkas(id));
  dbs().prepare("UPDATE item SET siap = 1, diubah = ? WHERE id = ?").run(Date.now(), id);
  return keKlien(itemById(id)!, { pemilikUntuk: p.pengguna });
}

export function batalUnggah(id: string, p: Pelaku) {
  unggahanMilik(id, p);
  dbs().prepare("DELETE FROM item WHERE id = ?").run(id);
  rmSync(jalurSementara(id), { force: true });
}

/** Pratinjau foto ~1600px (JPEG buatan browser) supaya penampil tidak memuat file asli berukuran MB. */
export function simpanPratinjau(id: string, data: Uint8Array, p: Pelaku) {
  const i = itemById(id);
  if (!i || i.jenis !== "file") throw new Galat(404, "File tidak ditemukan.");
  if (i.siap) wajibPeran(id, p, "edit");
  else unggahanMilik(id, p);
  const jpeg = data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
  if (!data.byteLength || data.byteLength > MAKS_PRATINJAU || !jpeg) throw new Galat(400, "Pratinjau tidak valid.");
  writeFileSync(jalurPratinjau(id), data);
  dbs().prepare("UPDATE item SET pratinjau = 1 WHERE id = ?").run(id);
}

/** Thumbnail JPEG/WebP buatan browser (foto & video). */
export function simpanThumb(id: string, data: Uint8Array, p: Pelaku) {
  const i = itemById(id);
  if (!i || i.jenis !== "file") throw new Galat(404, "File tidak ditemukan.");
  if (i.siap) wajibPeran(id, p, "edit");
  else unggahanMilik(id, p);
  const jpeg = data[0] === 0xff && data[1] === 0xd8;
  const webp = data.byteLength > 12 && String.fromCharCode(...data.subarray(8, 12)) === "WEBP";
  if (!data.byteLength || data.byteLength > MAKS_THUMB || (!jpeg && !webp)) throw new Galat(400, "Thumbnail tidak valid.");
  writeFileSync(jalurThumb(id), data);
  dbs().prepare("UPDATE item SET thumb = 1 WHERE id = ?").run(id);
}
