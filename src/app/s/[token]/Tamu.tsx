"use client";
import type { ItemKlien } from "@/lib/drive";
import { denganToken, useData } from "@/components/klien";
import Penjelajah from "@/components/Penjelajah";
import Penampil from "@/components/Penampil";
import { Kerangka } from "@/components/Item";

export default function Tamu({ token, akar, folder }: { token: string; akar: { id: string; jenis: "folder" | "file" }; folder: string | null }) {
  const href = (id: string | null) => (!id || id === akar.id ? `/s/${token}` : `/s/${token}?f=${encodeURIComponent(id)}`);
  const { data: file } = useData<ItemKlien>(akar.jenis === "file" ? denganToken(`/api/item/${akar.id}`, token) : null);
  if (akar.jenis === "file") {
    return file ? <Penampil item={file} daftar={[file]} t={token} onPilih={() => {}} onTutup={() => {}} tanpaTutup /> : <Kerangka baris={2} />;
  }
  return <Penjelajah id={folder ?? akar.id} t={token} akarTautan={akar.id} hrefFolder={href} />;
}
