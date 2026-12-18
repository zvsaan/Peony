"use client";
// Isi satu folder: kepala dengan tombol kembali, jalur, kartu folder (grid) lalu daftar file.
// Dipakai di /folder (Drive saya), /folder/[id], dan /s/[token] (tamu bertautan, t = token).
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { IsiFolder } from "@/lib/drive";
import { denganToken, useData } from "./klien";
import { useAksiItem } from "./AksiItem";
import { Kerangka, Kosong, keteranganItem } from "./Item";
import Kepala from "./Kepala";
import { IsiItem, PilihTampilan, useTampilan } from "./Tampilan";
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
  const [tampilan, aturTampilan] = useTampilan();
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

  const jalur = data?.jalur ?? [];
  const induk = jalur.length > 1 ? jalur[jalur.length - 2] : null;
  const judul = data?.folder?.nama ?? (id ? "" : "Drive saya");

  const kembali = () => router.push(hrefFolder(induk?.id ?? null));
  const bolehMenu = data?.folder && (peran !== "lihat" || !t) && data.folder.id !== akarTautan;

  return (
    <div className={`halaman ${seret ? "halaman--seret" : ""}`}
      onDragOver={(e) => { if (bisaTambah && e.dataTransfer.types.includes("Files")) { e.preventDefault(); aturSeret(true); } }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) aturSeret(false); }}
      onDrop={(e) => { e.preventDefault(); aturSeret(false); if (bisaTambah) kirim([...e.dataTransfer.files], id, t); }}>
      <Kepala judul={judul || "…"} onKembali={id && id !== akarTautan ? kembali : undefined}
        kanan={<>
          <PilihTampilan nilai={tampilan} atur={aturTampilan} />
          {bolehMenu && <button type="button" className="tombol-ikon" aria-label="Menu folder" onClick={() => aksi.menu(data!.folder!)}><Ikon nama="titikTegak" ukuran={20} /></button>}
        </>}
        bawah={jalur.length > 1 ? (
          <nav className="jalur" aria-label="Lokasi folder">
            {jalur.slice(0, -1).map((j, i) => (
              <span key={j.id ?? "akar"}>
                {i > 0 && <Ikon nama="maju" ukuran={12} />}
                <button type="button" onClick={() => router.push(hrefFolder(j.id))}>{j.nama}</button>
              </span>
            ))}
            <span><Ikon nama="maju" ukuran={12} /><span>{jalur[jalur.length - 1].nama}</span></span>
          </nav>
        ) : data?.folder ? <p className="sub-judul">{keteranganItem(data.folder, null)}</p> : null} />

      {t && <p className="pita-tamu"><Ikon nama={peran === "edit" ? "pensil" : "mata"} ukuran={16} />{peran === "edit" ? "Kamu bisa melihat dan mengedit folder ini" : "Kamu bisa melihat dan mengunduh isi folder ini"}</p>}

      {galat ? <Kosong ikon="folder" judul="Folder tidak bisa dibuka" isi={galat.message} />
        : !data ? <Kerangka baris={4} />
        : !items.length ? <Kosong ikon="awan" judul="Folder ini masih kosong" isi={bisaTambah ? "Ketuk + untuk mengunggah foto, video, atau file." : undefined} />
        : <IsiItem items={items} tampilan={tampilan} t={t} onBuka={aksi.buka} onMenu={aksi.menu} />}
      {seret && <div className="seret-tanda" aria-hidden="true"><Ikon nama="unggah" ukuran={34} />Lepas untuk mengunggah</div>}
      {t && bisaTambah && <TombolTambah induk={id} t={t} mengambang />}
      {aksi.elemen}
    </div>
  );
}
