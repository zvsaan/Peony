"use client";
// Semua berbagi antar akun: ubah akses (lihat/edit) atau cabut.
import { useState } from "react";
import type { BarisBagi } from "@/lib/admin";
import { api, segarkan, useData, useKini } from "@/components/klien";
import { Lembar, TombolLembar, useToast } from "@/components/Lembar";
import { KepalaBesar } from "@/components/Kepala";
import { Kerangka, Kosong } from "@/components/Item";
import Ikon from "@/components/Ikon";
import { waktuTeks } from "@/components/admin/bersama";

export default function HalamanBagi() {
  const toast = useToast();
  const kini = useKini();
  const { data } = useData<{ bagi: BarisBagi[] }>("/api/admin/bagi");
  const [pilih, aturPilih] = useState<BarisBagi | null>(null);
  const atur = async (b: BarisBagi, peran: "lihat" | "edit" | null) => {
    try {
      await api("/api/admin/bagi", { json: { item: b.item, email: b.email, peran } });
      toast(peran ? `Sekarang bisa ${peran}` : "Berbagi dicabut"); segarkan(); aturPilih(null);
    } catch (e) { toast((e as Error).message); }
  };
  return (
    <div className="isi">
      <KepalaBesar judul="Berbagi" />
      <p className="dialog-isi">File & folder yang dibagikan langsung ke akun lain. Untuk membagikan item baru, buka menu item di File & folder.</p>
      {!data ? <Kerangka baris={3} /> : !data.bagi.length ? <Kosong ikon="bagikan" judul="Belum ada yang dibagikan" /> : (
        <ul className="jd-daftar">
          {data.bagi.map((b) => (
            <li key={`${b.item}-${b.pengguna}`} className="baris">
              <button type="button" className="baris-utama" onClick={() => aturPilih(b)}>
                <span className="menu-ikon"><Ikon nama={b.jenis === "folder" ? "folder" : "dokumen"} ukuran={19} /></span>
                <span className="baris-teks">
                  <b>{b.nama}</b>
                  <small>{b.pemilik} → {b.penggunaNama} · {b.peran === "edit" ? "bisa edit" : "bisa lihat"}{kini ? ` · ${waktuTeks(b.dibuat, kini)}` : ""}</small>
                </span>
                <Ikon nama="titik" ukuran={20} className="jd-panah" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {pilih && (
        <Lembar buka onTutup={() => aturPilih(null)} judul={pilih.nama}>
          <p className="lembar-sub">Dari {pilih.pemilik} ke {pilih.penggunaNama} ({pilih.email})</p>
          <div className="menu-daftar">
            {pilih.peran !== "lihat" && <TombolLembar ikon="mata" label="Ubah jadi bisa lihat saja" onClick={() => atur(pilih, "lihat")} />}
            {pilih.peran !== "edit" && <TombolLembar ikon="pensil" label="Ubah jadi bisa edit" onClick={() => atur(pilih, "edit")} />}
            <TombolLembar ikon="tutup" label="Cabut berbagi" bahaya onClick={() => atur(pilih, null)} />
          </div>
        </Lembar>
      )}
    </div>
  );
}
