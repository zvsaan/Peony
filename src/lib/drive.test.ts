import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as db from "./db";
import * as akses from "./akses";
import * as drive from "./drive";
import * as unggah from "./unggah";
import * as bagikan from "./bagikan";
import { cocokSandi } from "./sandi";

// folder data dibaca saat dbs() pertama dipanggil, jadi cukup diisi sebelum tes jalan
const dir = mkdtempSync(join(tmpdir(), "peony-uji-"));
process.env.PEONY_DATA = dir;
process.env.PEONY_SISA_DISK = String(50 * 1024 ** 3);


let fauzy: { pengguna: number }, renasya: { pengguna: number };
before(() => {
  fauzy = { pengguna: db.penggunaByEmail("fauzyy@gmail.com")!.id };
  renasya = { pengguna: db.penggunaByEmail("RENASYA@gmail.com")!.id };
});
after(() => { db.tutupDb(); rmSync(dir, { recursive: true, force: true }); });

/** Unggah lengkap dalam satu potongan. */
function unggahFile(induk: string | null, nama: string, isi: string, p: akses.Pelaku) {
  const data = new TextEncoder().encode(isi);
  const { id } = unggah.mulaiUnggah({ induk, nama, ukuran: data.byteLength, mime: "text/plain" }, p);
  unggah.terimaPotongan(id, 0, data, p);
  return unggah.selesaiUnggah(id, p);
}

test("dua akun awal dengan password awal dan wajib ganti", () => {
  const u = db.penggunaById(fauzy.pengguna)!;
  assert.equal(u.harus_ganti, 1);
  assert.equal(u.kuota, 7 * 1024 ** 3);
  assert.ok(cocokSandi("password", u.hash));
  assert.ok(!cocokSandi("Password", u.hash));
});

test("folder, unggah, isi folder & ringkasan ukuran", () => {
  const f = drive.buatFolder(null, "  Liburan   2026 ", fauzy);
  assert.equal(f.nama, "Liburan 2026");
  const sub = drive.buatFolder(f.id, "Bali", fauzy);
  unggahFile(f.id, "catatan.txt", "halo", fauzy);
  unggahFile(sub.id, "pantai.txt", "ombak!", fauzy);
  const isi = drive.isiFolder(f.id, fauzy);
  assert.deepEqual(isi.item.map((i) => i.nama), ["Bali", "catatan.txt"], "folder dulu baru file");
  assert.deepEqual(isi.folder!.isi, { jumlah: 2, ukuran: 10 });
  assert.deepEqual(isi.jalur.map((j) => j.nama), ["Drive saya", "Liburan 2026"]);
  assert.equal(drive.terpakai(fauzy.pengguna), 10);
});

test("akun lain tidak bisa melihat tanpa dibagikan; setelah dibagikan bisa sesuai peran", () => {
  const f = drive.buatFolder(null, "Rahasia", fauzy);
  assert.throws(() => drive.isiFolder(f.id, renasya), { status: 404 });
  bagikan.aturOrang(f.id, "renasya@gmail.com", "lihat", fauzy);
  assert.equal(drive.isiFolder(f.id, renasya).peran, "lihat");
  assert.throws(() => drive.buatFolder(f.id, "x", renasya), { status: 403 });
  bagikan.aturOrang(f.id, "renasya@gmail.com", "edit", fauzy);
  const baru = drive.buatFolder(f.id, "dari Renasya", renasya);
  assert.equal(db.itemById(baru.id)!.pemilik, fauzy.pengguna, "item baru milik pemilik folder");
  assert.deepEqual(drive.dibagikanKeSaya(renasya.pengguna).map((i) => i.nama), ["Rahasia"]);
  bagikan.aturOrang(f.id, "renasya@gmail.com", null, fauzy);
  assert.throws(() => drive.isiFolder(f.id, renasya), { status: 404 });
});

