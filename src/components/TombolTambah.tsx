"use client";
// Tombol + bulat (seperti contoh): unggah foto & video, unggah file, folder baru — ke folder yang sedang dibuka.
import { useState } from "react";
import { api, denganToken, segarkan } from "./klien";
import { DialogNama, Lembar, TombolLembar, useToast } from "./Lembar";
import { useUnggah } from "./Unggahan";
import Ikon from "./Ikon";

export default function TombolTambah({ induk, t, mengambang }: { induk: string | null; t?: string | null; mengambang?: boolean }) {
  const [buka, aturBuka] = useState(false);
  const [folderBaru, aturFolderBaru] = useState(false);
  const { pilih } = useUnggah();
  const toast = useToast();
  return (
    <>
      <button type="button" className={`fab ${mengambang ? "fab--mengambang" : ""}`} onClick={() => aturBuka(true)} aria-label="Tambah">
        <Ikon nama="tambah" ukuran={30} />
      </button>
      <Lembar buka={buka} onTutup={() => aturBuka(false)} judul="Tambah">
        <div className="menu-daftar">
          <TombolLembar ikon="foto" label="Unggah foto & video" onClick={() => { aturBuka(false); pilih(induk, t, true); }} />
          <TombolLembar ikon="unggah" label="Unggah file" ket="Maksimal 200 MB per file" onClick={() => { aturBuka(false); pilih(induk, t); }} />
          <TombolLembar ikon="folder" label="Folder baru" onClick={() => { aturBuka(false); aturFolderBaru(true); }} />
        </div>
      </Lembar>
      <DialogNama buka={folderBaru} judul="Folder baru" awal="Folder tanpa judul" tombol="Buat" onTutup={() => aturFolderBaru(false)}
        onSimpan={async (nama) => { await api(denganToken("/api/folder", t), { json: { induk, nama } }); toast("Folder dibuat"); segarkan(); }} />
    </>
  );
}
