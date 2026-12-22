"use client";
// Semua file satu jenis (Foto, Video, Dokumen, Audio) dari aksi cepat di Beranda; dimuat per 200 saat digulir.
import { use, useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { ItemKlien } from "@/lib/drive";
import { LABEL_JENIS, ukuranTeks, type JenisFile } from "@/lib/format";
import { api, useData } from "@/components/klien";
import { useAksiItem } from "@/components/AksiItem";
import { Kerangka, Kosong } from "@/components/Item";
import Kepala from "@/components/Kepala";
import { BarisTampilan, IsiItem, useTampilan } from "@/components/Tampilan";

type Halaman = { item: ItemKlien[]; lagi: boolean; total: number; ukuran: number };

export default function HalamanJenis({ params }: { params: Promise<{ jenis: string }> }) {
  const { jenis } = use(params);
  const j = (jenis in LABEL_JENIS ? jenis : "lainnya") as JenisFile;
  const router = useRouter();
  const [tampilan, aturTampilan] = useTampilan();
  const { data } = useData<Halaman>(`/api/jenis?j=${j}`);
  // halaman berikutnya menempel pada halaman pertama tempat ia dimuat; kalau halaman pertama
  // dimuat ulang (setelah unggah/hapus), sambungan lama otomatis dibuang
  const [sambungan, aturSambungan] = useState<{ dari: Halaman; item: ItemKlien[]; lagi: boolean } | null>(null);
  const [memuat, aturMemuat] = useState(false);
  const lanjut = sambungan?.dari === data ? sambungan : null;
  const items = useMemo(() => (data ? (lanjut ? [...data.item, ...lanjut.item] : data.item) : []), [data, lanjut]);
  const lagi = lanjut ? lanjut.lagi : !!data?.lagi;

  const muatLagi = useCallback(() => {
    if (!data || !lagi || memuat) return;
    aturMemuat(true);
    api<Halaman>(`/api/jenis?j=${j}&mulai=${items.length}`)
      .then((h) => {
        const ada = new Set(items.map((i) => i.id));
        aturSambungan({ dari: data, item: [...(lanjut?.item ?? []), ...h.item.filter((i) => !ada.has(i.id))], lagi: h.lagi });
      })
      .catch(() => {})
      .finally(() => aturMemuat(false));
  }, [data, lagi, memuat, j, items, lanjut]);

  const aksi = useAksiItem({ daftar: items, peran: () => "pemilik", folderHref: (id) => `/folder/${id}` });
  return (
    <div className="isi">
      <Kepala judul={LABEL_JENIS[j]} onKembali={() => router.back()} />
      {!data ? <Kerangka baris={4} /> : !items.length
        ? <Kosong ikon={j} judul={`Belum ada ${LABEL_JENIS[j].toLowerCase()}`} isi="Ketuk + untuk mengunggah." />
        : (
          <section className="seksi">
            <BarisTampilan judul={<>{data.total} file<small> · {ukuranTeks(data.ukuran)}</small></>} nilai={tampilan} atur={aturTampilan} />
            <IsiItem items={items} tampilan={tampilan} onBuka={aksi.buka} onMenu={aksi.menu} onAkhir={lagi ? muatLagi : undefined} />
            {memuat && <Kerangka baris={2} />}
          </section>
        )}
      {aksi.elemen}
    </div>
  );
}