test("tautan lihat & edit berlaku untuk isi folder, bukan di luar folder", () => {
  const f = drive.buatFolder(null, "Album", fauzy);
  const luar = drive.buatFolder(null, "Pribadi", fauzy);
  const file = unggahFile(f.id, "foto.txt", "x", fauzy);
  const info = bagikan.aturTautan(f.id, "lihat", null, fauzy);
  const tamu = { token: info.tautan!.token };
  assert.equal(akses.peranAtas(file.id, tamu), "lihat");
  assert.equal(akses.peranAtas(luar.id, tamu), null);
  assert.throws(() => drive.isiFolder(null, tamu), { status: 404 });
  assert.throws(() => drive.gantiNama(file.id, "baru.txt", tamu), { status: 403 });
  assert.deepEqual(drive.isiFolder(f.id, tamu).jalur.map((j) => j.nama), ["Album"], "jalur tamu berhenti di folder yang dibagikan");

  bagikan.aturTautan(f.id, "edit", null, fauzy);
  assert.equal(drive.gantiNama(file.id, "baru.txt", tamu).nama, "baru.txt");
  const viaTamu = unggahFile(f.id, "kiriman.txt", "dari tamu", tamu);
  assert.equal(db.itemById(viaTamu.id)!.pemilik, fauzy.pengguna, "unggahan tamu masuk kuota pemilik");
  assert.throws(() => drive.keSampah(f.id, tamu), { status: 403 }, "folder yang dibagikan tidak bisa dihapus lewat tautan");
  drive.keSampah(viaTamu.id, tamu);
  assert.ok(drive.isiSampah(fauzy.pengguna).item.some((i) => i.id === viaTamu.id), "hapus lewat tautan masuk sampah pemilik");
  assert.throws(() => drive.pindahkan(file.id, null, tamu), { status: 403 });

  bagikan.aturTautan(f.id, null, null, fauzy);
  assert.equal(akses.peranAtas(file.id, tamu), null, "tautan dimatikan langsung tidak berlaku");
});

test("tautan kedaluwarsa tidak berlaku", () => {
  const f = drive.buatFolder(null, "Sebentar", fauzy);
  const info = bagikan.aturTautan(f.id, "lihat", Date.now() + 60_000, fauzy);
  assert.ok(akses.tautanBerlaku(info.tautan!.token));
  assert.equal(akses.tautanBerlaku(info.tautan!.token, Date.now() + 120_000), null);
  assert.throws(() => bagikan.aturTautan(f.id, "lihat", Date.now() - 1, fauzy), { status: 400 });
});

test("sampah: isi ikut tersembunyi, pulihkan, hapus permanen menghapus berkas", () => {
  const f = drive.buatFolder(null, "Buang", fauzy);
  const file = unggahFile(f.id, "a.txt", "aaaa", fauzy);
  const info = bagikan.aturTautan(f.id, "lihat", null, fauzy);
  drive.keSampah(f.id, fauzy);
  assert.ok(!drive.isiFolder(null, fauzy).item.some((i) => i.id === f.id));
  assert.throws(() => drive.isiFolder(f.id, fauzy), { status: 404 });
  assert.equal(akses.tautanBerlaku(info.tautan!.token), null, "tautan ke item di sampah tidak berlaku");
  const sampah = drive.isiSampah(fauzy.pengguna);
  assert.ok(sampah.item.some((i) => i.id === f.id));
  assert.ok(!sampah.item.some((i) => i.id === file.id), "isi folder tidak muncul terpisah di sampah");

  drive.pulihkan(f.id, fauzy);
  assert.equal(drive.isiFolder(f.id, fauzy).item.length, 1);

  drive.keSampah(f.id, fauzy);
  assert.ok(existsSync(db.jalurBerkas(file.id)));
  drive.hapusPermanen(f.id, fauzy);
  assert.equal(db.itemById(file.id), undefined);
  assert.ok(!existsSync(db.jalurBerkas(file.id)), "berkas di disk ikut terhapus");
});

