"use client";
// Akun Drive: tambah, ubah nama/email/kuota, atur ulang password, keluarkan dari semua perangkat, hapus.
import { useState } from "react";
import Link from "next/link";
import type { BarisPengguna } from "@/lib/admin";
import { tanggalTeks, ukuranTeks } from "@/lib/format";
import { api, segarkan, useData } from "@/components/klien";
import { Lembar, TombolLembar, useToast } from "@/components/Lembar";
import { KepalaBesar } from "@/components/Kepala";
import { Kerangka } from "@/components/Item";
import IsianSandi from "@/components/IsianSandi";
import Ikon from "@/components/Ikon";
import { SandiSekali, Yakin } from "@/components/admin/bersama";

const GB = 1024 ** 3;

type Dialog = null | "tambah" | "menu" | "ubah" | "reset" | "keluarkan" | "hapus";

export default function HalamanPengguna() {
  const toast = useToast();
  const { data } = useData<{ pengguna: BarisPengguna[] }>("/api/admin/pengguna");
  const [dialog, aturDialog] = useState<Dialog>(null);
  const [pilih, aturPilih] = useState<BarisPengguna | null>(null);
  const [sandi, aturSandi] = useState<{ judul: string; sandi: string } | null>(null);
  const tutup = () => aturDialog(null);

  return (
    <div className="isi">
      <KepalaBesar judul="Akun" kanan={<button type="button" className="tombol tombol--kecil" onClick={() => aturDialog("tambah")}><Ikon nama="tambah" ukuran={18} />Tambah akun</button>} />
      {!data ? <Kerangka baris={3} /> : (
        <ul className="jd-daftar">
          {data.pengguna.map((u) => (
            <li key={u.id} className="baris">
              <button type="button" className="baris-utama" onClick={() => { aturPilih(u); aturDialog("menu"); }}>
                <span className="avatar">{u.nama[0]}</span>
                <span className="baris-teks">
                  <b>{u.nama}</b>
                  <small>{u.email} · {ukuranTeks(u.terpakai)} dari {ukuranTeks(u.kuota)}{u.harusGanti ? " · belum ganti password" : ""}</small>
                </span>
                <Ikon nama="titik" ukuran={20} className="jd-panah" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <FormAkun buka={dialog === "tambah"} judul="Tambah akun" onTutup={tutup} onSimpan={async (m) => {
        const r = await api<{ sandi: string }>("/api/admin/pengguna", { json: m });
        segarkan(); tutup(); aturSandi({ judul: `Password ${m.nama}`, sandi: r.sandi });
      }} />

      {pilih && (
        <>
          <Lembar buka={dialog === "menu"} onTutup={tutup} judul={pilih.nama}>
            <p className="lembar-sub">{pilih.email} · dibuat {tanggalTeks(pilih.dibuat)}</p>
            <div className="menu-daftar">
              <Link href={`/admin/file?pemilik=${pilih.id}`} className="lembar-tombol" onClick={tutup}>
                <span className="lembar-tombol-ikon"><Ikon nama="folder" ukuran={20} /></span>
                <span className="lembar-tombol-teks"><b>Lihat file</b><small>{pilih.jumlahFile.toLocaleString("id-ID")} file · {ukuranTeks(pilih.terpakai)}</small></span>
              </Link>
              <TombolLembar ikon="pensil" label="Ubah nama, email, kuota" onClick={() => aturDialog("ubah")} />
              <TombolLembar ikon="gembok" label="Atur ulang password" onClick={() => aturDialog("reset")} />
              <TombolLembar ikon="keluar" label="Keluarkan dari semua perangkat" onClick={() => aturDialog("keluarkan")} />
              <TombolLembar ikon="sampah" label="Hapus akun" bahaya onClick={() => aturDialog("hapus")} />
            </div>
          </Lembar>

          <FormAkun buka={dialog === "ubah"} judul={`Ubah ${pilih.nama}`} awal={pilih} onTutup={tutup} onSimpan={async (m) => {
            await api(`/api/admin/pengguna/${pilih.id}`, { metode: "PATCH", json: { nama: m.nama, email: m.email, kuotaGb: m.kuotaGb } });
            toast("Akun diperbarui"); segarkan(); tutup();
          }} />

          <FormReset buka={dialog === "reset"} nama={pilih.nama} onTutup={tutup} onSimpan={async (s) => {
            const r = await api<{ sandi: string }>(`/api/admin/pengguna/${pilih.id}`, { json: { aksi: "reset", sandi: s || undefined } });
            segarkan(); tutup(); aturSandi({ judul: `Password baru ${pilih.nama}`, sandi: r.sandi });
          }} />

          <Yakin buka={dialog === "keluarkan"} judul="Keluarkan dari semua perangkat?" tombol="Keluarkan" bahaya={false}
            isi={`${pilih.nama} harus masuk lagi di semua HP dan browser. Password tidak berubah.`} onTutup={tutup}
            onYa={async () => { await api(`/api/admin/pengguna/${pilih.id}`, { json: { aksi: "keluarkan" } }); toast(`${pilih.nama} dikeluarkan`); }} />

          <Yakin buka={dialog === "hapus"} judul={`Hapus akun ${pilih.nama}?`} tombol="Hapus akun" ketik={pilih.email}
            isi={`Semua file & folder milik ${pilih.nama} (${pilih.jumlahFile.toLocaleString("id-ID")} file, ${ukuranTeks(pilih.terpakai)}) ikut terhapus selamanya dari server, beserta link dan berbaginya. Tidak bisa dibatalkan.`}
            onTutup={tutup} onYa={async () => { await api(`/api/admin/pengguna/${pilih.id}`, { metode: "DELETE" }); toast("Akun dihapus"); segarkan(); }} />
        </>
      )}

      <SandiSekali sandi={sandi?.sandi ?? null} judul={sandi?.judul ?? ""} onTutup={() => aturSandi(null)} />
    </div>
  );
}

type IsianAkun = { nama: string; email: string; kuotaGb: number; sandi?: string };

function FormAkun({ buka, judul, awal, onTutup, onSimpan }: { buka: boolean; judul: string; awal?: BarisPengguna; onTutup: () => void; onSimpan: (m: IsianAkun) => Promise<void> }) {
  const [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState("");
  return (
    <Lembar buka={buka} onTutup={onTutup} judul={judul}>
      <form className="form" onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        aturSibuk(true); aturGalat("");
        try {
          await onSimpan({ nama: String(f.get("nama")), email: String(f.get("email")), kuotaGb: Number(f.get("kuota")), sandi: awal ? undefined : String(f.get("sandi") ?? "") || undefined });
        } catch (x) { aturGalat((x as Error).message); } finally { aturSibuk(false); }
      }}>
        <label className="label">Nama<input className="isian" name="nama" defaultValue={awal?.nama} required maxLength={60} /></label>
        <label className="label">Email<input className="isian" name="email" type="email" defaultValue={awal?.email} required inputMode="email" /></label>
        <label className="label">Kuota (GB)<input className="isian" name="kuota" type="number" min={0} max={1024} step="0.5" defaultValue={awal ? +(awal.kuota / GB).toFixed(2) : 7} required /></label>
        {!awal && (
          <label className="label">Password awal
            <IsianSandi name="sandi" autoComplete="new-password" minLength={8} placeholder="Kosongkan = dibuatkan acak" />
          </label>
        )}
        {galat && <p className="pesan-galat" role="alert">{galat}</p>}
        <button type="submit" className="tombol tombol--penuh" disabled={sibuk}>{sibuk ? "Menyimpan…" : awal ? "Simpan" : "Buat akun"}</button>
      </form>
    </Lembar>
  );
}

function FormReset({ buka, nama, onTutup, onSimpan }: { buka: boolean; nama: string; onTutup: () => void; onSimpan: (sandi: string) => Promise<void> }) {
  const [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState("");
  return (
    <Lembar buka={buka} onTutup={onTutup} judul="Atur ulang password">
      <form className="form" onSubmit={async (e) => {
        e.preventDefault();
        aturSibuk(true); aturGalat("");
        try { await onSimpan(String(new FormData(e.currentTarget).get("sandi") ?? "")); } catch (x) { aturGalat((x as Error).message); } finally { aturSibuk(false); }
      }}>
        <p className="dialog-isi">{nama} langsung keluar dari semua perangkat dan wajib membuat password sendiri saat masuk lagi.</p>
        <label className="label">Password baru
          <IsianSandi name="sandi" autoComplete="new-password" minLength={8} placeholder="Kosongkan = dibuatkan acak" />
        </label>
        {galat && <p className="pesan-galat" role="alert">{galat}</p>}
        <button type="submit" className="tombol tombol--penuh" disabled={sibuk}>{sibuk ? "Menyimpan…" : "Atur ulang"}</button>
      </form>
    </Lembar>
  );
}
