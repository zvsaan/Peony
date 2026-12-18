"use client";
// Kolom password dengan tombol mata di dalam kolom: ketuk untuk menampilkan / menyembunyikan isinya.
import { useState } from "react";
import Ikon from "./Ikon";

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "className">;

export default function IsianSandi(props: Props) {
  const [lihat, aturLihat] = useState(false);
  return (
    <span className="isian-sandi">
      <input {...props} className="isian" type={lihat ? "text" : "password"} />
      <button type="button" className="isian-mata" onClick={() => aturLihat((v) => !v)}
        aria-label={lihat ? "Sembunyikan password" : "Tampilkan password"} aria-pressed={lihat}>
        <Ikon nama={lihat ? "mataTutup" : "mata"} ukuran={20} />
      </button>
    </span>
  );
}
