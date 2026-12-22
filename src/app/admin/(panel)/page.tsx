"use client";
// Ringkasan: angka utama, penyimpanan per akun, unggahan terbaru.
import Link from "next/link";
import type { BarisPengguna, ItemAdmin } from "@/lib/admin";
import { ukuranTeks } from "@/lib/format";
import { useData } from "@/components/klien";
import { KepalaBesar } from "@/components/Kepala";
import { Kerangka } from "@/components/Item";
import Ikon from "@/components/Ikon";
import { Angka, BarisItemAdmin, useAksiAdmin } from "@/components/admin/bersama";

type Ringkasan = {
  pengguna: BarisPengguna[];
  total: { file: number; folder: number; ukuran: number; sampah: number; tautan: number; bagi: number };
  sisaDisk: number;
  terbaru: ItemAdmin[];
};

export default function HalamanRingkasan() {
  const { data } = useData<Ringkasan>("/api/admin/ringkasan");
  const aksi = useAksiAdmin();
  return (
    <div className="isi">
      <KepalaBesar judul="Ringkasan" />
      {!data ? <Kerangka baris={4} /> : (
        <>
          <div className="admin-grid-angka">
            <Angka ikon="orangDua" label="Akun" nilai={String(data.pengguna.length)} ket={`${data.pengguna.filter((u) => u.harusGanti).length} belum ganti password`} />
            <Angka ikon="dokumen" label="File" nilai={data.total.file.toLocaleString("id-ID")} ket={`${data.total.folder.toLocaleString("id-ID")} folder`} />
            <Angka ikon="awan" label="Terpakai" nilai={ukuranTeks(data.total.ukuran)} ket={`${ukuranTeks(data.total.sampah)} di sampah`} />
            <Angka ikon="bersih" label="Sisa disk server" nilai={ukuranTeks(data.sisaDisk)} />
            <Angka ikon="bagikan" label="Berbagi" nilai={String(data.total.bagi)} ket="ke akun lain" />
            <Angka ikon="tautan" label="Link" nilai={String(data.total.tautan)} ket="dibuat" />
          </div>

          <section className="seksi">
            <div className="seksi-kepala"><h2 className="judul-seksi">Penyimpanan per akun</h2></div>
            <ul className="jd-daftar">
              {data.pengguna.map((u) => {
                const persen = u.kuota ? Math.min(100, (u.terpakai / u.kuota) * 100) : 100;
                return (
                  <li key={u.id} className="baris">
                    <Link href={`/admin/file?pemilik=${u.id}`} className="baris-utama">
                      <span className="avatar">{u.nama[0]}</span>
                      <span className="baris-teks">
                        <span className="baris-jenis-atas"><b>{u.nama}</b><small>{ukuranTeks(u.terpakai)} dari {ukuranTeks(u.kuota)}</small></span>
                        <span className="bilah"><span style={{ width: `${persen}%`, background: persen > 90 ? "var(--bahaya)" : undefined }} /></span>
                        <small>{u.jumlahFile.toLocaleString("id-ID")} file{u.sampah ? ` · ${ukuranTeks(u.sampah)} di sampah` : ""}</small>
                      </span>
                      <Ikon nama="maju" ukuran={18} className="jd-panah" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="seksi">
            <div className="seksi-kepala">
              <h2 className="judul-seksi">Unggahan terbaru</h2>
              <Link href="/admin/file?tampil=semua" className="tautan">Semua file</Link>
            </div>
            {!data.terbaru.length ? <p className="dialog-isi">Belum ada file.</p> : (
              <ul className="jd-daftar">
                {data.terbaru.map((i) => <BarisItemAdmin key={i.id} item={i} onBuka={() => aksi.buka(i)} onMenu={() => aksi.menu(i)} />)}
              </ul>
            )}
          </section>
        </>
      )}
      {aksi.elemen}
    </div>
  );
}
