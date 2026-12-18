"use client";
// Pembantu fetch di browser + penyegar data: setelah ada perubahan, panggil segarkan() dan semua useData memuat ulang.
import { useCallback, useEffect, useRef, useState } from "react";
import type { ItemKlien } from "@/lib/drive";

export type { ItemKlien };

export class GalatApi extends Error {
  constructor(public status: number, pesan: string) { super(pesan); }
}

export async function api<T = unknown>(url: string, opsi: { metode?: string; json?: unknown; body?: BodyInit; sinyal?: AbortSignal } = {}): Promise<T> {
  const r = await fetch(url, {
    method: opsi.metode ?? (opsi.json !== undefined ? "POST" : "GET"),
    headers: opsi.json !== undefined ? { "content-type": "application/json" } : undefined,
    body: opsi.json !== undefined ? JSON.stringify(opsi.json) : opsi.body,
    signal: opsi.sinyal,
    cache: "no-store",
  });
  const data = await r.json().catch(() => null);
  if (!r.ok) {
    // sesi habis → ke halaman masuk; kecuali tamu (t=) dan percobaan masuk itu sendiri (password salah = 401)
    if (r.status === 401 && !url.includes("t=") && !url.startsWith("/api/masuk")) window.location.assign("/masuk");
    throw new GalatApi(r.status, (data as { galat?: string } | null)?.galat ?? "Gagal terhubung. Coba lagi.");
  }
  return data as T;
}

/** Tambahkan token tamu (?t=) ke URL API kalau sedang membuka tautan bagikan. */
export const denganToken = (url: string, t?: string | null) => (t ? `${url}${url.includes("?") ? "&" : "?"}t=${encodeURIComponent(t)}` : url);

const ACARA = "peony:segar";
export const segarkan = () => window.dispatchEvent(new Event(ACARA));

/** Muat data dari API; ikut memuat ulang saat segarkan() dipanggil atau tab kembali dibuka. */
export function useData<T>(url: string | null) {
  // data disimpan bersama URL-nya: saat pindah folder, isi folder lama tidak ikut tampil
  const [hasil, aturHasil] = useState<{ url: string; data: T | null; galat: GalatApi | null } | null>(null);
  const urutan = useRef(0);
  const muat = useCallback(() => {
    if (!url) return;
    const n = ++urutan.current;
    api<T>(url)
      .then((d) => { if (n === urutan.current) aturHasil({ url, data: d, galat: null }); })
      .catch((e: GalatApi) => { if (n === urutan.current) aturHasil((h) => ({ url, data: h?.url === url ? h.data : null, galat: e })); });
  }, [url]);
  useEffect(() => {
    muat();
    const lihat = () => { if (document.visibilityState === "visible") muat(); };
    window.addEventListener(ACARA, muat);
    document.addEventListener("visibilitychange", lihat);
    return () => { window.removeEventListener(ACARA, muat); document.removeEventListener("visibilitychange", lihat); };
  }, [muat]);
  const cocok = hasil && hasil.url === url ? hasil : null;
  return { data: cocok?.data ?? null, galat: cocok?.galat ?? null, muat };
}

/** Waktu sekarang yang ikut berjalan (untuk "5 menit lalu"); null saat render pertama supaya tidak beda dengan server. */
export function useKini(selang = 60_000) {
  const [kini, aturKini] = useState<number | null>(null);
  useEffect(() => {
    const f = () => aturKini(Date.now());
    const awal = setTimeout(f, 0);
    const t = setInterval(f, selang);
    return () => { clearTimeout(awal); clearInterval(t); };
  }, [selang]);
  return kini;
}
