import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Peony",
    short_name: "Peony",
    description: "Simpan, lihat, dan bagikan foto, video, dan file.",
    start_url: "/",
    display: "standalone",
    background_color: "#ec4f8e",
    theme_color: "#ec4f8e",
    lang: "id",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
