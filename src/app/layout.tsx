import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import DaftarSW from "@/components/DaftarSW";
import SplashPeony from "@/components/SplashPeony";
import "./globals.css";

// font sama dengan Navo
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--nf-jakarta", display: "swap" });

export const metadata: Metadata = {
  title: "Peony",
  description: "Simpan, lihat, dan bagikan foto, video, dan file.",
  applicationName: "Peony",
  appleWebApp: { capable: true, title: "Peony", statusBarStyle: "default" },
  icons: { icon: "/favicon-32.png", apple: "/apple-touch-icon.png" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#faf6f8",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body>
        {children}
        <DaftarSW />
        <SplashPeony />
      </body>
    </html>
  );
}
