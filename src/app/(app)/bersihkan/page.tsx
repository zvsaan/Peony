"use client";
// Penyimpanan (tab Bersihkan), mengikuti contoh: lingkaran statistik, saran, rincian per jenis, file terbesar.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ItemKlien } from "@/lib/drive";
import { LABEL_JENIS, ukuranTeks, type JenisFile } from "@/lib/format";
import { api, segarkan, useData } from "@/components/klien";
import { useAksiItem } from "@/components/AksiItem";
import { BarisItem, Kerangka } from "@/components/Item";
import { DialogYakin, useToast } from "@/components/Lembar";
import Ikon, { type NamaIkon } from "@/components/Ikon";

type Statistik = { terpakai: number; kuota: number; perJenis: Record<JenisFile, { ukuran: number; jumlah: number }>; sampah: number; terbesar: ItemKlien[] };
const URUTAN: JenisFile[] = ["foto", "video", "dokumen", "audio", "lainnya"];

function Cincin({ persen }: { persen: number }) {
  const r = 84, keliling = 2 * Math.PI * r;
  return (
    <div className="cincin">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <linearGradient id="gradien-cincin" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f58ab3" /><stop offset="1" stopColor="#e0457f" />
          </linearGradient>
        </defs>
        <circle cx="100" cy="100" r={r} className="cincin-jalur" />
        <circle cx="100" cy="100" r={r} className="cincin-isi" stroke="url(#gradien-cincin)"
          strokeDasharray={`${(Math.max(persen, 0.5) / 100) * keliling} ${keliling}`} transform="rotate(-90 100 100)" />
      </svg>
      <div className="cincin-tengah">
        <Ikon nama="awan" ukuran={26} />
        <b>{persen < 1 && persen > 0 ? "<1" : Math.round(persen)}%</b>
        <small>Terpakai</small>
      </div>
    </div>
  );
}

export default function HalamanBersihkan() {
  const router = useRouter();
  const toast = useToast();
  const { data } = useData<Statistik>("/api/statistik");
  const [kosongkan, aturKosongkan] = useState(false);
  const aksi = useAksiItem({ daftar: data?.terbesar ?? [], peran: () => "pemilik", folderHref: (id) => `/folder/${id}` });
  const persen = data ? Math.min(100, (data.terpakai / data.kuota) * 100) : 0;
  const maks = data ? Math.max(...URUTAN.map((j) => data.perJenis[j].ukuran), 1) : 1;

  return (
    <div className="halaman">
      <header className="kepala-halaman">
        <button type="button" className="tombol-bulat" aria-label="Kembali" onClick={() => router.push("/")}><Ikon nama="kembali" ukuran={22} /></button>
        <h1>Penyimpanan</h1>
        <span className="tombol-bulat tombol-bulat--kosong" aria-hidden="true" />
      </header>

      {!data ? <Kerangka baris={4} /> : (
        <>
          <section className="kartu kartu-statistik">
            <h2 className="judul-kartu">Statistik penyimpanan</h2>
            <Cincin persen={persen} />
            <div className="legenda">
              <span><i className="legenda-titik" />Total<b>{ukuranTeks(data.kuota)}</b></span>
              <span><i className="legenda-titik legenda-titik--pink" />Terpakai<b>{ukuranTeks(data.terpakai)}</b></span>
            </div>
          </section>

          <Link href="/sampah" className="saran">
            <span className="saran-ikon"><Ikon nama={data.sampah ? "sampah" : "roket"} ukuran={22} /></span>
            <span>{data.sampah ? <>Kosongkan sampah untuk menghemat <b>{ukuranTeks(data.sampah)}</b>.</> : <>Penyimpananmu masih lega, sisa <b>{ukuranTeks(Math.max(0, data.kuota - data.terpakai))}</b>.</>}</span>
            <Ikon nama="maju" ukuran={16} className="redup" />
          </Link>

          <section className="seksi">
            <h2 className="judul-seksi">Per jenis</h2>
            <div className="daftar">
              {URUTAN.filter((j) => data.perJenis[j].jumlah || j === "foto" || j === "video" || j === "dokumen").map((j) => (
                <div key={j} className="baris baris--jenis">
                  <span className={`ubin ubin--${j} ubin--besar`}><Ikon nama={j as NamaIkon} ukuran={28} /></span>
                  <span className="baris-teks">
                    <b>{LABEL_JENIS[j]}</b>
                    <small>{ukuranTeks(data.perJenis[j].ukuran)} · {data.perJenis[j].jumlah} file</small>
                    <span className="bilah"><span style={{ width: `${(data.perJenis[j].ukuran / maks) * 100}%` }} /></span>
                  </span>
                </div>
              ))}
            </div>
          </section>

          {data.terbesar.length > 0 && (
            <section className="seksi">
              <h2 className="judul-seksi">File terbesar</h2>
              <div className="daftar">
                {data.terbesar.map((f) => <BarisItem key={f.id} item={f} onBuka={() => aksi.buka(f)} onMenu={() => aksi.menu(f)} />)}
              </div>
            </section>
          )}

          {data.sampah > 0 && (
            <button type="button" className="pil-mengambang" onClick={() => aturKosongkan(true)}>
              <Ikon nama="sampah" ukuran={20} />Kosongkan sampah
            </button>
          )}
        </>
      )}
      <DialogYakin buka={kosongkan} judul="Kosongkan sampah?" tombol="Hapus permanen" onTutup={() => aturKosongkan(false)}
        isi={`Semua isi sampah (${ukuranTeks(data?.sampah ?? 0)}) dihapus permanen dan tidak bisa dikembalikan.`}
        onYa={async () => { await api("/api/sampah", { metode: "DELETE" }); toast("Sampah dikosongkan"); segarkan(); }} />
      {aksi.elemen}
    </div>
  );
}
