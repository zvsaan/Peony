import { redirect } from "next/navigation";

// Ganti password awal sekarang berupa lembar di Beranda; alamat lama ini tinggal diteruskan.
export default function HalamanGantiSandi() {
  redirect("/");
}
