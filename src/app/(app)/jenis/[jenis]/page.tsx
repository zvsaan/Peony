"use client";
// Semua file satu jenis (Foto, Video, Dokumen, Audio) dari aksi cepat di Beranda.
import { use } from "react";
import { useRouter } from "next/navigation";
import type { ItemKlien } from "@/lib/drive";
import { LABEL_JENIS, ukuranTeks, type JenisFile } from "@/lib/format";
import { useData } from "@/components/klien";
import { useAksiItem } from "@/components/AksiItem";
import { Kerangka, Kosong } from "@/components/Item";
import Kepala from "@/components/Kepala";
import { BarisTampilan, IsiItem, useTampilan } from "@/components/Tampilan";

export default function HalamanJenis({ params }: { params: Promise<{ jenis: string }> }) {
  const { jenis } = use(params);
  const j = (jenis in LABEL_JENIS ? jenis : "lainnya") as JenisFile;
  const router = useRouter();
  const [tampilan, aturTampilan] = useTampilan();
  const { data } = useData<{ item: ItemKlien[] }>(`/api/jenis?j=${j}`);
  const items = data?.item ?? [];
  const aksi = useAksiItem({ daftar: items, peran: () => "pemilik", folderHref: (id) => `/folder/${id}` });
  const total = items.reduce((a, i) => a + i.ukuran, 0);
  return (
    <div className="isi">
      <Kepala judul={LABEL_JENIS[j]} onKembali={() => router.back()} />
      {!data ? <Kerangka baris={4} /> : !items.length
        ? <Kosong ikon={j} judul={`Belum ada ${LABEL_JENIS[j].toLowerCase()}`} isi="Ketuk + untuk mengunggah." />
        : (
          <section className="seksi">
            <BarisTampilan judul={<>{items.length} file<small> · {ukuranTeks(total)}</small></>} nilai={tampilan} atur={aturTampilan} />
            <IsiItem items={items} tampilan={tampilan} onBuka={aksi.buka} onMenu={aksi.menu} />
          </section>
        )}
      {aksi.elemen}
    </div>
  );
}
