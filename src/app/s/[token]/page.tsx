// Halaman tamu untuk link bagikan: folder bisa dijelajah (?f=subfolder), file tampil sendiri.
import type { Metadata } from "next";
import { tautanBerlaku } from "@/lib/akses";
import { itemById } from "@/lib/db";
import { PenyediaTamu } from "@/components/Penyedia";
import Tamu from "./Tamu";

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ f?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = tautanBerlaku((await params).token);
  const i = t && itemById(t.item);
  return { title: i ? `${i.nama} · Peony` : "Link tidak berlaku · Peony", robots: { index: false, follow: false } };
}

export default async function HalamanTamu({ params, searchParams }: Props) {
  const { token } = await params;
  const { f } = await searchParams;
  const t = tautanBerlaku(token);
  const i = t && itemById(t.item);
  if (!t || !i) {
    return (
      <main className="layar-masuk">
        <div className="masuk-kartu">
          <h1 className="logo logo--besar">Peony<span>.</span></h1>
          <p className="masuk-judul">Link tidak berlaku</p>
          <p className="masuk-sub">Link ini sudah dimatikan, kedaluwarsa, atau filenya sudah dihapus pemiliknya.</p>
        </div>
      </main>
    );
  }
  return (
    <PenyediaTamu>
      <main className="aplikasi aplikasi--tamu">
        <Tamu token={token} akar={{ id: i.id, jenis: i.jenis }} folder={f ?? null} />
      </main>
    </PenyediaTamu>
  );
}
