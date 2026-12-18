import { test } from "node:test";
import assert from "node:assert/strict";
import { bolehInline, jenisFile, pisahEkstensi, rapikanNama, ukuranTeks, waktuRelatif } from "./format";
import { cekSandiBaru, cocokSandi, hashSandi } from "./sandi";

test("ukuran ditulis gaya Indonesia", () => {
  assert.equal(ukuranTeks(0), "0 B");
  assert.equal(ukuranTeks(1536), "1,5 KB");
  assert.equal(ukuranTeks(2.6 * 1024 ** 2), "2,6 MB");
  assert.equal(ukuranTeks(7 * 1024 ** 3), "7 GB");
  assert.equal(ukuranTeks(150 * 1024 ** 2), "150 MB");
});

test("jenis file dari mime atau ekstensi", () => {
  assert.equal(jenisFile("image/jpeg", "a.jpg"), "foto");
  assert.equal(jenisFile(null, "IMG_0001.HEIC"), "foto");
  assert.equal(jenisFile("video/quicktime", "a.mov"), "video");
  assert.equal(jenisFile("application/pdf", "a.pdf"), "dokumen");
  assert.equal(jenisFile("application/vnd.openxmlformats-officedocument.wordprocessingml.document", "a.docx"), "dokumen");
  assert.equal(jenisFile("application/zip", "a.zip"), "lainnya");
});

test("hanya jenis aman yang tampil langsung di browser", () => {
  assert.ok(bolehInline("image/png"));
  assert.ok(bolehInline("video/mp4"));
  assert.ok(!bolehInline("image/svg+xml"), "SVG bisa berisi skrip");
  assert.ok(!bolehInline("text/html"));
  assert.ok(!bolehInline(null));
});

test("nama file dirapikan, nama berbahaya ditolak", () => {
  assert.equal(rapikanNama("  foto   liburan.jpg "), "foto liburan.jpg");
  assert.equal(rapikanNama("a/b"), null);
  assert.equal(rapikanNama(".."), null);
  assert.equal(rapikanNama("   "), null);
  assert.deepEqual(pisahEkstensi("foto.liburan.jpeg"), ["foto.liburan", ".jpeg"]);
  assert.deepEqual(pisahEkstensi(".env"), [".env", ""]);
});

test("waktu relatif", () => {
  const k = Date.UTC(2026, 11, 18, 5);
  assert.equal(waktuRelatif(k - 30_000, k), "baru saja");
  assert.equal(waktuRelatif(k - 5 * 60_000, k), "5 menit lalu");
  assert.equal(waktuRelatif(k - 26 * 3_600_000, k), "kemarin");
  assert.equal(waktuRelatif(Date.UTC(2026, 10, 2, 5), k), "2 Nov 2026");
});

test("password: hash scrypt & aturan password baru", () => {
  const h = hashSandi("rahasia-peony");
  assert.ok(cocokSandi("rahasia-peony", h));
  assert.ok(!cocokSandi("rahasia-peonY", h));
  assert.ok(cekSandiBaru("password"));
  assert.ok(cekSandiBaru("pendek"));
  assert.equal(cekSandiBaru("bunga-peony-2026"), null);
});
