"use client";
// Form ganti password (dipakai di halaman wajib ganti setelah login pertama dan di Pengaturan).
import { useState } from "react";
import { api } from "./klien";

export function FormSandi({ tanyaLama, onSelesai }: { tanyaLama: boolean; onSelesai: () => void }) {
  const [lama, aturLama] = useState("");
  const [baru, aturBaru] = useState("");
  const [ulang, aturUlang] = useState("");
  const [lihat, aturLihat] = useState(false);
  const [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState("");
  const jenis = lihat ? "text" : "password";
  return (
    <form className="form" onSubmit={async (e) => {
      e.preventDefault();
      if (baru !== ulang) { aturGalat("Ulangi password baru dengan sama persis."); return; }
      aturSibuk(true); aturGalat("");
      try { await api("/api/sandi", { json: { lama: tanyaLama ? lama : undefined, baru } }); onSelesai(); }
      catch (x) { aturGalat((x as Error).message); }
      finally { aturSibuk(false); }
    }}>
      {tanyaLama && (
        <label className="label">Password lama
          <input className="isian" type={jenis} value={lama} onChange={(e) => aturLama(e.target.value)} autoComplete="current-password" required />
        </label>
      )}
      <label className="label">Password baru
        <input className="isian" type={jenis} value={baru} onChange={(e) => aturBaru(e.target.value)} autoComplete="new-password" minLength={8} required />
      </label>
      <label className="label">Ulangi password baru
        <input className="isian" type={jenis} value={ulang} onChange={(e) => aturUlang(e.target.value)} autoComplete="new-password" minLength={8} required />
      </label>
      <label className="centang"><input type="checkbox" checked={lihat} onChange={(e) => aturLihat(e.target.checked)} /> Tampilkan password</label>
      <p className="petunjuk">Minimal 8 karakter, jangan yang gampang ditebak.</p>
      {galat && <p className="pesan-galat" role="alert">{galat}</p>}
      <button type="submit" className="tombol tombol--penuh" disabled={sibuk}>{sibuk ? "Menyimpan…" : "Simpan password"}</button>
    </form>
  );
}
