"use client";
// Komponen bersama panel admin. Semuanya dirakit dari komponen Peony yang sudah ada
// (jd-daftar, kartu, lembar bawah, segmen), tanpa gaya baru selain tata letak.
import { useState } from "react";
import type { BarisPengguna, ItemAdmin } from "@/lib/admin";
import type { InfoBagi } from "@/lib/bagikan";
import { ukuranTeks, waktuRelatif } from "@/lib/format";
import { api, segarkan, useData, useKini } from "@/components/klien";
import { DialogNama, DialogYakin, Lembar, TombolLembar, useToast } from "@/components/Lembar";
import { UbinItem, keteranganItem } from "@/components/Item";
import Ikon from "@/components/Ikon";

export const urlLihat = (id: string, bagian?: "thumb" | "pratinjau" | "unduh") =>
  bagian === "unduh" ? `/api/admin/lihat/${id}?unduh=1` : `/api/admin/lihat/${id}${bagian ? `?bagian=${bagian}` : ""}`;

/** Kartu angka di Ringkasan. */
export function Angka({ label, nilai, ket, ikon }: { label: string; nilai: string; ket?: string; ikon: React.ComponentProps<typeof Ikon>["nama"] }) {
  return (
    <div className="kartu admin-angka">
      <span className="menu-ikon"><Ikon nama={ikon} ukuran={19} /></span>
      <small>{label}</small>
      <b>{nilai}</b>
      {ket && <em>{ket}</em>}
    </div>
  );
}

/** Satu baris item lintas akun: thumbnail lewat rute admin, keterangan = pemilik · ukuran. */
export function BarisItemAdmin({ item, onBuka, onMenu }: { item: ItemAdmin; onBuka: () => void; onMenu: () => void }) {
  const kini = useKini();
  return (
    <li className="baris">
      <button type="button" className="baris-utama" onClick={onBuka}>
        <UbinItem item={item} srcThumb={item.thumb ? urlLihat(item.id, "thumb") : undefined} />
        <span className="baris-teks">
          <b>{item.nama}</b>
          <small>
            {item.pemilikNama} · {keteranganItem(item, kini)}
            {item.adaDiSampah && <span className="teks-bahaya"> · di sampah</span>}
          </small>
        </span>
      </button>
      <button type="button" className="baris-menu" onClick={onMenu} aria-label={`Menu ${item.nama}`}><Ikon nama="titik" ukuran={20} /></button>
    </li>
  );
}

/** Password sementara: ditampilkan sekali, bisa disalin. */
export function SandiSekali({ sandi, judul, onTutup }: { sandi: string | null; judul: string; onTutup: () => void }) {
  const toast = useToast();
  return (
    <Lembar buka={!!sandi} onTutup={onTutup} judul={judul}>
      <p className="dialog-isi">Berikan password ini ke pemilik akun. Password hanya ditampilkan sekali dan wajib diganti saat pertama masuk.</p>
      <div className="admin-sandi">
        <code>{sandi}</code>
        <button type="button" className="tombol tombol--kecil tombol--lunak" onClick={async () => {
          try { await navigator.clipboard.writeText(sandi ?? ""); toast("Password disalin"); } catch { toast("Tidak bisa menyalin."); }
        }}>Salin</button>
      </div>
      <div className="dialog-aksi"><button type="button" className="tombol" onClick={onTutup}>Selesai</button></div>
    </Lembar>
  );
}

/** Pilihan segmen kecil (Tidak / Lihat / Edit). */
export function Segmen<T extends string>({ nilai, pilihan, atur, label }: { nilai: T; pilihan: [T, string][]; atur: (v: T) => void; label: string }) {
  return (
    <div className="segmen" role="radiogroup" aria-label={label} style={{ gridTemplateColumns: `repeat(${pilihan.length}, 1fr)` }}>
      {pilihan.map(([v, l]) => (
        <button key={v} type="button" role="radio" aria-checked={nilai === v} className={nilai === v ? "aktif" : ""} onClick={() => atur(v)}>{l}</button>
      ))}
    </div>
  );
}

type Dialog = null | "menu" | "nama" | "pindah" | "akun" | "bagi" | "sampah" | "hapus";

