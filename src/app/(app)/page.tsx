"use client";
// Beranda, mengikuti contoh: nama aplikasi + avatar, cari, kartu ruang tersedia, folder saya, file terbaru.
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ItemKlien } from "@/lib/drive";
import { useData } from "@/components/klien";
import { useAksiItem } from "@/components/AksiItem";
import { BarisItem, Kerangka, KartuFolder, Kosong } from "@/components/Item";
import { useSaya } from "@/components/Penyedia";
import Ikon from "@/components/Ikon";
import KartuRuang from "@/components/KartuRuang";

type Beranda = { folder: ItemKlien[]; terbaru: ItemKlien[]; terpakai: number; kuota: number };

export default function HalamanBeranda() {
  const router = useRouter();
  const saya = useSaya();
  const { data, galat } = useData<Beranda>("/api/beranda");
  const aksi = useAksiItem({ daftar: data?.terbaru ?? [], peran: () => "pemilik", folderHref: (id) => `/folder/${id}` });

  return (
    <div className="halaman halaman--beranda">
      <header className="beranda-kepala">
        <h1 className="logo">Peony<span>.</span></h1>
        <Link href="/pengaturan" className="avatar" aria-label={`Akun ${saya.nama}`}>{saya.nama[0]}</Link>
      </header>

      <form className="cari" role="search" onSubmit={(e) => {
        e.preventDefault();
        const q = new FormData(e.currentTarget).get("q")?.toString().trim();
        if (q) router.push(`/cari?q=${encodeURIComponent(q)}`);
      }}>
        <input name="q" type="search" placeholder="Cari file…" aria-label="Cari file" enterKeyHint="search" />
        <button type="submit" aria-label="Cari"><Ikon nama="cari" ukuran={24} /></button>
      </form>

      {data ? <KartuRuang terpakai={data.terpakai} kuota={data.kuota} /> : <div className="kartu-ruang kartu-ruang--muat" />}

      {galat && <p className="pesan-galat">{galat.message}</p>}

      <section className="seksi">
        <div className="seksi-kepala">
          <h2 className="judul-seksi">Folder saya</h2>
          <Link href="/folder" className="tombol-titik" aria-label="Semua folder"><Ikon nama="titik" ukuran={22} /></Link>
        </div>
        {!data ? <Kerangka baris={1} /> : data.folder.length ? (
          <div className="grid-folder">
            {data.folder.map((f) => <KartuFolder key={f.id} item={f} onBuka={() => aksi.buka(f)} onMenu={() => aksi.menu(f)} />)}
          </div>
        ) : <Kosong ikon="folder" judul="Belum ada folder" isi="Ketuk + lalu pilih Folder baru." />}
      </section>

      <section className="seksi">
        <div className="seksi-kepala">
          <h2 className="judul-seksi">File terbaru</h2>
          <Link href="/folder" className="tombol-titik" aria-label="Semua file"><Ikon nama="titik" ukuran={22} /></Link>
        </div>
        {!data ? <Kerangka baris={3} /> : data.terbaru.length ? (
          <div className="daftar">
            {data.terbaru.map((f) => <BarisItem key={f.id} item={f} onBuka={() => aksi.buka(f)} onMenu={() => aksi.menu(f)} />)}
          </div>
        ) : <Kosong ikon="awan" judul="Belum ada file" isi="Foto, video, dan file yang kamu unggah muncul di sini." />}
      </section>
      {aksi.elemen}
    </div>
  );
}
