import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as db from "./db";
import * as drive from "./drive";
import * as unggah from "./unggah";
import * as bagikan from "./bagikan";
import * as admin from "./admin";
import { cocokSandi } from "./sandi";

const dir = mkdtempSync(join(tmpdir(), "peony-admin-"));
process.env.PEONY_DATA = dir;
process.env.PEONY_SISA_DISK = String(50 * 1024 ** 3);
process.env.ADMIN_EMAIL = "admin@peony.test";
process.env.ADMIN_SANDI_AWAL = "rahasia-awal-123";


let fauzy: { pengguna: number }, renasya: { pengguna: number };
before(() => {
  fauzy = { pengguna: db.penggunaByEmail("fauzyy@gmail.com")!.id };
  renasya = { pengguna: db.penggunaByEmail("renasya@gmail.com")!.id };
});
after(() => { db.tutupDb(); rmSync(dir, { recursive: true, force: true }); });

function unggahFile(induk: string | null, nama: string, isi: string, p: { pengguna: number }) {
  const data = new TextEncoder().encode(isi);
  const { id } = unggah.mulaiUnggah({ induk, nama, ukuran: data.byteLength, mime: "text/plain" }, p);
  unggah.terimaPotongan(id, 0, data, p);
  return unggah.selesaiUnggah(id, p);
}

test("admin pertama dibuat dari .env, terpisah dari akun Drive, wajib ganti password", () => {
  const a = db.adminByEmail("ADMIN@peony.test")!;
  assert.ok(a);
  assert.equal(a.harus_ganti, 1);
  assert.ok(cocokSandi("rahasia-awal-123", a.hash));
  assert.equal(db.penggunaByEmail("admin@peony.test"), undefined, "admin bukan akun Drive");
  assert.equal(admin.daftarPengguna().length, 2);
});

test("buat, ubah, reset password, keluarkan akun", () => {
  assert.throws(() => admin.buatPengguna({ email: "bukan-email", nama: "X" }), { status: 400 });
  assert.throws(() => admin.buatPengguna({ email: "FAUZYY@gmail.com", nama: "X" }), { status: 409 });
  const { pengguna: u, sandi } = admin.buatPengguna({ email: "tamu@peony.test", nama: "  Tamu   Baru " });
  assert.equal(u.nama, "Tamu Baru");
  assert.equal(u.kuota, db.KUOTA_AWAL);
  assert.ok(u.harusGanti);
  assert.ok(sandi.length >= 12 && cocokSandi(sandi, db.penggunaById(u.id)!.hash));

  const ubah = admin.ubahPengguna(u.id, { nama: "Tamu", kuota: 2 * db.GB });
  assert.equal(ubah.nama, "Tamu");
  assert.equal(ubah.kuota, 2 * db.GB);
  assert.throws(() => admin.ubahPengguna(u.id, { email: "renasya@gmail.com" }), { status: 409 });
  assert.throws(() => admin.ubahPengguna(u.id, { kuota: -1 }), { status: 400 });

  const versi = db.penggunaById(u.id)!.versi_sesi;
  const baru = admin.resetSandiPengguna(u.id, "sandi-baru-99");
  assert.equal(baru, "sandi-baru-99");
  const setelah = db.penggunaById(u.id)!;
  assert.ok(cocokSandi("sandi-baru-99", setelah.hash));
  assert.equal(setelah.harus_ganti, 1);
  assert.equal(setelah.versi_sesi, versi + 1, "semua perangkat keluar");
  admin.keluarkanPengguna(u.id);
  assert.equal(db.penggunaById(u.id)!.versi_sesi, versi + 2);
  assert.throws(() => admin.resetSandiPengguna(9999), { status: 404 });
});

test("hapus akun: semua file (juga di disk), berbagi ke akun itu, dan link ikut hilang", () => {
  const { pengguna: u } = admin.buatPengguna({ email: "hapus@peony.test", nama: "Hapus" });
  db.dbs().prepare("UPDATE pengguna SET harus_ganti = 0 WHERE id = ?").run(u.id);
  const p = { pengguna: u.id };
  const f = drive.buatFolder(null, "Album", p);
  const sub = drive.buatFolder(f.id, "Sub", p);
  const file = unggahFile(sub.id, "a.txt", "isi", p);
  bagikan.aturTautan(f.id, "lihat", null, p);
  const punyaFauzy = drive.buatFolder(null, "Untuk tamu", fauzy);
  bagikan.aturOrang(punyaFauzy.id, "hapus@peony.test", "edit", fauzy);
  assert.ok(existsSync(db.jalurBerkas(file.id)));

  assert.deepEqual(admin.hapusPengguna(u.id), { file: 1 });
  assert.equal(db.penggunaById(u.id), undefined);
  assert.equal(db.itemById(f.id), undefined);
  assert.equal(db.itemById(file.id), undefined);
  assert.ok(!existsSync(db.jalurBerkas(file.id)), "file di disk ikut terhapus");
  assert.equal(admin.daftarTautan().filter((t) => t.item === f.id).length, 0);
  assert.equal(admin.daftarBagi().filter((b) => b.email === "hapus@peony.test").length, 0);
  assert.ok(db.itemById(punyaFauzy.id), "folder akun lain tetap ada");
});