test("pulihkan file yang foldernya masih di sampah → kembali ke akar", () => {
  const f = drive.buatFolder(null, "Induk", fauzy);
  const file = unggahFile(f.id, "anak.txt", "x", fauzy);
  drive.keSampah(file.id, fauzy);
  drive.keSampah(f.id, fauzy);
  assert.equal(drive.pulihkan(file.id, fauzy).induk, null);
});

test("pindah: tidak boleh ke dalam dirinya sendiri", () => {
  const a = drive.buatFolder(null, "A", fauzy);
  const b = drive.buatFolder(a.id, "B", fauzy);
  assert.throws(() => drive.pindahkan(a.id, b.id, fauzy), { status: 400 });
  assert.equal(drive.pindahkan(b.id, null, fauzy).induk, null);
});

test("unggah: kuota, ukuran maksimal, disk server, potongan berurutan", () => {
  assert.throws(() => unggah.mulaiUnggah({ induk: null, nama: "besar.mp4", ukuran: unggah.MAKS_FILE + 1, mime: "video/mp4" }, fauzy), { status: 413 });
  db.dbs().prepare("UPDATE pengguna SET kuota = ? WHERE id = ?").run(drive.terpakai(fauzy.pengguna) + 5, fauzy.pengguna);
  assert.throws(() => unggah.mulaiUnggah({ induk: null, nama: "x.txt", ukuran: 6, mime: null }, fauzy), /penuh/);
  db.dbs().prepare("UPDATE pengguna SET kuota = ? WHERE id = ?").run(db.KUOTA_AWAL, fauzy.pengguna);

  process.env.PEONY_SISA_DISK = String(5 * 1024 ** 3 + 10);
  assert.throws(() => unggah.mulaiUnggah({ induk: null, nama: "x.txt", ukuran: 11, mime: null }, fauzy), { status: 507 });
  process.env.PEONY_SISA_DISK = String(50 * 1024 ** 3);

  const { id } = unggah.mulaiUnggah({ induk: null, nama: "dua.txt", ukuran: 6, mime: "text/plain" }, fauzy);
  assert.equal(drive.isiFolder(null, fauzy).item.some((i) => i.id === id), false, "belum selesai = belum terlihat");
  unggah.terimaPotongan(id, 0, new TextEncoder().encode("abc"), fauzy);
  assert.throws(() => unggah.terimaPotongan(id, 0, new TextEncoder().encode("def"), fauzy), { status: 409, message: "3" });
  assert.throws(() => unggah.terimaPotongan(id, 3, new TextEncoder().encode("defg"), fauzy), { status: 400 });
  assert.throws(() => unggah.selesaiUnggah(id, fauzy), { status: 400 });
  assert.throws(() => unggah.terimaPotongan(id, 3, new TextEncoder().encode("def"), renasya), { status: 404 }, "orang lain tidak bisa menyusupi unggahan");
  unggah.terimaPotongan(id, 3, new TextEncoder().encode("def"), fauzy);
  assert.equal(unggah.selesaiUnggah(id, fauzy).nama, "dua.txt");
});

test("rawat: unggahan macet & sampah lama dibersihkan", () => {
  const { id } = unggah.mulaiUnggah({ induk: null, nama: "macet.txt", ukuran: 3, mime: null }, fauzy);
  const f = unggahFile(null, "lama.txt", "x", fauzy);
  drive.keSampah(f.id, fauzy);
  const nanti = Date.now() + 31 * 86_400_000;
  drive.rawat(nanti, true);
  assert.equal(db.itemById(id), undefined);
  assert.equal(db.itemById(f.id), undefined);
});