/** Menu aksi untuk satu item (dipakai di halaman File & Ringkasan). */
export function useAksiAdmin(onBukaFolder?: (i: ItemAdmin) => void) {
  const toast = useToast();
  const [item, aturItem] = useState<ItemAdmin | null>(null);
  const [dialog, aturDialog] = useState<Dialog>(null);
  const tutup = () => aturDialog(null);
  const jalankan = async (f: () => Promise<unknown>, pesan: string) => {
    try { await f(); toast(pesan); segarkan(); tutup(); } catch (e) { toast((e as Error).message); }
  };

  const buka = (i: ItemAdmin) => {
    if (i.jenis === "folder") { if (onBukaFolder) onBukaFolder(i); else { aturItem(i); aturDialog("menu"); } return; }
    window.open(urlLihat(i.id), "_blank", "noopener");
  };
  const menu = (i: ItemAdmin) => { aturItem(i); aturDialog("menu"); };

  const elemen = item && (
    <>
      <Lembar buka={dialog === "menu"} onTutup={tutup} judul={item.nama}>
        <p className="lembar-sub">{item.pemilikNama} · {item.jenis === "folder" ? `${item.isi?.jumlah ?? 0} file · ${ukuranTeks(item.isi?.ukuran ?? 0)}` : ukuranTeks(item.ukuran)}</p>
        <div className="menu-daftar">
          {item.jenis === "file" && <TombolLembar ikon="mata" label="Buka" onClick={() => { tutup(); window.open(urlLihat(item.id), "_blank", "noopener"); }} />}
          {item.jenis === "file" && <TombolLembar ikon="unduh" label="Unduh" onClick={() => { tutup(); location.assign(urlLihat(item.id, "unduh")); }} />}
          {item.jenis === "folder" && onBukaFolder && <TombolLembar ikon="folder" label="Buka folder" onClick={() => { tutup(); onBukaFolder(item); }} />}
          <TombolLembar ikon="pensil" label="Ganti nama" onClick={() => aturDialog("nama")} />
          {!item.adaDiSampah && <TombolLembar ikon="pindah" label="Pindahkan ke folder lain" onClick={() => aturDialog("pindah")} />}
          <TombolLembar ikon="orang" label="Pindahkan ke akun lain" ket={`Sekarang milik ${item.pemilikNama}`} onClick={() => aturDialog("akun")} />
          {!item.adaDiSampah && <TombolLembar ikon="bagikan" label="Berbagi & link" onClick={() => aturDialog("bagi")} />}
          {item.dihapus !== null
            ? <TombolLembar ikon="pulihkan" label="Pulihkan dari sampah" onClick={() => jalankan(() => api(`/api/admin/item/${item.id}`, { json: { aksi: "pulihkan" } }), "Dipulihkan")} />
            : !item.adaDiSampah && <TombolLembar ikon="sampah" label="Pindahkan ke sampah" onClick={() => aturDialog("sampah")} />}
          <TombolLembar ikon="sampah" label="Hapus permanen" bahaya onClick={() => aturDialog("hapus")} />
        </div>
      </Lembar>

      <DialogNama buka={dialog === "nama"} judul="Ganti nama" awal={item.nama} tombol="Simpan" onTutup={tutup}
        onSimpan={async (nama) => { await api(`/api/admin/item/${item.id}`, { metode: "PATCH", json: { nama } }); toast("Nama diganti"); segarkan(); }} />

      {dialog === "pindah" && <LembarPindah item={item} onTutup={tutup}
        onPilih={(induk) => jalankan(() => api(`/api/admin/item/${item.id}`, { metode: "PATCH", json: { induk } }), "Dipindahkan")} />}

      {dialog === "akun" && <LembarAkun item={item} onTutup={tutup}
        onPilih={(u) => jalankan(() => api(`/api/admin/item/${item.id}`, { metode: "PATCH", json: { pemilik: u.id } }), `Sekarang milik ${u.nama}`)} />}

      {dialog === "bagi" && <LembarBagiAdmin item={item} onTutup={tutup} />}

      <DialogYakin buka={dialog === "sampah"} judul="Pindahkan ke sampah?" tombol="Pindahkan"
        isi={`"${item.nama}" milik ${item.pemilikNama} masuk sampah akun itu dan terhapus otomatis setelah 30 hari.`}
        onTutup={tutup} onYa={async () => { await api(`/api/admin/item/${item.id}`, { json: { aksi: "sampah" } }); toast("Dipindahkan ke sampah"); segarkan(); }} />

      <DialogYakin buka={dialog === "hapus"} judul="Hapus permanen?" tombol="Hapus permanen"
        isi={`"${item.nama}"${item.jenis === "folder" ? " beserta seluruh isinya" : ""} milik ${item.pemilikNama} dihapus selamanya dari server. Tidak bisa dibatalkan.`}
        onTutup={tutup} onYa={async () => { await api(`/api/admin/item/${item.id}`, { metode: "DELETE" }); toast("Dihapus permanen"); segarkan(); }} />
    </>
  );
  return { buka, menu, elemen };
}