test("admin melihat & mengelola file akun mana pun (bypass)", () => {
  const f = drive.buatFolder(null, "Privat Renasya", renasya);
  const file = unggahFile(f.id, "diary.txt", "rahasia", renasya);
  // jelajah akar akun & isi folder
  const akar = admin.daftarItem({ tampil: "jelajah", pemilik: renasya.pengguna });
  assert.ok(akar.item.some((i) => i.id === f.id));
  const isi = admin.daftarItem({ tampil: "jelajah", induk: f.id });
  assert.deepEqual(isi.item.map((i) => i.nama), ["diary.txt"]);
  assert.deepEqual(isi.jalur.map((j) => j.nama), ["Renasya", "Privat Renasya"]);
  assert.equal(isi.item[0].pemilikNama, "Renasya");
  // cari lintas akun
  assert.ok(admin.daftarItem({ tampil: "semua", q: "diary" }).item.some((i) => i.id === file.id));
  // ganti nama & sampah atas nama pemilik
  const { p } = admin.sebagaiPemilik(file.id);
  drive.gantiNama(file.id, "catatan.txt", p);
  drive.keSampah(f.id, p);
  const sampah = admin.daftarItem({ tampil: "sampah" });
  assert.ok(sampah.item.some((i) => i.id === f.id));
  assert.ok(!sampah.item.some((i) => i.id === file.id), "isi folder yang dibuang tidak didaftar terpisah");
  drive.pulihkan(f.id, admin.sebagaiPemilik(f.id).p);
  assert.ok(!admin.daftarItem({ tampil: "sampah" }).item.some((i) => i.id === f.id));
  // hapus permanen tanpa ke sampah dulu
  assert.deepEqual(admin.hapusPaksa(f.id), { file: 1 });
  assert.equal(db.itemById(file.id), undefined);
  assert.throws(() => admin.hapusPaksa(f.id), { status: 404 });
});

test("pindah pemilik: folder beserta isinya pindah ke akar akun lain", () => {
  const f = drive.buatFolder(null, "Hadiah", fauzy);
  const sub = drive.buatFolder(f.id, "Isi", fauzy);
  const file = unggahFile(sub.id, "kado.txt", "abc", fauzy);
  bagikan.aturOrang(f.id, "renasya@gmail.com", "lihat", fauzy);
  admin.pindahPemilik(sub.id, renasya.pengguna);
  assert.equal(db.itemById(sub.id)!.pemilik, renasya.pengguna);
  assert.equal(db.itemById(sub.id)!.induk, null);
  assert.equal(db.itemById(file.id)!.pemilik, renasya.pengguna);
  assert.ok(drive.isiFolder(null, renasya).item.some((i) => i.id === sub.id));
  admin.pindahPemilik(f.id, renasya.pengguna);
  assert.equal(admin.daftarBagi().filter((b) => b.item === f.id).length, 0, "berbagi ke pemilik baru dibuang");
});

test("daftar berbagi & link, dan tandai link yang sudah tidak berlaku", () => {
  const f = drive.buatFolder(null, "Bersama", fauzy);
  bagikan.aturOrang(f.id, "renasya@gmail.com", "edit", fauzy);
  bagikan.aturTautan(f.id, "lihat", null, fauzy);
  const b = admin.daftarBagi().find((x) => x.item === f.id)!;
  assert.equal(b.penggunaNama, "Renasya");
  assert.equal(b.pemilik, "Fauzy");
  assert.equal(b.peran, "edit");
  assert.equal(admin.daftarTautan().find((t) => t.item === f.id)!.berlaku, true);
  drive.keSampah(f.id, fauzy);
  assert.equal(admin.daftarTautan().find((t) => t.item === f.id)!.berlaku, false);
});

test("ringkasan & akun admin", () => {
  const r = admin.ringkasan();
  assert.ok(r.total.file >= 1);
  assert.equal(r.pengguna.length, 3, "fauzy, renasya, tamu");
  const a = db.adminByEmail("admin@peony.test")!;
  const { admin: baru, sandi } = admin.buatAdmin({ email: "kedua@peony.test", nama: "Kedua" });
  assert.ok(sandi.length >= 12);
  assert.throws(() => admin.buatAdmin({ email: "KEDUA@peony.test", nama: "X" }), { status: 409 });
  assert.throws(() => admin.hapusAdmin(a.id, a.id), { status: 400 });
  admin.hapusAdmin(baru.id, a.id);
  assert.equal(admin.daftarAdmin().length, 1);
  assert.throws(() => admin.gantiSandiAdmin(a.id, "password"), { status: 400 });
  admin.gantiSandiAdmin(a.id, "admin-baru-2026");
  const s = db.adminById(a.id)!;
  assert.equal(s.harus_ganti, 0);
  assert.ok(cocokSandi("admin-baru-2026", s.hash));
});
