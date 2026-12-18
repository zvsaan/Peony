"use client";
// Login pertama: lembar dari bawah di atas Beranda untuk mengganti password awal.
// Tidak bisa ditutup sebelum password baru tersimpan; data akun baru dimuat setelahnya.
import { useRouter } from "next/navigation";
import { Lembar, useToast } from "./Lembar";
import { FormSandi } from "./FormSandi";
import { api } from "./klien";

const tetapBuka = () => {};

export default function SandiAwal({ nama }: { nama: string }) {
  const router = useRouter();
  const toast = useToast();
  return (
    <Lembar buka onTutup={tetapBuka} judul="Buat password baru">
      <p className="lembar-sub">
        Halo, {nama.split(" ")[0]}! Ini pertama kali kamu masuk. Ganti password awal dulu biar akunmu aman.
      </p>
      <FormSandi tanyaLama={false} tombol="Simpan dan mulai" onSelesai={() => { toast("Password tersimpan. Selamat datang!"); router.refresh(); }} />
      <button type="button" className="lembar-keluar" onClick={async () => {
        await api("/api/keluar", { metode: "POST" }).catch(() => {});
        router.replace("/masuk");
        router.refresh();
      }}>Bukan kamu? Keluar</button>
    </Lembar>
  );
}
