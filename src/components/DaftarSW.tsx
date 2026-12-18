"use client";
import { useEffect } from "react";

/** Daftarkan service worker (supaya bisa dipasang sebagai aplikasi). */
export default function DaftarSW() {
  useEffect(() => {
    if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
