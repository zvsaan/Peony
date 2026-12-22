"use client";
// Form ganti password (lembar wajib ganti setelah login pertama di Beranda, dan menu Akun).
import { useState } from "react";
import { api } from "./klien";
import IsianSandi from "./IsianSandi";

export function FormSandi({ tanyaLama, onSelesai, tombol = "Simpan password", url = "/api/sandi" }: { tanyaLama: boolean; onSelesai: () => void; tombol?: string; url?: string }) {
  const [lama, aturLama] = useState("");
  const [baru, aturBaru] = useState("");
  const [ulang, aturUlang] = useState("");
  const [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState("");
  return (
    <form className="form" onSubmit={async (e) => {
      e.preventDefault();
      if (baru !== ulang) { aturGalat("Ulangi password baru dengan sama persis."); return; }
      aturSibuk(true); aturGalat("");
      try { await api(url, { json: { lama: tanyaLama ? lama : undefined, baru } }); onSelesai(); }
      catch (x) { aturGalat((x as Error).message); }
      finally { aturSibuk(false); }
    }}>
      {tanyaLama && (
        <label className="label">Password lama
          <IsianSandi value={lama} onChange={(e) => aturLama(e.target.value)} autoComplete="current-password" required />
        </label>
      )}
      <label className="label">Password baru
        <IsianSandi value={baru} onChange={(e) => aturBaru(e.target.value)} autoComplete="new-password" minLength={8} required />
      </label>
      <label className="label">Ulangi password baru
        <IsianSandi value={ulang} onChange={(e) => aturUlang(e.target.value)} autoComplete="new-password" minLength={8} required />
      </label>
      <p className="petunjuk">Minimal 8 karakter, jangan yang gampang ditebak.</p>
      {galat && <p className="pesan-galat" role="alert">{galat}</p>}
      <button type="submit" className="tombol tombol--penuh" disabled={sibuk}>{sibuk ? "Menyimpan…" : tombol}</button>
    </form>
  );
}
