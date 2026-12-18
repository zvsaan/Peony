"use client";
// Sampah: pulihkan atau hapus permanen. Otomatis terhapus setelah 30 hari.
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ItemKlien } from "@/lib/drive";
import { ukuranTeks } from "@/lib/format";
import { api, segarkan, useData, useKini } from "@/components/klien";
import { BarisItem, Kerangka, Kosong } from "@/components/Item";
import { DialogYakin, Lembar, TombolLembar, useToast } from "@/components/Lembar";
import Kepala, { TombolBulat } from "@/components/Kepala";
import Ikon from "@/components/Ikon";

type Sampah = { item: ItemKlien[]; ukuran: number; hari: number };

export default function HalamanSampah() {
  const router = useRouter();
  const toast = useToast();
  const kini = useKini();
  const { data } = useData<Sampah>("/api/sampah");
  const [menu, aturMenu] = useState<ItemKlien | null>(null);
  const [hapus, aturHapus] = useState<ItemKlien | null>(null);
  const [semua, aturSemua] = useState(false);
  const sisaHari = (i: ItemKlien) => (kini && i.dihapus ? Math.max(0, Math.ceil((i.dihapus + (data?.hari ?? 30) * 86_400_000 - kini) / 86_400_000)) : null);

  return (
    <div className="isi">
      <Kepala judul="Sampah" onKembali={() => router.back()}
        kanan={data?.item.length ? <TombolBulat ikon="sampah" label="Kosongkan sampah" onClick={() => aturSemua(true)} /> : undefined} />
      <p className="info-jam">
        <span className="info-jam-ikon"><Ikon nama="jam" ukuran={18} /></span>
        <span className="info-jam-teks">
          <b>Terhapus otomatis setelah {data?.hari ?? 30} hari</b>
          <small>Ketuk item untuk memulihkan atau menghapus permanen.{data?.ukuran ? ` Total ${ukuranTeks(data.ukuran)}.` : ""}</small>
        </span>
      </p>
      {!data ? <Kerangka baris={3} /> : !data.item.length ? <Kosong ikon="sampah" judul="Sampah kosong" isi="File yang kamu hapus muncul di sini." /> : (
        <ul className="jd-daftar">
          {data.item.map((i) => {
            const s = sisaHari(i);
            return <BarisItem key={i.id} item={i} onBuka={() => aturMenu(i)} onMenu={() => aturMenu(i)}
              ket={`${ukuranTeks(i.jenis === "folder" ? i.isi?.ukuran ?? 0 : i.ukuran)}${s !== null ? ` · terhapus dalam ${s} hari` : ""}`} />;
          })}
        </ul>
      )}
      <Lembar buka={!!menu} onTutup={() => aturMenu(null)} judul={menu?.nama}>
        <div className="menu-daftar">
          <TombolLembar ikon="pulihkan" label="Pulihkan" onClick={async () => {
            const i = menu!; aturMenu(null);
            try { await api(`/api/item/${i.id}/pulihkan`, { metode: "POST" }); toast("Dipulihkan"); segarkan(); } catch (e) { toast((e as Error).message); }
          }} />
          <TombolLembar ikon="sampah" label="Hapus permanen" bahaya onClick={() => { aturHapus(menu); aturMenu(null); }} />
        </div>
      </Lembar>
      <DialogYakin buka={!!hapus} judul={`Hapus permanen "${hapus?.nama ?? ""}"?`} tombol="Hapus permanen" isi="Tidak bisa dikembalikan lagi."
        onTutup={() => aturHapus(null)} onYa={async () => { await api(`/api/item/${hapus!.id}?permanen=1`, { metode: "DELETE" }); toast("Dihapus permanen"); segarkan(); }} />
      <DialogYakin buka={semua} judul="Kosongkan sampah?" tombol="Hapus permanen" isi="Semua item di sampah dihapus permanen dan tidak bisa dikembalikan."
        onTutup={() => aturSemua(false)} onYa={async () => { await api("/api/sampah", { metode: "DELETE" }); toast("Sampah dikosongkan"); segarkan(); }} />
    </div>
  );
}
