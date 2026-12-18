"use client";
// Isi satu folder. Kepala gaya Navo: tab Folder = judul besar rata kiri, subfolder = tombol bulat kembali + judul di tengah.
// Lalu baris "n item" + tombol ganti tampilan, lalu kartu grid atau satu kartu daftar.
// Dipakai di /folder (Drive saya), /folder/[id], dan /s/[token] (tamu bertautan, t = token).
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { IsiFolder } from "@/lib/drive";
import { ukuranTeks } from "@/lib/format";
import { denganToken, useData } from "./klien";
import { useAksiItem } from "./AksiItem";
import { Kerangka, Kosong } from "./Item";
import Kepala, { KepalaBesar, TombolBulat } from "./Kepala";
import { BarisTampilan, IsiItem, useTampilan } from "./Tampilan";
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

  // tombol + mengunggah ke folder ini
  useEffect(() => {
    if (t) return;
    atur({ id, bisaTambah: !data || bisaTambah });
    return () => atur({ id: null, bisaTambah: true });
  }, [t, id, data, bisaTambah, atur]);

  const jalur = data?.jalur ?? [];
  const induk = jalur.length > 1 ? jalur[jalur.length - 2] : null;
  const judul = data?.folder?.nama ?? (id ? "…" : "Folder");
  const bolehMenu = !!data?.folder && (peran !== "lihat" || !t) && data.folder.id !== akarTautan;
  const tombolMenu = bolehMenu ? <TombolBulat ikon="titikTegak" label="Menu folder" onClick={() => aksi.menu(data!.folder!)} /> : undefined;
  const jumlahFolder = items.filter((i) => i.jenis === "folder").length;
  const total = items.reduce((a, i) => a + (i.jenis === "folder" ? i.isi?.ukuran ?? 0 : i.ukuran), 0);
  const ringkas = [jumlahFolder && `${jumlahFolder} folder`, items.length - jumlahFolder && `${items.length - jumlahFolder} file`].filter(Boolean).join(", ");

  return (
    <div className="isi"
      onDragOver={(e) => { if (bisaTambah && e.dataTransfer.types.includes("Files")) { e.preventDefault(); aturSeret(true); } }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) aturSeret(false); }}
      onDrop={(e) => { e.preventDefault(); aturSeret(false); if (bisaTambah) kirim([...e.dataTransfer.files], id, t); }}>
      {id && id !== akarTautan
        ? <Kepala judul={judul} onKembali={() => router.push(hrefFolder(induk?.id ?? null))} kanan={tombolMenu} />
        : t ? <Kepala judul={judul} kanan={tombolMenu} />
        : <KepalaBesar judul="Folder" />}

      {t && (
        <p className="info-jam">
          <span className="info-jam-ikon"><Ikon nama={peran === "edit" ? "pensil" : "mata"} ukuran={18} /></span>
          <span className="info-jam-teks">
            <b>{peran === "edit" ? "Kamu bisa melihat dan mengedit" : "Kamu bisa melihat dan mengunduh"}</b>
            <small>Dibagikan lewat link Peony.</small>
          </span>
        </p>
      )}

      {galat ? <Kosong ikon="folder" judul="Folder tidak bisa dibuka" isi={galat.message} />
        : !data ? <Kerangka baris={4} />
        : !items.length ? <Kosong ikon="awan" judul="Folder ini masih kosong" isi={bisaTambah ? "Ketuk + untuk mengunggah foto, video, atau file." : undefined} />
        : (
          <section className="seksi">
            <BarisTampilan judul={<>{ringkas}<small> · {ukuranTeks(total)}</small></>} nilai={tampilan} atur={aturTampilan} />
            <IsiItem items={items} tampilan={tampilan} t={t} onBuka={aksi.buka} onMenu={aksi.menu} />
          </section>
        )}
      {seret && <div className="seret-tanda" aria-hidden="true"><Ikon nama="unggah" ukuran={34} />Lepas untuk mengunggah</div>}
      {t && bisaTambah && <TombolTambah induk={id} t={t} mengambang />}
      {aksi.elemen}
    </div>
  );
}