test("cari tidak menampilkan isi sampah & aman dari wildcard", () => {
  const f = unggahFile(null, "laporan_100%.txt", "x", fauzy);
  assert.deepEqual(drive.cari(fauzy.pengguna, "100%").map((i) => i.id), [f.id]);
  assert.equal(drive.cari(fauzy.pengguna, "%").length, 1);
  drive.keSampah(f.id, fauzy);
  assert.equal(drive.cari(fauzy.pengguna, "laporan").length, 0);
});

test("galeri per jenis hanya berisi file jenis itu, tanpa isi sampah", () => {
  const data = new TextEncoder().encode("jpeg palsu");
  const { id } = unggah.mulaiUnggah({ induk: null, nama: "pantai.jpg", ukuran: data.byteLength, mime: "image/jpeg" }, fauzy);
  unggah.terimaPotongan(id, 0, data, fauzy);
  unggah.selesaiUnggah(id, fauzy);
  assert.ok(drive.fileMenurutJenis(fauzy.pengguna, "foto").item.some((i) => i.id === id));
  assert.ok(!drive.fileMenurutJenis(fauzy.pengguna, "dokumen").item.some((i) => i.id === id));
  drive.keSampah(id, fauzy);
  assert.ok(!drive.fileMenurutJenis(fauzy.pengguna, "foto").item.some((i) => i.id === id));
});

test("galeri per jenis berhalaman: tidak lagi mentok 500, urutan terbaru dulu", () => {
  const ids = Array.from({ length: 5 }, (_, n) => unggahFile(null, `hal-${n}.png`, "png palsu", fauzy).id);
  const semua = drive.fileMenurutJenis(fauzy.pengguna, "foto", 0, 1000).item.filter((i) => i.nama.startsWith("hal-"));
  assert.equal(semua.length, 5);
  const h1 = drive.fileMenurutJenis(fauzy.pengguna, "foto", 0, 2);
  const h2 = drive.fileMenurutJenis(fauzy.pengguna, "foto", 2, 2);
  assert.equal(h1.item.length, 2);
  assert.equal(h1.lagi, true);
  assert.equal(h1.total, drive.fileMenurutJenis(fauzy.pengguna, "foto", 0, 10_000).item.length);
  assert.deepEqual([...h1.item, ...h2.item].map((i) => i.id), drive.fileMenurutJenis(fauzy.pengguna, "foto", 0, 4).item.map((i) => i.id));
  const total = drive.fileMenurutJenis(fauzy.pengguna, "foto", 0, 10_000).item.length;
  const akhir = drive.fileMenurutJenis(fauzy.pengguna, "foto", total - 1, 2);
  assert.equal(akhir.item.length, 1);
  assert.equal(akhir.lagi, false);
  assert.ok(ids.every((id) => drive.fileMenurutJenis(fauzy.pengguna, "foto", 0, 10_000).item.some((i) => i.id === id)));
});

test("pratinjau foto: disimpan, ditandai di item, ditolak kalau bukan JPEG/terlalu besar, ikut terhapus", () => {
  const f = unggahFile(null, "besar.jpg", "jpeg palsu", fauzy);
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
  assert.throws(() => unggah.simpanPratinjau(f.id, new Uint8Array([1, 2, 3, 4]), fauzy), /tidak valid/);
  assert.throws(() => unggah.simpanPratinjau(f.id, new Uint8Array(3 * 1024 * 1024).fill(0xff), fauzy), /tidak valid/);
  assert.throws(() => unggah.simpanPratinjau(f.id, jpeg, renasya), (e: { status?: number }) => e.status === 404 || e.status === 403);
  unggah.simpanPratinjau(f.id, jpeg, fauzy);
  assert.ok(existsSync(db.jalurPratinjau(f.id)));
  assert.equal(drive.keKlien(db.itemById(f.id)!).pratinjau, true);
  drive.keSampah(f.id, fauzy);
  drive.hapusPermanen(f.id, fauzy);
  assert.ok(!existsSync(db.jalurPratinjau(f.id)));
});
