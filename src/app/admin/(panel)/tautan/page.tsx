"use client";
// Semua link bagikan: salin, ubah akses, atur masa berlaku, matikan.
import { useState } from "react";
import type { BarisTautan } from "@/lib/admin";
import { tanggalTeks } from "@/lib/format";
import { api, segarkan, useData } from "@/components/klien";
import { Lembar, TombolLembar, useToast } from "@/components/Lembar";
import { KepalaBesar } from "@/components/Kepala";
import { Kerangka, Kosong } from "@/components/Item";
import Ikon from "@/components/Ikon";

const HARI = 86_400_000;

export default function HalamanTautan() {
  const toast = useToast();
  const { data } = useData<{ tautan: BarisTautan[] }>("/api/admin/tautan");
  const [pilih, aturPilih] = useState<BarisTautan | null>(null);
  const atur = async (t: BarisTautan, peran: "lihat" | "edit" | null, kedaluwarsa?: number | null, pesan?: string) => {
    try {
      await api("/api/admin/tautan", { json: { item: t.item, peran, kedaluwarsa } });
      toast(pesan ?? (peran ? "Link diperbarui" : "Link dimatikan")); segarkan(); aturPilih(null);
    } catch (e) { toast((e as Error).message); }
  };
  return (
    <div className="isi">
      <KepalaBesar judul="Link" />
      {!data ? <Kerangka baris={3} /> : !data.tautan.length ? <Kosong ikon="tautan" judul="Belum ada link" isi="Link dibuat dari menu item di File & folder." /> : (
        <ul className="jd-daftar">
          {data.tautan.map((t) => (
            <li key={t.token} className="baris">
              <button type="button" className="baris-utama" onClick={() => aturPilih(t)}>
                <span className={`menu-ikon ${t.berlaku ? "" : "menu-ikon--bahaya"}`}><Ikon nama="tautan" ukuran={19} /></span>
                <span className="baris-teks">
                  <b>{t.nama}</b>
                  <small>
                    {t.pemilik} · {t.peran === "edit" ? "bisa edit" : "bisa lihat"} · {t.kedaluwarsa ? `sampai ${tanggalTeks(t.kedaluwarsa)}` : "tanpa batas"}
                    {!t.berlaku && <span className="teks-bahaya"> · tidak berlaku</span>}
                  </small>
                </span>
                <Ikon nama="titik" ukuran={20} className="jd-panah" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {pilih && (
        <Lembar buka onTutup={() => aturPilih(null)} judul={pilih.nama}>
          <p className="lembar-sub">Milik {pilih.pemilik} · dibuat {tanggalTeks(pilih.dibuat)}</p>
          <div className="menu-daftar">
            <TombolLembar ikon="salin" label="Salin link" onClick={async () => {
              try { await navigator.clipboard.writeText(`${location.origin}/s/${pilih.token}`); toast("Link disalin"); } catch { toast("Tidak bisa menyalin."); }
            }} />
            {pilih.peran !== "lihat" && <TombolLembar ikon="mata" label="Ubah jadi bisa lihat saja" onClick={() => atur(pilih, "lihat")} />}
            {pilih.peran !== "edit" && <TombolLembar ikon="pensil" label="Ubah jadi bisa edit" onClick={() => atur(pilih, "edit")} />}
            <TombolLembar ikon="jam" label="Berlaku 7 hari lagi" onClick={() => atur(pilih, pilih.peran, Date.now() + 7 * HARI, "Berlaku 7 hari lagi")} />
            {pilih.kedaluwarsa && <TombolLembar ikon="jam" label="Tanpa batas waktu" onClick={() => atur(pilih, pilih.peran, null, "Tanpa batas waktu")} />}
            <TombolLembar ikon="tutup" label="Matikan link" bahaya onClick={() => atur(pilih, null)} />
          </div>
        </Lembar>
      )}
    </div>
  );
}
