"use client";
// Lembar bagikan ala Drive: akses umum lewat link (mati / bisa lihat / bisa edit, masa berlaku) + bagikan ke akun lain.
import { useEffect, useState } from "react";
import type { InfoBagi, PeranBagi } from "@/lib/bagikan";
import { api, segarkan, type ItemKlien } from "./klien";
import { Lembar, useToast } from "./Lembar";
import { UbinItem } from "./Item";
import Ikon from "./Ikon";
import { tanggalTeks } from "@/lib/format";

const MASA = [{ label: "Tanpa batas", hari: 0 }, { label: "1 hari", hari: 1 }, { label: "7 hari", hari: 7 }, { label: "30 hari", hari: 30 }];

export default function LembarBagi({ item, onTutup }: { item: ItemKlien | null; onTutup: () => void }) {
  const [info, aturInfo] = useState<InfoBagi | null>(null);
  const [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState("");
  const toast = useToast();

  useEffect(() => {
    if (!item) return;
    let batal = false;
    api<InfoBagi>(`/api/bagi/${item.id}`).then((i) => { if (!batal) { aturInfo(i); aturGalat(""); } }).catch((e: Error) => { if (!batal) aturGalat(e.message); });
    return () => { batal = true; aturInfo(null); };
  }, [item]);

  const kirim = async (json: unknown) => {
    if (!item) return;
    aturSibuk(true); aturGalat("");
    try { aturInfo(await api<InfoBagi>(`/api/bagi/${item.id}`, { json })); segarkan(); } catch (e) { aturGalat((e as Error).message); } finally { aturSibuk(false); }
  };
  /** hari: masa berlaku baru (0 = tanpa batas); tidak diisi = masa berlaku lama tetap. */
  const aturTautan = (peran: PeranBagi | null, hari?: number) => kirim({ tautan: { peran, hari } });
  const link = info?.tautan ? `${location.origin}/s/${info.tautan.token}` : "";
  const salin = async () => {
    try { await navigator.clipboard.writeText(link); toast("Link disalin"); } catch { toast("Tidak bisa menyalin. Tekan lama link untuk menyalin."); }
  };
  const bagikan = () => navigator.share?.({ title: item?.nama, url: link }).catch(() => {});
  const peranLink = info?.tautan?.peran ?? null;

  return (
    <Lembar buka={!!item} onTutup={onTutup} judul="Bagikan" lebar>
      {item && (
        <div className="bagi">
          <div className="bagi-item"><UbinItem item={item} /><b className="potong">{item.nama}</b></div>

          <h3 className="bagi-sub">Siapa saja yang punya link</h3>
          <div className="segmen" role="radiogroup" aria-label="Akses link">
            {([[null, "Mati"], ["lihat", "Bisa lihat"], ["edit", "Bisa edit"]] as const).map(([p, label]) => (
              <button key={label} type="button" role="radio" aria-checked={peranLink === p} className={peranLink === p ? "aktif" : ""} disabled={sibuk || !info}
                onClick={() => aturTautan(p)}>{label}</button>
            ))}
          </div>
          <p className="bagi-ket">
            {peranLink === "edit" ? "Orang yang punya link bisa melihat, mengunggah, mengganti nama, dan menghapus isi tanpa login."
              : peranLink === "lihat" ? "Orang yang punya link bisa melihat dan mengunduh tanpa login."
              : "Hanya kamu dan orang yang kamu tambahkan di bawah."}
          </p>
          {info?.tautan && (
            <>
              <div className="bagi-link">
                <Ikon nama="tautan" ukuran={18} />
                <input readOnly value={link} aria-label="Link bagikan" onFocus={(e) => e.target.select()} />
              </div>
              <div className="bagi-tombol">
                <button type="button" className="tombol" onClick={salin}><Ikon nama="salin" ukuran={18} />Salin link</button>
                {typeof navigator !== "undefined" && "share" in navigator && <button type="button" className="tombol tombol--lunak" onClick={bagikan}><Ikon nama="bagikan" ukuran={18} />Kirim</button>}
              </div>
              <label className="bagi-masa">
                <span>Berlaku</span>
                <select value="" onChange={(e) => aturTautan(peranLink, Number(e.target.value))} disabled={sibuk}>
                  <option value="" disabled>{info.tautan.kedaluwarsa ? `sampai ${tanggalTeks(info.tautan.kedaluwarsa)}` : "tanpa batas"}</option>
                  {MASA.map((m) => <option key={m.hari} value={m.hari}>{m.label}</option>)}
                </select>
              </label>
            </>
          )}

          <h3 className="bagi-sub">Orang</h3>
          <ul className="bagi-orang">
            {info?.orang.map((o) => (
              <li key={o.email}>
                <span className="avatar avatar--kecil">{o.nama[0]}</span>
                <span className="bagi-orang-teks"><b>{o.nama}</b><small>{o.email}</small></span>
                <select value={o.peran} disabled={sibuk} aria-label={`Akses ${o.nama}`}
                  onChange={(e) => kirim({ orang: { email: o.email, peran: e.target.value === "hapus" ? null : e.target.value } })}>
                  <option value="lihat">Bisa lihat</option>
                  <option value="edit">Bisa edit</option>
                  <option value="hapus">Hapus akses</option>
                </select>
              </li>
            ))}
            {info?.calon.map((c) => (
              <li key={c.email}>
                <span className="avatar avatar--kecil avatar--redup">{c.nama[0]}</span>
                <span className="bagi-orang-teks"><b>{c.nama}</b><small>{c.email}</small></span>
                <button type="button" className="tombol tombol--kecil tombol--lunak" disabled={sibuk} onClick={() => kirim({ orang: { email: c.email, peran: "lihat" } })}>Bagikan</button>
              </li>
            ))}
          </ul>
          {galat && <p className="pesan-galat">{galat}</p>}
        </div>
      )}
    </Lembar>
  );
}
