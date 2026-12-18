"use client";
// Penyimpanan: kartu cincin besar (Total / Terpakai), kartu aksi sampah, rincian per jenis, file terbesar.
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ItemKlien } from "@/lib/drive";
import { LABEL_JENIS, ukuranTeks, type JenisFile } from "@/lib/format";
import { api, segarkan, useData } from "@/components/klien";
import { useAksiItem } from "@/components/AksiItem";
import { BarisItem, Kerangka, warnaJenis } from "@/components/Item";
import Kepala from "@/components/Kepala";
import { Cincin, teksPersen } from "@/components/KartuRuang";
import { DialogYakin, useToast } from "@/components/Lembar";
import Ikon, { type NamaIkon } from "@/components/Ikon";

type Statistik = { terpakai: number; kuota: number; perJenis: Record<JenisFile, { ukuran: number; jumlah: number }>; sampah: number; terbesar: ItemKlien[] };
const URUTAN: JenisFile[] = ["foto", "video", "dokumen", "audio", "lainnya"];

export default function HalamanPenyimpanan() {
  const router = useRouter();
  const toast = useToast();
  const { data } = useData<Statistik>("/api/statistik");
  const [kosongkan, aturKosongkan] = useState(false);
  const aksi = useAksiItem({ daftar: data?.terbesar ?? [], peran: () => "pemilik", folderHref: (id) => `/folder/${id}` });
  const persen = data ? Math.min(100, (data.terpakai / data.kuota) * 100) : 0;
  const maks = data ? Math.max(...URUTAN.map((j) => data.perJenis[j].ukuran), 1) : 1;

  return (
    <div className="isi">
      <Kepala judul="Penyimpanan" onKembali={() => router.back()} />

      {!data ? <Kerangka baris={4} /> : (
        <>
          <section className="kartu-statistik">
            <Cincin persen={persen} ukuran={196} tebal={20}>
              <span className="cincin-tengah">
                <b>{ukuranTeks(Math.max(0, data.kuota - data.terpakai))}</b>
                <small>Tersedia</small>
              </span>
            </Cincin>
            <div className="statistik-dua">
              <span><small>Total</small><b>{ukuranTeks(data.kuota)}</b></span>
              <span><small>Terpakai</small><b>{ukuranTeks(data.terpakai)} <em>{teksPersen(persen)}</em></b></span>
            </div>
          </section>

          {data.sampah > 0 ? (
            <button type="button" className="kartu-aksi" onClick={() => aturKosongkan(true)}>
              <span className="kartu-aksi-ikon"><Ikon nama="sampah" ukuran={22} /></span>
              <span><b>Kosongkan sampah</b><small>Hemat {ukuranTeks(data.sampah)} dari file yang sudah dihapus</small></span>
              <Ikon nama="maju" ukuran={18} className="redup" />
            </button>
          ) : (
            <div className="kartu-aksi">
              <span className="kartu-aksi-ikon"><Ikon nama="roket" ukuran={22} /></span>
              <span><b>Penyimpanan masih lega</b><small>Sampah kosong, sisa {ukuranTeks(Math.max(0, data.kuota - data.terpakai))}</small></span>
            </div>
          )}

          <section className="seksi">
            <h2 className="judul-seksi">Per jenis</h2>
            <ul className="jd-daftar">
              {URUTAN.filter((j) => data.perJenis[j].jumlah || j !== "lainnya").map((j) => (
                <li key={j} className="baris baris--jenis">
                  <span className="ubin" style={{ background: warnaJenis(j) }}><Ikon nama={j as NamaIkon} ukuran={20} /></span>
                  <span className="baris-teks">
                    <span className="baris-jenis-atas"><b>{LABEL_JENIS[j]}</b><small>{data.perJenis[j].jumlah} file</small></span>
                    <small>{ukuranTeks(data.perJenis[j].ukuran)}</small>
                    <span className="bilah"><span style={{ width: `${data.perJenis[j].ukuran ? Math.max(3, (data.perJenis[j].ukuran / maks) * 100) : 0}%`, background: warnaJenis(j) }} /></span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {data.terbesar.length > 0 && (
            <section className="seksi">
              <h2 className="judul-seksi">File terbesar</h2>
              <ul className="jd-daftar">
                {data.terbesar.map((f) => <BarisItem key={f.id} item={f} onBuka={() => aksi.buka(f)} onMenu={() => aksi.menu(f)} />)}
              </ul>
            </section>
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
