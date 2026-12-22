"use client";
// File & folder semua akun: jelajah Drive per akun, semua file (urut terbaru/terbesar/nama), sampah, dan cari.
import { use, useCallback, useMemo, useState } from "react";
import type { BarisPengguna, HasilItem, ItemAdmin } from "@/lib/admin";
import { api, segarkan, useData } from "@/components/klien";
import { DialogNama, useToast } from "@/components/Lembar";
import { KepalaBesar } from "@/components/Kepala";
import { Kerangka, Kosong } from "@/components/Item";
import Ikon from "@/components/Ikon";
import { BarisItemAdmin, Segmen, useAksiAdmin } from "@/components/admin/bersama";

type Tampil = "jelajah" | "semua" | "sampah";
type Urut = "baru" | "besar" | "nama";

export default function HalamanFile({ searchParams }: { searchParams: Promise<{ pemilik?: string; tampil?: string }> }) {
  const awal = use(searchParams);
  const toast = useToast();
  const { data: akun } = useData<{ pengguna: BarisPengguna[] }>("/api/admin/pengguna");
  const [tampil, aturTampil] = useState<Tampil>(awal.tampil === "semua" || awal.tampil === "sampah" ? awal.tampil : "jelajah");
  const [pemilikPilih, aturPemilik] = useState<number | null>(awal.pemilik ? Number(awal.pemilik) : null);
  const [induk, aturInduk] = useState<string | null>(null);
  const [q, aturQ] = useState("");
  const [urut, aturUrut] = useState<Urut>("baru");
  const [folderBaru, aturFolderBaru] = useState(false);

  // jelajah butuh satu akun: default akun pertama
  const pemilik = tampil === "jelajah" ? (pemilikPilih ?? akun?.pengguna[0]?.id ?? null) : pemilikPilih;
  const cari = q.trim();
  const params = new URLSearchParams({ tampil: cari && tampil === "jelajah" ? "semua" : tampil });
  if (pemilik !== null) params.set("pemilik", String(pemilik));
  if (tampil === "jelajah" && induk && !cari) params.set("induk", induk);
  if (cari) params.set("q", cari);
  if (tampil !== "jelajah") params.set("urut", urut);
  const url = tampil === "jelajah" && pemilik === null ? null : `/api/admin/item?${params}`;
  const { data, galat } = useData<HasilItem>(url);

  // halaman berikutnya menempel pada halaman pertama tempat ia dimuat (dibuang kalau halaman pertama dimuat ulang)
  const [sambungan, aturSambungan] = useState<{ dari: HasilItem; item: ItemAdmin[]; lagi: boolean } | null>(null);
  const [memuat, aturMemuat] = useState(false);
  const lanjut = sambungan?.dari === data ? sambungan : null;
  const items = useMemo(() => (data ? (lanjut ? [...data.item, ...lanjut.item] : data.item) : []), [data, lanjut]);
  const lagi = lanjut ? lanjut.lagi : !!data?.lagi;
  const muatLagi = useCallback(() => {
    if (!data || !url || memuat) return;
    aturMemuat(true);
    api<HasilItem>(`${url}&mulai=${items.length}`)
      .then((h) => {
        const ada = new Set(items.map((i) => i.id));
        aturSambungan({ dari: data, item: [...(lanjut?.item ?? []), ...h.item.filter((i) => !ada.has(i.id))], lagi: h.lagi });
      })
      .catch((e) => toast((e as Error).message))
      .finally(() => aturMemuat(false));
  }, [data, url, memuat, items, lanjut, toast]);

  const aksi = useAksiAdmin(tampil === "jelajah" ? (f) => { aturInduk(f.id); aturQ(""); } : undefined);
  const gantiTampil = (t: Tampil) => { aturTampil(t); aturInduk(null); };
  const gantiAkun = (id: number | null) => { aturPemilik(id); aturInduk(null); };

  return (
    <div className="isi">
      <KepalaBesar judul="File & folder" kanan={tampil === "jelajah" && pemilik !== null && !cari
        ? <button type="button" className="tombol tombol--kecil" onClick={() => aturFolderBaru(true)}><Ikon nama="tambah" ukuran={18} />Folder baru</button>
        : undefined} />

      <div className="admin-alat">
        <Segmen label="Tampilan" nilai={tampil} atur={gantiTampil} pilihan={[["jelajah", "Jelajah"], ["semua", "Semua file"], ["sampah", "Sampah"]]} />
        <label className="admin-cari">
          <Ikon nama="cari" ukuran={20} />
          <input type="search" value={q} onChange={(e) => aturQ(e.target.value)} placeholder="Cari nama file atau folder" aria-label="Cari" enterKeyHint="search" />
        </label>
        <div className="admin-chip" role="radiogroup" aria-label="Akun">
          {tampil !== "jelajah" && <button type="button" role="radio" aria-checked={pemilik === null} className={pemilik === null ? "aktif" : ""} onClick={() => gantiAkun(null)}>Semua akun</button>}
          {akun?.pengguna.map((u) => (
            <button key={u.id} type="button" role="radio" aria-checked={pemilik === u.id} className={pemilik === u.id ? "aktif" : ""} onClick={() => gantiAkun(u.id)}>{u.nama}</button>
          ))}
          {tampil !== "jelajah" && (
            <select className="admin-urut" value={urut} onChange={(e) => aturUrut(e.target.value as Urut)} aria-label="Urutkan">
              <option value="baru">Terbaru</option><option value="besar">Terbesar</option><option value="nama">Nama</option>
            </select>
          )}
        </div>
      </div>

      {tampil === "jelajah" && !cari && data && data.jalur.length > 1 && (
        <nav className="admin-jalur" aria-label="Lokasi">
          {data.jalur.map((j, n) => (
            <span key={j.id ?? "akar"}>
              {n > 0 && <Ikon nama="maju" ukuran={14} />}
              {n === data.jalur.length - 1 ? <b>{j.nama}</b> : <button type="button" onClick={() => aturInduk(j.id)}>{j.nama}</button>}
            </span>
          ))}
        </nav>
      )}

      {galat && !data ? <p className="pesan-galat">{galat.message}</p>
        : !data ? <Kerangka baris={5} />
        : !items.length ? <Kosong ikon={tampil === "sampah" ? "sampah" : "folder"} judul={cari ? "Tidak ada yang cocok" : tampil === "sampah" ? "Sampah kosong" : "Folder ini kosong"} />
        : (
          <section className="seksi">
            <div className="seksi-kepala"><h2 className="judul-seksi">{data.total.toLocaleString("id-ID")} item</h2></div>
            <ul className="jd-daftar">
              {items.map((i) => <BarisItemAdmin key={i.id} item={i} onBuka={() => aksi.buka(i)} onMenu={() => aksi.menu(i)} />)}
            </ul>
            {lagi && <button type="button" className="tombol tombol--lunak admin-lagi" onClick={muatLagi} disabled={memuat}>{memuat ? "Memuat…" : "Muat lagi"}</button>}
          </section>
        )}

      {aksi.elemen}
      <DialogNama buka={folderBaru} judul="Folder baru" tombol="Buat" onTutup={() => aturFolderBaru(false)}
        onSimpan={async (nama) => { await api("/api/admin/item", { json: { pemilik, induk, nama } }); toast("Folder dibuat"); segarkan(); }} />
    </div>
  );
}
