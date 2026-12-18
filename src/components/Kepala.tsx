"use client";
// Kepala halaman persis Navo:
//  - Kepala      : tombol bulat putih (kembali) · judul di tengah · tombol bulat kanan (opsional)
//  - KepalaBesar : judul besar rata kiri untuk halaman tab (Folder, Akun) + aksi kanan
import Ikon, { type NamaIkon } from "./Ikon";

export default function Kepala({ judul, onKembali, kanan }: { judul: string; onKembali?: () => void; kanan?: React.ReactNode }) {
  return (
    <header className="kepala">
      {onKembali ? <TombolBulat ikon="kembali" label="Kembali" onClick={onKembali} /> : <span className="kepala-kosong" />}
      <h1>{judul}</h1>
      {kanan ?? <span className="kepala-kosong" />}
    </header>
  );
}

export function KepalaBesar({ judul, kanan }: { judul: string; kanan?: React.ReactNode }) {
  return (
    <header className="kepala-halaman">
      <h1>{judul}</h1>
      {kanan}
    </header>
  );
}

export function TombolBulat({ ikon, label, onClick, aktif }: { ikon: NamaIkon; label: string; onClick: () => void; aktif?: boolean }) {
  return (
    <button type="button" className={`tombol-bulat ${aktif ? "tombol-bulat--aktif" : ""}`} onClick={onClick} aria-label={label}>
      <Ikon nama={ikon} ukuran={22} />
    </button>
  );
}
