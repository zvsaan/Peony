"use client";
// Thumbnail dibuat di browser saat unggah (foto: diperkecil, video: satu bingkai di detik ke-1), supaya server tidak perlu ffmpeg.
const SISI = 360;

function keJpeg(sumber: CanvasImageSource, lebar: number, tinggi: number): Promise<Blob | null> {
  const skala = Math.min(1, SISI / Math.min(lebar, tinggi));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(lebar * skala));
  c.height = Math.max(1, Math.round(tinggi * skala));
  const ctx = c.getContext("2d");
  if (!ctx) return Promise.resolve(null);
  ctx.drawImage(sumber, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.78));
}

async function thumbFoto(f: File): Promise<Blob | null> {
  const b = await createImageBitmap(f, { imageOrientation: "from-image" } as ImageBitmapOptions);
  try { return await keJpeg(b, b.width, b.height); } finally { b.close(); }
}

function thumbVideo(f: File): Promise<Blob | null> {
  return new Promise((ok) => {
    const url = URL.createObjectURL(f);
    const v = document.createElement("video");
    const selesai = (b: Blob | null) => { clearTimeout(batas); URL.revokeObjectURL(url); v.removeAttribute("src"); v.load(); ok(b); };
    const batas = setTimeout(() => selesai(null), 15_000);
    v.muted = true;
    v.playsInline = true;
    v.preload = "metadata";
    v.onloadedmetadata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 2); };
    v.onseeked = () => { keJpeg(v, v.videoWidth, v.videoHeight).then(selesai, () => selesai(null)); };
    v.onerror = () => selesai(null);
    v.src = url;
  });
}

/** Thumbnail JPEG atau null kalau jenisnya tidak didukung browser (mis. HEIC di Chrome). */
export async function buatThumb(f: File): Promise<Blob | null> {
  try {
    if (f.type.startsWith("image/") && f.type !== "image/svg+xml") return await thumbFoto(f);
    if (f.type.startsWith("video/")) return await thumbVideo(f);
  } catch { /* format tidak didukung: tampil dengan ikon saja */ }
  return null;
}
