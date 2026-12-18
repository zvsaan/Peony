import { createReadStream, statSync } from "node:fs";
import { Readable } from "node:stream";
import { jawab } from "@/lib/api";
import { pelakuDari } from "@/lib/sesi";
import { Galat, wajibPeran } from "@/lib/akses";
import { jalurBerkas } from "@/lib/db";
import { bolehInline } from "@/lib/format";

/** Isi file, mendukung Range (video bisa digeser). ?unduh=1 = paksa unduh. Jenis berisiko selalu diunduh. */
export const GET = jawab(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { item } = wajibPeran((await params).id, await pelakuDari(req), "lihat");
  if (item.jenis !== "file" || !item.siap) throw new Galat(404, "File tidak ditemukan.");
  const ukuran = statSync(jalurBerkas(item.id)).size;
  const inline = bolehInline(item.mime) && !new URL(req.url).searchParams.get("unduh");
  const nama = encodeURIComponent(item.nama);
  const kepala: Record<string, string> = {
    "content-type": inline ? item.mime! : "application/octet-stream",
    "content-disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${nama}`,
    "accept-ranges": "bytes",
    "cache-control": "private, max-age=3600",
    "x-content-type-options": "nosniff",
    "content-security-policy": "sandbox; default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'",
  };
  const range = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (range && ukuran > 0) {
    let awal = range[1] ? Number(range[1]) : NaN, akhir = range[2] ? Number(range[2]) : ukuran - 1;
    if (Number.isNaN(awal)) { awal = Math.max(0, ukuran - akhir); akhir = ukuran - 1; } // bytes=-500 = 500 byte terakhir
    akhir = Math.min(akhir, ukuran - 1);
    if (awal > akhir || awal >= ukuran) return new Response(null, { status: 416, headers: { "content-range": `bytes */${ukuran}` } });
    const arus = Readable.toWeb(createReadStream(jalurBerkas(item.id), { start: awal, end: akhir })) as ReadableStream;
    return new Response(arus, { status: 206, headers: { ...kepala, "content-range": `bytes ${awal}-${akhir}/${ukuran}`, "content-length": String(akhir - awal + 1) } });
  }
  const arus = Readable.toWeb(createReadStream(jalurBerkas(item.id))) as ReadableStream;
  return new Response(arus, { headers: { ...kepala, "content-length": String(ukuran) } });
});
