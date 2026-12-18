// Pembantu tampilan yang dipakai server & browser: ukuran file, jenis file, waktu relatif, validasi nama.

export type JenisFile = "foto" | "video" | "audio" | "dokumen" | "lainnya";

const desimal = (n: number) => (n >= 100 ? Math.round(n).toString() : n.toFixed(1).replace(/\.0$/, "")).replace(".", ",");

/** 0 B · 512 KB · 2,6 MB · 1,2 GB (KB/MB/GB = 1024). */
export function ukuranTeks(b: number): string {
  if (b < 1024) return `${b} B`;
  const satuan = ["KB", "MB", "GB", "TB"];
  let n = b / 1024, i = 0;
  while (n >= 1024 && i < satuan.length - 1) { n /= 1024; i++; }
  return `${desimal(n)} ${satuan[i]}`;
}

const EKSTENSI_DOKUMEN = /\.(pdf|docx?|xlsx?|pptx?|odt|ods|odp|txt|md|csv|rtf|pages|numbers|key)$/i;

export function jenisFile(mime: string | null, nama: string): JenisFile {
  const m = (mime ?? "").toLowerCase();
  if (m.startsWith("image/") || /\.(jpe?g|png|gif|webp|heic|heif|avif|bmp)$/i.test(nama)) return "foto";
  if (m.startsWith("video/") || /\.(mp4|mov|m4v|webm|mkv|avi|3gp)$/i.test(nama)) return "video";
  if (m.startsWith("audio/") || /\.(mp3|m4a|wav|ogg|aac|flac|opus)$/i.test(nama)) return "audio";
  if (m === "application/pdf" || m.startsWith("text/") || m.includes("document") || m.includes("sheet") || m.includes("presentation") || EKSTENSI_DOKUMEN.test(nama)) return "dokumen";
  return "lainnya";
}

export const LABEL_JENIS: Record<JenisFile, string> = { foto: "Foto", video: "Video", audio: "Musik & audio", dokumen: "Dokumen", lainnya: "Lainnya" };

/** Hanya jenis ini yang boleh tampil langsung di browser; selain itu selalu diunduh (cegah HTML/SVG berbahaya). */
const INLINE = /^(image\/(png|jpeg|gif|webp|avif|bmp)|video\/(mp4|webm|quicktime|ogg|x-m4v)|audio\/[\w.+-]+|application\/pdf|text\/plain)$/;
export const bolehInline = (mime: string | null) => !!mime && INLINE.test(mime.toLowerCase());

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
/** Tanggal pendek WIB, mis. "12 Des 2026". */
export function tanggalTeks(ms: number): string {
  const d = new Date(ms + 7 * 3_600_000);
  return `${d.getUTCDate()} ${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function waktuRelatif(ms: number, kini: number): string {
  const detik = Math.max(0, Math.round((kini - ms) / 1000));
  if (detik < 60) return "baru saja";
  const menit = Math.floor(detik / 60);
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  const hari = Math.floor(jam / 24);
  if (hari === 1) return "kemarin";
  if (hari < 7) return `${hari} hari lalu`;
  return tanggalTeks(ms);
}

/** Nama file/folder: dirapikan; null kalau tidak boleh dipakai. */
export function rapikanNama(nama: string): string | null {
  const n = nama.normalize("NFC").replace(/\s+/g, " ").trim();
  if (!n || n.length > 150 || n === "." || n === "..") return null;
  if (/[/\\\u0000-\u001f\u007f]/.test(n)) return null;
  return n;
}

/** "foto.jpg" → ["foto", ".jpg"]; dipakai saat ganti nama supaya ekstensi tidak ikut terpilih. */
export function pisahEkstensi(nama: string): [string, string] {
  const i = nama.lastIndexOf(".");
  return i > 0 && i >= nama.length - 6 ? [nama.slice(0, i), nama.slice(i)] : [nama, ""];
}
