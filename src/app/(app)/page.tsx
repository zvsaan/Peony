"use client";
// Beranda, susunannya persis Beranda Navo: sapaan + logo, kotak cari, banner penyimpanan, aksi cepat per jenis,
// folder (kartu grid), file terbaru (satu kartu berisi baris).
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ItemKlien } from "@/lib/drive";
import { useData, useKini } from "@/components/klien";
import { useAksiItem } from "@/components/AksiItem";
import { BarisItem, Kerangka, KartuFolder, Kosong, warnaJenis } from "@/components/Item";
import { useSaya } from "@/components/Penyedia";
import Ikon from "@/components/Ikon";
import KartuRuang from "@/components/KartuRuang";

type Beranda = { folder: ItemKlien[]; terbaru: ItemKlien[]; terpakai: number; kuota: number };
const AKSI = [
  { j: "foto", label: "Foto" }, { j: "video", label: "Video" }, { j: "dokumen", label: "Dokumen" }, { j: "audio", label: "Audio" },
] as const;

function sapaan(kini: number | null) {
  if (!kini) return "Halo";
  const jam = new Date(kini).getHours();
  return jam < 4 ? "Selamat malam" : jam < 11 ? "Selamat pagi" : jam < 15 ? "Selamat siang" : jam < 18 ? "Selamat sore" : "Selamat malam";
}

export default function HalamanBeranda() {
  const router = useRouter();
  const saya = useSaya();
  const kini = useKini();
  const { data, galat } = useData<Beranda>(saya.harusGanti ? null : "/api/beranda");
  const aksi = useAksiItem({ daftar: [...(data?.folder ?? []), ...(data?.terbaru ?? [])], peran: () => "pemilik", folderHref: (id) => `/folder/${id}` });

  return (
    <div className="isi isi--beranda">
      <header className="b-kepala">
        <Image className="b-logo" src="/icon-192.png" alt="Peony" width={46} height={46} priority />
        <div className="b-sapa">
          <small>{sapaan(kini)}, {saya.nama.split(" ")[0]}</small>
          <b>Mau simpan apa hari ini?</b>
        </div>
      </header>

      <form className="b-cari" role="search" onSubmit={(e) => {
        e.preventDefault();
        const q = new FormData(e.currentTarget).get("q")?.toString().trim();
        if (q) router.push(`/cari?q=${encodeURIComponent(q)}`);
      }}>
        <Ikon nama="cari" ukuran={20} />
        <input name="q" type="search" placeholder="Cari foto, video, atau file" aria-label="Cari file" enterKeyHint="search" />
        <button type="submit" className="b-cari-aksi" aria-label="Cari"><Ikon nama="maju" ukuran={20} /></button>
      </form>

      {data ? <KartuRuang terpakai={data.terpakai} kuota={data.kuota} /> : <div className="b-banner b-banner--muat" />}
      {galat && <p className="pesan-galat">{galat.message}</p>}

      <nav className="aksi-cepat" aria-label="Jenis file">
        {AKSI.map((a) => (
          <Link key={a.j} href={`/jenis/${a.j}`}>
            <span style={{ background: warnaJenis(a.j) }}><Ikon nama={a.j} ukuran={24} /></span>
            {a.label}
          </Link>
        ))}
      </nav>

      <section className="seksi">
        <div className="seksi-kepala">
          <h2 className="judul-seksi">Folder</h2>
          <Link href="/folder" className="tautan">Lihat semua</Link>
        </div>
        {!data ? <Kerangka baris={2} /> : data.folder.length ? (
          <div className="grid-kartu">
            {data.folder.slice(0, 4).map((f) => <KartuFolder key={f.id} item={f} onBuka={() => aksi.buka(f)} onMenu={() => aksi.menu(f)} />)}
          </div>
        ) : <Kosong ikon="folder" judul="Belum ada folder" isi="Ketuk + lalu pilih Folder baru." />}
      </section>

      <section className="seksi">
        <div className="seksi-kepala">
          <h2 className="judul-seksi">File terbaru</h2>
        </div>
        {!data ? <Kerangka baris={3} /> : data.terbaru.length ? (
          <ul className="jd-daftar">
            {data.terbaru.map((f) => <BarisItem key={f.id} item={f} onBuka={() => aksi.buka(f)} onMenu={() => aksi.menu(f)} />)}
          </ul>
        ) : <Kosong ikon="awan" judul="Belum ada file" isi="Foto, video, dan file yang kamu unggah muncul di sini." />}
      </section>
      {aksi.elemen}
    </div>
  );
}
