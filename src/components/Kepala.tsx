"use client";
// Kepala halaman gaya contoh: baris atas (kembali + aksi kanan), lalu judul besar rata kiri dan jalur di bawahnya.
import Ikon from "./Ikon";

export default function Kepala({ judul, onKembali, kanan, bawah }: { judul: string; onKembali?: () => void; kanan?: React.ReactNode; bawah?: React.ReactNode }) {
  return (
    <header className="kepala">
      {(onKembali || kanan) && (
        <div className="kepala-atas">
          {onKembali ? <button type="button" className="tombol-ikon" onClick={onKembali} aria-label="Kembali"><Ikon nama="kembali" ukuran={22} /></button> : <span />}
          <div className="kepala-kanan">{kanan}</div>
        </div>
      )}
      <h1 className="judul-besar potong">{judul}</h1>
      {bawah}
    </header>
  );
}
