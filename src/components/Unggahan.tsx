"use client";
// Pengelola unggahan: antre satu per satu, kirim per potongan 8 MB, lanjut otomatis kalau koneksi putus,
// tampilkan panel kemajuan di atas menu bawah.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { api, denganToken, segarkan, GalatApi } from "./klien";
import { buatPratinjau, buatThumb } from "./thumb";
import { ukuranTeks } from "@/lib/format";
import Ikon from "./Ikon";

type Tugas = { kunci: number; nama: string; ukuran: number; terkirim: number; status: "antre" | "kirim" | "selesai" | "gagal"; pesan?: string };
type Pesanan = { kunci: number; file: File; induk: string | null; t?: string | null };

const Ctx = createContext<{ pilih: (induk: string | null, t?: string | null, media?: boolean) => void; kirim: (f: File[], induk: string | null, t?: string | null) => void } | null>(null);
export const useUnggah = () => useContext(Ctx)!;

const tunggu = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function unggahSatu(p: Pesanan, maju: (n: number) => void) {
  const { file, induk, t } = p;
  const thumb = buatThumb(file);
  const { id, potongan } = await api<{ id: string; potongan: number }>(denganToken("/api/unggah", t), {
    json: { induk, nama: file.name, ukuran: file.size, mime: file.type || null },
  });
  let posisi = 0, coba = 0;
  while (posisi < file.size) {
    const akhir = Math.min(file.size, posisi + potongan);
    try {
      const r = await api<{ diterima: number }>(denganToken(`/api/unggah/${id}?mulai=${posisi}`, t), { metode: "PUT", body: file.slice(posisi, akhir) });
      posisi = r.diterima;
      coba = 0;
      maju(posisi);
    } catch (e) {
      if (e instanceof GalatApi && e.status === 409 && /^\d+$/.test(e.message)) { posisi = Number(e.message); continue; }
      if (e instanceof GalatApi && e.status < 500 && e.status !== 408 && e.status !== 429) throw e;
      if (++coba > 4) throw e;
      await tunggu(1500 * coba); // sinyal putus sebentar: coba lagi dari posisi yang diterima server
      posisi = (await api<{ diterima: number }>(denganToken(`/api/unggah/${id}`, t)).catch(() => ({ diterima: posisi }))).diterima;
    }
  }
  await api(denganToken(`/api/unggah/${id}`, t), { metode: "POST" });
  const b = await thumb;
  if (b) await api(denganToken(`/api/thumb/${id}`, t), { metode: "PUT", body: b }).catch(() => null);
  const pr = await buatPratinjau(file);
  if (pr) await api(denganToken(`/api/pratinjau/${id}`, t), { metode: "PUT", body: pr }).catch(() => null);
}

export function PenyediaUnggah({ children }: { children: React.ReactNode }) {
  const [tugas, aturTugas] = useState<Tugas[]>([]);
  const [buka, aturBuka] = useState(false);
  const antre = useRef<Pesanan[]>([]);
  const jalan = useRef(false);
  const nomor = useRef(0);
  const masukan = useRef<HTMLInputElement>(null);
  const tujuan = useRef<{ induk: string | null; t?: string | null }>({ induk: null });

  const ubah = (kunci: number, u: Partial<Tugas>) => aturTugas((d) => d.map((x) => (x.kunci === kunci ? { ...x, ...u } : x)));

  const proses = useCallback(async () => {
    if (jalan.current) return;
    jalan.current = true;
    while (antre.current.length) {
      const p = antre.current.shift()!;
      ubah(p.kunci, { status: "kirim" });
      try {
        await unggahSatu(p, (n) => ubah(p.kunci, { terkirim: n }));
        ubah(p.kunci, { status: "selesai", terkirim: p.file.size });
        segarkan();
      } catch (e) {
        ubah(p.kunci, { status: "gagal", pesan: e instanceof Error ? e.message : "Gagal mengunggah." });
      }
    }
    jalan.current = false;
  }, []);

  const kirim = useCallback((files: File[], induk: string | null, t?: string | null) => {
    if (!files.length) return;
    const baru = files.map((file) => ({ kunci: ++nomor.current, file, induk, t }));
    aturTugas((d) => [...d.filter((x) => x.status === "kirim" || x.status === "antre"), ...baru.map((b) => ({ kunci: b.kunci, nama: b.file.name, ukuran: b.file.size, terkirim: 0, status: "antre" as const }))]);
    antre.current.push(...baru);
    proses();
  }, [proses]);

  const pilih = useCallback((induk: string | null, t?: string | null, media = false) => {
    tujuan.current = { induk, t };
    const el = masukan.current!;
    el.accept = media ? "image/*,video/*" : "";
    el.value = "";
    el.click();
  }, []);

  const aktif = tugas.filter((x) => x.status === "antre" || x.status === "kirim");
  const total = tugas.reduce((a, x) => a + x.ukuran, 0) || 1;
  const persen = Math.round((tugas.reduce((a, x) => a + x.terkirim, 0) / total) * 100);
  const gagal = tugas.filter((x) => x.status === "gagal").length;
  const semuaBeres = tugas.length > 0 && !aktif.length && !gagal;
  useEffect(() => {
    if (!semuaBeres) return;
    const t = setTimeout(() => { aturTugas((d) => (d.every((x) => x.status === "selesai") ? [] : d)); aturBuka(false); }, 4000);
    return () => clearTimeout(t);
  }, [semuaBeres]);

  return (
    <Ctx.Provider value={{ pilih, kirim }}>
      {children}
      <input ref={masukan} type="file" multiple hidden onChange={(e) => kirim([...(e.target.files ?? [])], tujuan.current.induk, tujuan.current.t)} />
      {tugas.length > 0 && (
        <div className="unggah-panel" role="status">
          <button type="button" className="unggah-kepala" onClick={() => aturBuka(!buka)} aria-expanded={buka}>
            <span className="unggah-ikon"><Ikon nama={aktif.length ? "unggah" : gagal ? "tutup" : "centang"} ukuran={18} /></span>
            <span className="unggah-teks">
              <b>{aktif.length ? `Mengunggah ${tugas.length - aktif.length + 1} dari ${tugas.length}` : gagal ? `${gagal} file gagal diunggah` : `${tugas.length} file terunggah`}</b>
              <span className="bilah"><span style={{ width: `${persen}%` }} /></span>
            </span>
            {!aktif.length && (
              <span className="unggah-tutup" role="button" tabIndex={0} aria-label="Tutup" onClick={(e) => { e.stopPropagation(); aturTugas([]); aturBuka(false); }}
                onKeyDown={(e) => { if (e.key === "Enter") { aturTugas([]); aturBuka(false); } }}>
                <Ikon nama="tutup" ukuran={16} />
              </span>
            )}
          </button>
          {buka && (
            <ul className="unggah-daftar">
              {tugas.map((x) => (
                <li key={x.kunci} className={`unggah-baris unggah-baris--${x.status}`}>
                  <span className="potong">{x.nama}</span>
                  <small>{x.status === "gagal" ? x.pesan : x.status === "selesai" ? ukuranTeks(x.ukuran) : x.status === "antre" ? "Menunggu" : `${Math.round((x.terkirim / (x.ukuran || 1)) * 100)}%`}</small>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Ctx.Provider>
  );
}