/** Pilih folder tujuan di akun yang sama (atau akar Drive). */
function LembarPindah({ item, onTutup, onPilih }: { item: ItemAdmin; onTutup: () => void; onPilih: (induk: string | null) => void }) {
  const { data } = useData<{ folder: { id: string; jalur: string }[] }>(`/api/admin/folder?pemilik=${item.pemilikId}`);
  // tidak boleh ke dirinya sendiri / ke dalam isinya sendiri (server juga menolak)
  const sendiri = data?.folder.find((f) => f.id === item.id)?.jalur;
  const pilihan = data?.folder.filter((f) => f.id !== item.induk && !(sendiri && (f.jalur === sendiri || f.jalur.startsWith(`${sendiri} / `)))) ?? [];
  return (
    <Lembar buka onTutup={onTutup} judul="Pindahkan ke" lebar>
      <ul className="jd-daftar admin-pilih">
        {item.induk !== null && (
          <li className="baris"><button type="button" className="baris-utama" onClick={() => onPilih(null)}>
            <span className="menu-ikon"><Ikon nama="beranda" ukuran={19} /></span><span className="baris-teks"><b>Drive {item.pemilikNama} (paling luar)</b></span>
          </button></li>
        )}
        {pilihan.map((f) => (
          <li key={f.id} className="baris"><button type="button" className="baris-utama" onClick={() => onPilih(f.id)}>
            <span className="menu-ikon"><Ikon nama="folder" ukuran={19} /></span><span className="baris-teks"><b>{f.jalur}</b></span>
          </button></li>
        ))}
        {data && !pilihan.length && item.induk === null && <li className="baris"><span className="baris-utama redup">Belum ada folder lain di akun ini.</span></li>}
      </ul>
    </Lembar>
  );
}

/** Pilih akun baru untuk item. */
function LembarAkun({ item, onTutup, onPilih }: { item: ItemAdmin; onTutup: () => void; onPilih: (u: BarisPengguna) => void }) {
  const { data } = useData<{ pengguna: BarisPengguna[] }>("/api/admin/pengguna");
  return (
    <Lembar buka onTutup={onTutup} judul="Pindahkan ke akun">
      <p className="lembar-sub">{item.jenis === "folder" ? "Folder beserta seluruh isinya" : "File"} pindah ke paling luar Drive akun tujuan dan dihitung di kuotanya.</p>
      <ul className="jd-daftar admin-pilih">
        {data?.pengguna.filter((u) => u.id !== item.pemilikId).map((u) => (
          <li key={u.id} className="baris"><button type="button" className="baris-utama" onClick={() => onPilih(u)}>
            <span className="avatar">{u.nama[0]}</span><span className="baris-teks"><b>{u.nama}</b><small>{u.email}</small></span>
          </button></li>
        ))}
      </ul>
    </Lembar>
  );
}

type PeranAtau = "tidak" | "lihat" | "edit";
const PILIHAN: [PeranAtau, string][] = [["tidak", "Tidak"], ["lihat", "Lihat"], ["edit", "Edit"]];

