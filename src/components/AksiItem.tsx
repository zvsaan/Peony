"use client";
// Semua aksi untuk item di satu halaman: buka (folder → navigasi, file → penampil), menu, ganti nama, pindah, bagikan, hapus.
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Peran } from "@/lib/akses";
import { api, denganToken, segarkan, type ItemKlien } from "./klien";
import { DialogNama, DialogYakin, Lembar, TombolLembar, useToast } from "./Lembar";
import { UbinItem, keteranganItem } from "./Item";
import Penampil from "./Penampil";
import LembarBagi from "./LembarBagi";
import PilihFolder from "./PilihFolder";

const TINGKAT: Record<Peran, number> = { lihat: 1, edit: 2, pemilik: 3 };
const boleh = (p: Peran, min: Peran) => TINGKAT[p] >= TINGKAT[min];

export function useAksiItem(o: {
  daftar: ItemKlien[];
  peran: (i: ItemKlien) => Peran;
  folderHref: (id: string) => string;
  t?: string | null;
  /** id item yang dibagikan lewat tautan: tidak boleh dihapus dari tautan */
  akarTautan?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [menu, aturMenu] = useState<ItemKlien | null>(null);
  const [lihat, aturLihat] = useState<ItemKlien | null>(null);
  const [ganti, aturGanti] = useState<ItemKlien | null>(null);
  const [bagi, aturBagi] = useState<ItemKlien | null>(null);
  const [pindah, aturPindah] = useState<ItemKlien | null>(null);
  const [hapus, aturHapus] = useState<ItemKlien | null>(null);

  const buka = (i: ItemKlien) => (i.jenis === "folder" ? router.push(o.folderHref(i.id)) : aturLihat(i));
  const dari = (f: (i: ItemKlien) => void) => () => { const i = menu!; aturMenu(null); f(i); };
  const p = menu ? o.peran(menu) : "lihat";

  const elemen = (
    <>
      <Lembar buka={!!menu} onTutup={() => aturMenu(null)} judul={menu?.nama} judulTersembunyi>
        {menu && (
          <>
            <div className="menu-kepala">
              <UbinItem item={menu} t={o.t} />
              <span className="baris-teks"><b className="potong">{menu.nama}</b><small>{keteranganItem(menu, null)}{menu.pemilik ? ` · milik ${menu.pemilik}` : ""}</small></span>
            </div>
            <div className="menu-daftar">
              <TombolLembar ikon={menu.jenis === "folder" ? "folder" : "mata"} label="Buka" onClick={dari(buka)} />
              {menu.jenis === "file" && <TombolLembar ikon="unduh" label="Unduh" onClick={dari((i) => window.location.assign(denganToken(`/api/berkas/${i.id}?unduh=1`, o.t)))} />}
              {boleh(p, "pemilik") && <TombolLembar ikon="bagikan" label="Bagikan" ket={menu.dibagikan ? "Sedang dibagikan" : undefined} onClick={dari(aturBagi)} />}
              {boleh(p, "edit") && <TombolLembar ikon="pensil" label="Ganti nama" onClick={dari(aturGanti)} />}
              {boleh(p, "pemilik") && <TombolLembar ikon="pindah" label="Pindahkan" onClick={dari(aturPindah)} />}
              {boleh(p, "edit") && menu.id !== o.akarTautan && <TombolLembar ikon="sampah" label="Hapus" bahaya onClick={dari(aturHapus)} />}
            </div>
          </>
        )}
      </Lembar>

      {lihat && (
        <Penampil item={lihat} daftar={o.daftar} t={o.t} onPilih={aturLihat} onTutup={() => aturLihat(null)}
          onMenu={() => aturMenu(lihat)}
          aksi={{
            bagikan: boleh(o.peran(lihat), "pemilik") ? () => aturBagi(lihat) : undefined,
            hapus: boleh(o.peran(lihat), "edit") && lihat.id !== o.akarTautan ? () => aturHapus(lihat) : undefined,
          }} />
      )}

      <DialogNama buka={!!ganti} judul="Ganti nama" awal={ganti?.nama ?? ""} tombol="Simpan" onTutup={() => aturGanti(null)}
        onSimpan={async (nama) => {
          const baru = await api<ItemKlien>(denganToken(`/api/item/${ganti!.id}`, o.t), { metode: "PATCH", json: { nama } });
          if (lihat?.id === baru.id) aturLihat({ ...lihat, nama: baru.nama });
          segarkan();
        }} />

      <LembarBagi item={bagi} onTutup={() => aturBagi(null)} />

      <PilihFolder item={pindah} onTutup={() => aturPindah(null)} onPilih={async (tujuan) => {
        await api(`/api/item/${pindah!.id}`, { metode: "PATCH", json: { induk: tujuan } });
        toast("Dipindahkan");
        segarkan();
      }} />

      <DialogYakin buka={!!hapus} judul={`Hapus "${hapus?.nama ?? ""}"?`} tombol="Hapus"
        isi={o.t ? "File akan dipindahkan ke sampah pemiliknya, dan pemilik masih bisa memulihkannya."
          : hapus?.jenis === "folder" ? "Folder beserta isinya pindah ke Sampah dan terhapus permanen setelah 30 hari." : "File pindah ke Sampah dan terhapus permanen setelah 30 hari."}
        onTutup={() => aturHapus(null)}
        onYa={async () => {
          await api(denganToken(`/api/item/${hapus!.id}`, o.t), { metode: "DELETE" });
          if (lihat?.id === hapus!.id) aturLihat(null);
          toast("Dipindahkan ke sampah");
          segarkan();
        }} />
    </>
  );

  return { buka, menu: aturMenu, elemen };
}
