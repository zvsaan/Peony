"use client";
// Pengaturan: akun, penyimpanan, dibagikan ke saya, link aktif, sampah, ganti password, keluar.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { tanggalTeks, ukuranTeks } from "@/lib/format";
import { api, segarkan, useData } from "@/components/klien";
import { Lembar, useToast } from "@/components/Lembar";
import { useSaya } from "@/components/Penyedia";
import Ikon, { type NamaIkon } from "@/components/Ikon";
import { FormSandi } from "@/components/FormSandi";
import Kepala from "@/components/Kepala";
import { Cincin } from "@/components/KartuRuang";

type TautanSaya = { tautan: { token: string; peran: "lihat" | "edit"; kedaluwarsa: number | null; id: string; nama: string; jenis: "folder" | "file" }[] };

function Baris({ ikon, label, ket, href, onClick, bahaya }: { ikon: NamaIkon; label: string; ket?: string; href?: string; onClick?: () => void; bahaya?: boolean }) {
  const isi = (
    <>
      <span className={`ubin ${bahaya ? "ubin--bahaya" : ""}`}><Ikon nama={ikon} ukuran={22} /></span>
      <span className="baris-teks"><b>{label}</b>{ket && <small>{ket}</small>}</span>
      {!bahaya && <Ikon nama="maju" ukuran={16} className="redup" />}
    </>
  );
  return href ? <Link href={href} className="baris baris-utama baris--tautan">{isi}</Link>
    : <button type="button" className="baris baris-utama baris--tautan" onClick={onClick}>{isi}</button>;
}

export default function HalamanPengaturan() {
  const router = useRouter();
  const toast = useToast();
  const saya = useSaya();
  const { data: info } = useData<{ terpakai: number; kuota: number }>("/api/saya");
  const { data: tautan } = useData<TautanSaya>("/api/tautan");
  const [sandi, aturSandi] = useState(false);
  const [link, aturLink] = useState(false);

  const matikan = async (id: string) => {
    try { await api(`/api/bagi/${id}`, { json: { tautan: { peran: null } } }); toast("Link dimatikan"); segarkan(); } catch (e) { toast((e as Error).message); }
  };

  return (
    <div className="halaman">
      <Kepala judul="Pengaturan" />

      <section className="kartu profil">
        <span className="avatar avatar--besar">{saya.nama[0]}</span>
        <span className="baris-teks"><b>{saya.nama}</b><small>{saya.email}</small></span>
      </section>

      {info && (
        <Link href="/bersihkan" className="kartu-ruang">
          <Cincin persen={Math.min(100, (info.terpakai / info.kuota) * 100)} ukuran={60} tebal={7} />
          <span className="kartu-ruang-teks">
            <small>Penyimpanan</small>
            <b>{ukuranTeks(info.terpakai)} dari {ukuranTeks(info.kuota)}</b>
          </span>
          <Ikon nama="maju" ukuran={16} className="redup" />
        </Link>
      )}

      <div className="daftar">
        <Baris ikon="orangDua" label="Dibagikan ke saya" href="/dibagikan" />
        <Baris ikon="tautan" label="Link yang aktif" ket={tautan ? `${tautan.tautan.length} link` : undefined} onClick={() => aturLink(true)} />
        <Baris ikon="sampah" label="Sampah" href="/sampah" />
        <Baris ikon="gembok" label="Ganti password" onClick={() => aturSandi(true)} />
        <Baris ikon="keluar" label="Keluar" bahaya onClick={async () => { await api("/api/keluar", { metode: "POST" }).catch(() => null); router.replace("/masuk"); router.refresh(); }} />
      </div>

      <Lembar buka={sandi} onTutup={() => aturSandi(false)} judul="Ganti password">
        <FormSandi tanyaLama onSelesai={() => { aturSandi(false); toast("Password diganti. Perangkat lain otomatis keluar."); }} />
      </Lembar>

      <Lembar buka={link} onTutup={() => aturLink(false)} judul="Link yang aktif" lebar>
        {!tautan?.tautan.length ? <p className="dialog-isi">Belum ada file atau folder yang dibagikan lewat link.</p> : (
          <ul className="daftar-link">
            {tautan.tautan.map((l) => (
              <li key={l.token}>
                <span className="baris-teks">
                  <b className="potong">{l.nama}</b>
                  <small>{l.peran === "edit" ? "Bisa edit" : "Bisa lihat"}{l.kedaluwarsa ? ` · sampai ${tanggalTeks(l.kedaluwarsa)}` : ""}</small>
                </span>
                <button type="button" className="tombol tombol--kecil tombol--lunak" onClick={async () => {
                  try { await navigator.clipboard.writeText(`${location.origin}/s/${l.token}`); toast("Link disalin"); } catch { toast("Tidak bisa menyalin."); }
                }}>Salin</button>
                <button type="button" className="tombol tombol--kecil tombol--bahaya-lunak" onClick={() => matikan(l.id)}>Matikan</button>
              </li>
            ))}
          </ul>
        )}
      </Lembar>
    </div>
  );
}