/** Atur berbagi ke akun lain & link untuk satu item. */
function LembarBagiAdmin({ item, onTutup }: { item: ItemAdmin; onTutup: () => void }) {
  const toast = useToast();
  const { data, muat } = useData<InfoBagi>(`/api/admin/bagi?item=${item.id}`);
  const atur = async (f: () => Promise<unknown>) => { try { await f(); muat(); segarkan(); } catch (e) { toast((e as Error).message); } };
  const semua = data ? [...data.orang.map((o) => ({ email: o.email, nama: o.nama, peran: o.peran as PeranAtau })), ...data.calon.map((c) => ({ ...c, peran: "tidak" as PeranAtau }))] : [];
  const link = data?.tautan;
  return (
    <Lembar buka onTutup={onTutup} judul="Berbagi & link" lebar>
      <p className="lembar-sub">{item.nama} · milik {item.pemilikNama}</p>
      {!data ? <p className="dialog-isi">Memuat…</p> : (
        <div className="admin-bagi">
          {semua.map((o) => (
            <div key={o.email} className="admin-bagi-baris">
              <span className="avatar">{o.nama[0]}</span>
              <span className="baris-teks"><b>{o.nama}</b><small>{o.email}</small></span>
              <Segmen label={`Akses ${o.nama}`} nilai={o.peran} pilihan={PILIHAN}
                atur={(v) => atur(() => api("/api/admin/bagi", { json: { item: item.id, email: o.email, peran: v === "tidak" ? null : v } }))} />
            </div>
          ))}
          {!semua.length && <p className="dialog-isi">Belum ada akun lain untuk dibagikan.</p>}
          <div className="admin-bagi-baris">
            <span className="menu-ikon"><Ikon nama="tautan" ukuran={19} /></span>
            <span className="baris-teks"><b>Link</b><small>{link ? (link.kedaluwarsa ? `Berlaku sampai ${new Date(link.kedaluwarsa).toLocaleDateString("id-ID")}` : "Tanpa batas waktu") : "Mati"}</small></span>
            <Segmen label="Akses link" nilai={(link?.peran ?? "tidak") as PeranAtau} pilihan={[["tidak", "Mati"], ["lihat", "Lihat"], ["edit", "Edit"]]}
              atur={(v) => atur(() => api("/api/admin/tautan", { json: { item: item.id, peran: v === "tidak" ? null : v } }))} />
          </div>
          {link && (
            <button type="button" className="tombol tombol--lunak" onClick={async () => {
              try { await navigator.clipboard.writeText(`${location.origin}/s/${link.token}`); toast("Link disalin"); } catch { toast("Tidak bisa menyalin."); }
            }}><Ikon nama="salin" ukuran={18} />Salin link</button>
          )}
        </div>
      )}
    </Lembar>
  );
}

export const waktuTeks = (ms: number, kini: number | null) => (kini ? waktuRelatif(ms, kini) : "");

/** Konfirmasi; kalau `ketik` diisi, tombol baru aktif setelah teks itu diketik persis (untuk aksi yang menghapus banyak data). */
export function Yakin({ buka, judul, isi, tombol, ketik, bahaya = true, onTutup, onYa }: {
  buka: boolean; judul: string; isi: string; tombol: string; ketik?: string; bahaya?: boolean; onTutup: () => void; onYa: () => Promise<void>;
}) {
  const [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState("");
  const [teks, aturTeks] = useState("");
  const boleh = !ketik || teks.trim().toLowerCase() === ketik.toLowerCase();
  return (
    <Lembar buka={buka} onTutup={() => { aturTeks(""); onTutup(); }} judul={judul}>
      <p className="dialog-isi">{isi}</p>
      {ketik && (
        <label className="label">Ketik <code>{ketik}</code> untuk lanjut
          <input className="isian" value={teks} onChange={(e) => aturTeks(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} />
        </label>
      )}
      {galat && <p className="pesan-galat">{galat}</p>}
      <div className="dialog-aksi">
        <button type="button" className="tombol tombol--lunak" onClick={() => { aturTeks(""); onTutup(); }}>Batal</button>
        <button type="button" className={`tombol ${bahaya ? "tombol--bahaya" : ""}`} disabled={sibuk || !boleh} onClick={async () => {
          aturSibuk(true); aturGalat("");
          try { await onYa(); aturTeks(""); onTutup(); } catch (x) { aturGalat(x instanceof Error ? x.message : "Gagal."); } finally { aturSibuk(false); }
        }}>{sibuk ? "Memproses…" : tombol}</button>
      </div>
    </Lembar>
  );
}
