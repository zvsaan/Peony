"use client";
// Hasil cari nama file & folder.
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import type { ItemKlien } from "@/lib/drive";
import { useData } from "@/components/klien";
import { useAksiItem } from "@/components/AksiItem";
import { BarisItem, Kerangka, Kosong } from "@/components/Item";
import Ikon from "@/components/Ikon";

function Hasil() {
  const router = useRouter();
  const q = useSearchParams().get("q") ?? "";
  const { data } = useData<{ item: ItemKlien[] }>(q ? `/api/cari?q=${encodeURIComponent(q)}` : null);
  const items = data?.item ?? [];
  const aksi = useAksiItem({ daftar: items, peran: () => "pemilik", folderHref: (id) => `/folder/${id}` });
  return (
    <div className="halaman">
      <header className="kepala-halaman">
        <button type="button" className="tombol-bulat" aria-label="Kembali" onClick={() => router.back()}><Ikon nama="kembali" ukuran={22} /></button>
        <form className="cari cari--kepala" role="search" onSubmit={(e) => {
          e.preventDefault();
          const v = new FormData(e.currentTarget).get("q")?.toString().trim();
          if (v) router.replace(`/cari?q=${encodeURIComponent(v)}`);
        }}>
          <input key={q} name="q" type="search" defaultValue={q} placeholder="Cari file…" aria-label="Cari file" autoFocus={!q} enterKeyHint="search" />
          <button type="submit" aria-label="Cari"><Ikon nama="cari" ukuran={22} /></button>
        </form>
      </header>
      {!q ? null : !data ? <Kerangka baris={3} /> : !items.length ? <Kosong ikon="cari" judul="Tidak ditemukan" isi={`Tidak ada file atau folder bernama "${q}".`} /> : (
        <div className="daftar">
          {items.map((i) => <BarisItem key={i.id} item={i} onBuka={() => aksi.buka(i)} onMenu={() => aksi.menu(i)} />)}
        </div>
      )}
      {aksi.elemen}
    </div>
  );
}

export default function HalamanCari() {
  return <Suspense><Hasil /></Suspense>;
}
