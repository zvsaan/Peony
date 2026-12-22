"use client";
// Akun admin: daftar admin, tambah admin, hapus admin lain, ganti password sendiri.
import { useState } from "react";
import type { BarisAdmin } from "@/lib/admin";
import { tanggalTeks } from "@/lib/format";
import { api, segarkan, useData } from "@/components/klien";
import { Lembar, useToast } from "@/components/Lembar";
import { KepalaBesar } from "@/components/Kepala";
import { Kerangka } from "@/components/Item";
import { FormSandi } from "@/components/FormSandi";
import Ikon from "@/components/Ikon";
import { SandiSekali, Yakin } from "@/components/admin/bersama";

export default function HalamanKeamanan() {
  const toast = useToast();
  const { data } = useData<{ admin: BarisAdmin[]; saya: number }>("/api/admin/akun-admin");
  const [dialog, aturDialog] = useState<null | "sandi" | "tambah">(null);
  const [hapus, aturHapus] = useState<BarisAdmin | null>(null);
  const [sandi, aturSandi] = useState<{ judul: string; sandi: string } | null>(null);
  const [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState("");

  return (
    <div className="isi">
      <KepalaBesar judul="Admin & keamanan" kanan={<button type="button" className="tombol tombol--kecil" onClick={() => aturDialog("tambah")}><Ikon nama="tambah" ukuran={18} />Tambah admin</button>} />
      <p className="dialog-isi">Akun admin terpisah dari akun Drive: tidak punya penyimpanan sendiri, hanya bisa masuk ke panel ini lewat /admin/masuk.</p>
      {!data ? <Kerangka baris={2} /> : (
        <ul className="jd-daftar">
          {data.admin.map((a) => (
            <li key={a.id} className="baris">
              <span className="baris-utama">
                <span className="avatar">{a.nama[0]}</span>
                <span className="baris-teks">
                  <b>{a.nama}{a.id === data.saya ? " (kamu)" : ""}</b>
                  <small>{a.email} · sejak {tanggalTeks(a.dibuat)}{a.harusGanti ? " · belum ganti password" : ""}</small>
                </span>
              </span>
              {a.id !== data.saya && <button type="button" className="baris-menu" onClick={() => aturHapus(a)} aria-label={`Hapus admin ${a.nama}`}><Ikon nama="sampah" ukuran={20} /></button>}
            </li>
          ))}
        </ul>
      )}
      <ul className="jd-daftar">
        <li className="baris">
          <button type="button" className="baris-utama" onClick={() => aturDialog("sandi")}>
            <span className="menu-ikon"><Ikon nama="gembok" ukuran={20} /></span>
            <span className="baris-teks"><b>Ganti password admin</b><small>Perangkat lain otomatis keluar</small></span>
            <Ikon nama="maju" ukuran={18} className="jd-panah" />
          </button>
        </li>
      </ul>

      <Lembar buka={dialog === "sandi"} onTutup={() => aturDialog(null)} judul="Ganti password admin">
        <FormSandi tanyaLama url="/api/admin/sandi" onSelesai={() => { aturDialog(null); toast("Password admin diganti"); }} />
      </Lembar>

      <Lembar buka={dialog === "tambah"} onTutup={() => aturDialog(null)} judul="Tambah admin">
        <form className="form" onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          aturSibuk(true); aturGalat("");
          try {
            const r = await api<{ sandi: string }>("/api/admin/akun-admin", { json: { nama: f.get("nama"), email: f.get("email") } });
            segarkan(); aturDialog(null); aturSandi({ judul: `Password admin ${f.get("nama")}`, sandi: r.sandi });
          } catch (x) { aturGalat((x as Error).message); } finally { aturSibuk(false); }
        }}>
          <p className="dialog-isi">Admin baru punya akses penuh ke semua akun dan file. Password sementara dibuatkan acak.</p>
          <label className="label">Nama<input className="isian" name="nama" required maxLength={60} /></label>
          <label className="label">Email<input className="isian" name="email" type="email" required inputMode="email" /></label>
          {galat && <p className="pesan-galat" role="alert">{galat}</p>}
          <button type="submit" className="tombol tombol--penuh" disabled={sibuk}>{sibuk ? "Menyimpan…" : "Tambah admin"}</button>
        </form>
      </Lembar>

      {hapus && (
        <Yakin buka judul={`Hapus admin ${hapus.nama}?`} tombol="Hapus admin" isi={`${hapus.email} tidak bisa masuk ke panel admin lagi.`}
          onTutup={() => aturHapus(null)} onYa={async () => { await api(`/api/admin/akun-admin/${hapus.id}`, { metode: "DELETE" }); toast("Admin dihapus"); segarkan(); }} />
      )}
      <SandiSekali sandi={sandi?.sandi ?? null} judul={sandi?.judul ?? ""} onTutup={() => aturSandi(null)} />
    </div>
  );
}
