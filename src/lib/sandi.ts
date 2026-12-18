// Hash password dengan scrypt bawaan Node (tanpa dependensi). Format: scrypt$<salt>$<hash>, base64url.
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const PANJANG = 32;
const OPSI = { N: 16384, r: 8, p: 1 };

export function hashSandi(sandi: string): string {
  const garam = randomBytes(16);
  const h = scryptSync(sandi.normalize("NFKC"), garam, PANJANG, OPSI);
  return `scrypt$${garam.toString("base64url")}$${h.toString("base64url")}`;
}

export function cocokSandi(sandi: string, simpanan: string): boolean {
  const [alg, garam, h] = simpanan.split("$");
  if (alg !== "scrypt" || !garam || !h) return false;
  const harap = Buffer.from(h, "base64url");
  const hasil = scryptSync(sandi.normalize("NFKC"), Buffer.from(garam, "base64url"), harap.length, OPSI);
  return timingSafeEqual(hasil, harap);
}

/** Pesan kesalahan untuk password baru, atau null kalau boleh. */
export function cekSandiBaru(baru: string): string | null {
  if (baru.length < 8) return "Password minimal 8 karakter.";
  if (baru.length > 200) return "Password terlalu panjang.";
  if (/^password$/i.test(baru) || /^(.)\1+$/.test(baru) || /^(12345678|123456789|1234567890|qwertyuiop?)$/i.test(baru)) return "Password ini terlalu gampang ditebak.";
  return null;
}
