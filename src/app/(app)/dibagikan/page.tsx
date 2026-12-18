"use client";
// Dibagikan ke saya: folder & file dari akun lain.
import { useRouter } from "next/navigation";
import type { ItemKlien } from "@/lib/drive";
import { useData } from "@/components/klien";
import { useAksiItem } from "@/components/AksiItem";
import { BarisItem, Kerangka, Kosong, keteranganItem } from "@/components/Item";
import Ikon from "@/components/Ikon";

type Dibagikan = { item: (ItemKlien & { peran: "lihat" | "edit" })[] };

export default function HalamanDibagikan() {
  const router = useRouter();
  const { data } = useData<Dibagikan>("/api/dibagikan");
  const items = data?.item ?? [];
  const aksi = useAksiItem({ daftar: items, peran: (i) => items.find((x) => x.id === i.id)?.peran ?? "lihat", folderHref: (id) => `/folder/${id}` });
  return (
    <div className="halaman">
      <header className="kepala-halaman">
        <button type="button" className="tombol-bulat" aria-label="Kembali" onClick={() => router.back()}><Ikon nama="kembali" ukuran={22} /></button>
        <h1>Dibagikan ke saya</h1>
        <span className="tombol-bulat tombol-bulat--kosong" aria-hidden="true" />
      </header>
      {!data ? <Kerangka baris={3} /> : !items.length ? <Kosong ikon="orangDua" judul="Belum ada yang dibagikan" isi="Folder atau file yang dibagikan akun lain ke kamu muncul di sini." /> : (
        <div className="daftar">
          {items.map((i) => <BarisItem key={i.id} item={i} onBuka={() => aksi.buka(i)} onMenu={() => aksi.menu(i)}
            ket={`${i.pemilik ?? ""} · ${i.peran === "edit" ? "bisa edit" : "bisa lihat"} · ${keteranganItem(i, null)}`} />)}
        </div>
      )}
      {aksi.elemen}
    </div>
  );
}
