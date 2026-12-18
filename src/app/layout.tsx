import type { Metadata, Viewport } from "next";
import DaftarSW from "@/components/DaftarSW";
import "./globals.css";

export const metadata: Metadata = {
  title: "Peony",
  description: "Simpan, lihat, dan bagikan foto, video, dan file.",
  applicationName: "Peony",
  appleWebApp: { capable: true, title: "Peony", statusBarStyle: "default" },
  icons: { icon: "/favicon-32.png", apple: "/apple-touch-icon.png" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        {children}
        <DaftarSW />
      </body>
    </html>
  );
}
