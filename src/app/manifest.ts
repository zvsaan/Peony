import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Peony",
    short_name: "Peony",
    description: "Simpan, lihat, dan bagikan foto, video, dan file.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf6f8",
    theme_color: "#faf6f8",
    lang: "id",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
