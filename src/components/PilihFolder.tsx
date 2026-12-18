"use client";
// Pilih folder tujuan untuk "Pindahkan": jelajah folder milik sendiri, lalu "Pindah ke sini".
import { useEffect, useState } from "react";
import type { IsiFolder } from "@/lib/drive";
import { api, type ItemKlien } from "./klien";
import { Lembar } from "./Lembar";
import Ikon from "./Ikon";
import { warnaFolder } from "./Item";

export default function PilihFolder({ item, onTutup, onPilih }: { item: ItemKlien | null; onTutup: () => void; onPilih: (tujuan: string | null) => Promise<void> }) {
  const [di, aturDi] = useState<string | null>(null);
  const [isi, aturIsi] = useState<IsiFolder | null>(null);
  const [galat, aturGalat] = useState("");
  const [sibuk, aturSibuk] = useState(false);

  useEffect(() => {
    if (!item) return;
    let batal = false;
    api<IsiFolder>(`/api/folder${di ? `?id=${di}` : ""}`).then((x) => { if (!batal) aturIsi(x); }).catch((e: Error) => { if (!batal) aturGalat(e.message); });
    return () => { batal = true; };
  }, [item, di]);
  // lembar ditutup: mulai lagi dari akar saat dibuka berikutnya
  useEffect(() => {
    if (item) return;
    const t = setTimeout(() => { aturDi(null); aturIsi(null); aturGalat(""); }, 0);
    return () => clearTimeout(t);
  }, [item]);

  const folder = isi?.item.filter((i) => i.jenis === "folder" && i.id !== item?.id) ?? [];
  const sudahDiSini = (item?.induk ?? null) === di;
  return (
    <Lembar buka={!!item} onTutup={onTutup} judul={`Pindahkan "${item?.nama ?? ""}"`} lebar>
      <div className="pilih-folder">
        <div className="pilih-jalur">
          {di && <button type="button" className="tombol-bulat" onClick={() => aturDi(isi?.jalur.at(-2)?.id ?? null)} aria-label="Folder atas"><Ikon nama="kembali" ukuran={18} /></button>}
          <b className="potong">{isi?.jalur.at(-1)?.nama ?? "Drive saya"}</b>
        </div>
        <ul className="pilih-daftar">
          {folder.map((f) => (
            <li key={f.id}>
              <button type="button" onClick={() => aturDi(f.id)}>
                <span style={{ color: warnaFolder(f.nama) }}><Ikon nama="folder" ukuran={22} /></span>
                <span className="potong">{f.nama}</span>
                <Ikon nama="maju" ukuran={16} className="redup" />
              </button>
            </li>
          ))}
          {isi && !folder.length && <li className="pilih-kosong">Tidak ada folder di sini</li>}
        </ul>
        {galat && <p className="pesan-galat">{galat}</p>}
        <div className="dialog-aksi">
          <button type="button" className="tombol tombol--lunak" onClick={onTutup}>Batal</button>
          <button type="button" className="tombol" disabled={sibuk || sudahDiSini || !isi} onClick={async () => {
            aturSibuk(true); aturGalat("");
            try { await onPilih(di); onTutup(); } catch (e) { aturGalat((e as Error).message); } finally { aturSibuk(false); }
          }}>{sudahDiSini ? "Sudah di sini" : "Pindah ke sini"}</button>
        </div>
      </div>
    </Lembar>
  );
}
