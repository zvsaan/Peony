"use client";
// Ajakan memasang Peony sebagai aplikasi (PWA) di halaman masuk.
// Android (Chrome/Edge/Samsung): tombol "Pasang sekarang" memanggil dialog pasang bawaan browser.
// iPhone/iPad: Apple tidak menyediakan tombol pasang untuk web, jadi tampilkan langkah lewat menu Bagikan.
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Lembar } from "./Lembar";
import Ikon, { type NamaIkon } from "./Ikon";

type AcaraPasang = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type Platform = "ios" | "android" | "lain";

const KUNCI = "peony:pasang-nanti";
let tertunda: AcaraPasang | null = null;
let terpasang = false;
const pendengar = new Set<() => void>();
const kabari = () => pendengar.forEach((f) => f());
if (typeof window !== "undefined") {
  // didengar sejak modul dimuat, supaya acara yang datang sebelum React siap tidak terlewat
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); tertunda = e as AcaraPasang; kabari(); });
  window.addEventListener("appinstalled", () => { tertunda = null; terpasang = true; kabari(); });
}
const langganan = (f: () => void) => { pendengar.add(f); return () => { pendengar.delete(f); }; };
const diam = () => () => {};

function platform(): Platform {
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  return /Android/i.test(ua) ? "android" : "lain";
}
const sudahAplikasi = () =>
  terpasang || matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

const LANGKAH: Record<"ios" | "android", { teks: React.ReactNode; ikon: NamaIkon }[]> = {
  ios: [
    { teks: <>Ketuk tombol <b>Bagikan</b> di bilah Safari</>, ikon: "bagikanIos" },
    { teks: <>Gulir ke bawah, pilih <b>Tambah ke Layar Utama</b></>, ikon: "tambahKotak" },
    { teks: <>Ketuk <b>Tambah</b> di pojok kanan atas</>, ikon: "centang" },
  ],
  android: [
    { teks: <>Ketuk menu <b>⋮</b> di pojok kanan atas browser</>, ikon: "titikTegak" },
    { teks: <>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b></>, ikon: "ponsel" },
    { teks: <>Ketuk <b>Instal</b></>, ikon: "centang" },
  ],
};

export default function PasangAplikasi() {
  const acara = useSyncExternalStore(langganan, () => tertunda, () => null);
  const sudah = useSyncExternalStore(langganan, sudahAplikasi, () => true);
  const os = useSyncExternalStore(diam, platform, (): Platform => "lain");
  const [buka, aturBuka] = useState(false);

  // muncul sendiri sekali di HP; setelah ditutup, tinggal lewat tombol di bawah form
  useEffect(() => {
    if (sudah || os === "lain" || localStorage.getItem(KUNCI)) return;
    const t = setTimeout(() => aturBuka(true), 1200);
    return () => clearTimeout(t);
  }, [sudah, os]);

  const tutup = useCallback(() => { localStorage.setItem(KUNCI, "1"); aturBuka(false); }, []);
  const pasang = async () => {
    if (!acara) return;
    await acara.prompt();
    const { outcome } = await acara.userChoice;
    tertunda = null; // satu acara hanya bisa dipakai sekali
    kabari();
    if (outcome === "accepted") tutup();
  };

  if (sudah || (os === "lain" && !acara)) return null;
  return (
    <>
      <button type="button" className="masuk-pasang" onClick={() => aturBuka(true)}>
        <Ikon nama="ponsel" ukuran={18} /> Pasang Peony di HP
      </button>
      <Lembar buka={buka} onTutup={tutup} judul="Pasang Peony" judulTersembunyi>
        <div className="pasang-kepala">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon-192.png" alt="" width={60} height={60} />
          <div>
            <b>Pasang Peony di HP</b>
            <small>Buka langsung dari layar utama, layar penuh tanpa bilah browser.</small>
          </div>
        </div>
        {acara ? (
          <>
            <button type="button" className="tombol tombol--penuh" onClick={pasang}>
              <Ikon nama="unduh" ukuran={20} /> Pasang sekarang
            </button>
            <button type="button" className="lembar-keluar" onClick={tutup}>Nanti saja</button>
          </>
        ) : (
          <>
            <ol className="pasang-langkah">
              {LANGKAH[os === "ios" ? "ios" : "android"].map((l, i) => (
                <li key={i}>
                  <span className="pasang-nomor">{i + 1}</span>
                  <span className="pasang-teks">{l.teks}</span>
                  <span className="pasang-ikon"><Ikon nama={l.ikon} ukuran={20} /></span>
                </li>
              ))}
            </ol>
            {os === "ios" && <p className="petunjuk pasang-catatan">Paling lancar lewat Safari. Di Chrome, tombol Bagikan ada di kanan atas.</p>}
            <button type="button" className="tombol tombol--penuh" onClick={tutup}>Oke, mengerti</button>
          </>
        )}
      </Lembar>
    </>
  );
}
