// Sesi login: JWT HS256 di cookie httpOnly. versi_sesi naik saat ganti password → sesi lama tidak berlaku.
// .env: AUTH_SECRET (≥ 32 karakter).
import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { adminById, penggunaById, type Admin, type Pengguna } from "./db";
import { Galat, type Pelaku } from "./akses";

const NAMA_COOKIE = "peony_sesi";
const UMUR_DETIK = 60 * 60 * 24 * 60;

function kunci() {
  const rahasia = process.env.AUTH_SECRET;
  if (!rahasia || rahasia.length < 32) throw new Error("AUTH_SECRET belum diisi (minimal 32 karakter) di .env");
  return new TextEncoder().encode(rahasia);
}

export async function buatSesi(u: Pengguna) {
  const token = await new SignJWT({ v: u.versi_sesi }).setProtectedHeader({ alg: "HS256" }).setSubject(String(u.id))
    .setIssuedAt().setExpirationTime(`${UMUR_DETIK}s`).sign(kunci());
  const h = await headers();
  const https = h.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https";
  (await cookies()).set(NAMA_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: https, path: "/", maxAge: UMUR_DETIK });
}

export async function hapusSesi() {
  (await cookies()).delete(NAMA_COOKIE);
}

/** Pengguna yang sedang masuk, atau null. */
export async function penggunaSesi(): Promise<Pengguna | null> {
  const token = (await cookies()).get(NAMA_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, kunci(), { algorithms: ["HS256"] });
    if (payload.aud !== undefined) return null; // token admin tidak berlaku sebagai sesi pengguna
    const u = penggunaById(Number(payload.sub));
    return u && u.versi_sesi === payload.v ? u : null;
  } catch {
    return null;
  }
}

/** Untuk API: wajib masuk dan sudah mengganti password awal. */
export async function wajibMasuk(bolehSandiAwal = false): Promise<Pengguna> {
  const u = await penggunaSesi();
  if (!u) throw new Galat(401, "Masuk dulu.");
  if (u.harus_ganti && !bolehSandiAwal) throw new Galat(403, "Ganti password dulu.");
  return u;
}

/** Pelaku permintaan: tamu bertautan (?t=token) atau pengguna yang masuk. */
export async function pelakuDari(req: Request): Promise<Pelaku> {
  const t = new URL(req.url).searchParams.get("t");
  if (t) return { token: t };
  return { pengguna: (await wajibMasuk()).id };
}

// ---- Sesi admin: cookie & audience sendiri, jadi tidak bisa tertukar dengan sesi pengguna Drive ----
const COOKIE_ADMIN = "peony_admin";
const UMUR_ADMIN = 60 * 60 * 24 * 7;

export async function buatSesiAdmin(a: Admin) {
  const token = await new SignJWT({ v: a.versi_sesi }).setProtectedHeader({ alg: "HS256" }).setSubject(String(a.id)).setAudience("admin")
    .setIssuedAt().setExpirationTime(`${UMUR_ADMIN}s`).sign(kunci());
  const h = await headers();
  const https = h.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https";
  (await cookies()).set(COOKIE_ADMIN, token, { httpOnly: true, sameSite: "strict", secure: https, path: "/", maxAge: UMUR_ADMIN });
}

export async function hapusSesiAdmin() {
  (await cookies()).delete(COOKIE_ADMIN);
}

export async function adminSesi(): Promise<Admin | null> {
  const token = (await cookies()).get(COOKIE_ADMIN)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, kunci(), { algorithms: ["HS256"], audience: "admin" });
    const a = adminById(Number(payload.sub));
    return a && a.versi_sesi === payload.v ? a : null;
  } catch {
    return null;
  }
}

/** Untuk API admin: wajib masuk sebagai admin dan sudah mengganti password awal. */
export async function wajibAdmin(bolehSandiAwal = false): Promise<Admin> {
  const a = await adminSesi();
  if (!a) throw new Galat(401, "Masuk sebagai admin dulu.");
  if (a.harus_ganti && !bolehSandiAwal) throw new Galat(403, "Ganti password admin dulu.");
  return a;
}
