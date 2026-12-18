"use client";
// Isi satu folder: kepala dengan tombol kembali, jalur, kartu folder (grid) lalu daftar file.
// Dipakai di /folder (Drive saya), /folder/[id], dan /s/[token] (tamu bertautan, t = token).
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { IsiFolder } from "@/lib/drive";
import { denganToken, useData } from "./klien";
import { useAksiItem } from "./AksiItem";
import { BarisItem, Kerangka, KartuFolder, Kosong } from "./Item";
import { useUnggah } from "./Unggahan";
import { useFolderAktif } from "./Penyedia";
import TombolTambah from "./TombolTambah";
import Ikon from "./Ikon";

export default function Penjelajah({ id, t, akarTautan, hrefFolder }: {
  id: string | null; t?: string; akarTautan?: string; hrefFolder: (id: string | null) => string;
}) {
  const router = useRouter();
  const { data, galat } = useData<IsiFolder>(denganToken(`/api/folder${id ? `?id=${encodeURIComponent(id)}` : ""}`, t));
  const { kirim } = useUnggah();
  const { atur } = useFolderAktif();
  const [seret, aturSeret] = useState(false);
  const peran = data?.peran ?? "lihat";
  const bisaTambah = peran !== "lihat";
  const items = data?.item ?? [];
  const aksi = useAksiItem({ daftar: items, peran: () => peran, folderHref: (x) => hrefFolder(x), t, akarTautan });

  // tombol + di menu bawah mengunggah ke folder ini
  useEffect(() => {
    if (t) return;
    atur({ id, bisaTambah: !data || bisaTambah });
    return () => atur({ id: null, bisaTambah: true });
  }, [t, id, data, bisaTambah, atur]);

  const folder = items.filter((i) => i.jenis === "folder");
  const file = items.filter((i) => i.jenis === "file");
  const jalur = data?.jalur ?? [];
  const induk = jalur.length > 1 ? jalur[jalur.length - 2] : null;
  const judul = data?.folder?.nama ?? (id ? "" : "Drive saya");

  return (
    <div className={`halaman ${seret ? "halaman--seret" : ""}`}
      onDragOver={(e) => { if (bisaTambah && e.dataTransfer.types.includes("Files")) { e.preventDefault(); aturSeret(true); } }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) aturSeret(false); }}
      onDrop={(e) => { e.preventDefault(); aturSeret(false); if (bisaTambah) kirim([...e.dataTransfer.files], id, t); }}>
      <header className="kepala-halaman">
        {(id || !t) && (
          <button type="button" className="tombol-bulat" aria-label="Kembali"
            onClick={() => (induk ? router.push(hrefFolder(induk.id)) : id && !t ? router.push("/folder") : router.push("/"))}>
            <Ikon nama="kembali" ukuran={22} />
          </button>
        )}
        <h1 className="potong">{judul}</h1>
        {data?.folder && (peran !== "lihat" || !t) && data.folder.id !== akarTautan
          ? <button type="button" className="tombol-bulat" aria-label="Menu folder" onClick={() => aksi.menu(data.folder!)}><Ikon nama="titik" ukuran={20} /></button>
          : <span className="tombol-bulat tombol-bulat--kosong" aria-hidden="true" />}
      </header>

      {jalur.length > 1 && (
        <nav className="jalur" aria-label="Lokasi folder">
          {jalur.map((j, i) => (
            <span key={j.id ?? "akar"}>
              {i > 0 && <Ikon nama="maju" ukuran={12} className="redup" />}
              {i < jalur.length - 1 ? <button type="button" onClick={() => router.push(hrefFolder(j.id))}>{j.nama}</button> : <b>{j.nama}</b>}
            </span>
          ))}
        </nav>
      )}
      {t && <p className="pita-tamu"><Ikon nama={peran === "edit" ? "pensil" : "mata"} ukuran={16} />{peran === "edit" ? "Kamu bisa melihat dan mengedit folder ini" : "Kamu bisa melihat dan mengunduh isi folder ini"}</p>}

      {galat ? <Kosong ikon="folder" judul="Folder tidak bisa dibuka" isi={galat.message} />
        : !data ? <Kerangka baris={4} />
        : !items.length ? (
          <Kosong ikon="awan" judul="Folder ini masih kosong" isi={bisaTambah ? "Ketuk + untuk mengunggah foto, video, atau file." : undefined} />
        ) : (
          <>
            {folder.length > 0 && (
              <section className="seksi">
                <h2 className="judul-seksi">Folder</h2>
                <div className="grid-folder">
                  {folder.map((f) => <KartuFolder key={f.id} item={f} onBuka={() => aksi.buka(f)} onMenu={() => aksi.menu(f)} />)}
                </div>
              </section>
            )}
            {file.length > 0 && (
              <section className="seksi">
                <h2 className="judul-seksi">File</h2>
                <div className="daftar">
                  {file.map((f) => <BarisItem key={f.id} item={f} t={t} onBuka={() => aksi.buka(f)} onMenu={() => aksi.menu(f)} />)}
                </div>
              </section>
            )}
          </>
        )}
      {seret && <div className="seret-tanda" aria-hidden="true"><Ikon nama="unggah" ukuran={34} />Lepas untuk mengunggah</div>}
      {t && bisaTambah && <TombolTambah induk={id} t={t} mengambang />}
      {aksi.elemen}
    </div>
  );
}
