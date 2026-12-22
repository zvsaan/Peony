"use client";
import { useRouter } from "next/navigation";
import { FormSandi } from "@/components/FormSandi";
import { KepalaBesar } from "@/components/Kepala";

export default function SandiAwalAdmin() {
  const router = useRouter();
  return (
    <div className="isi admin-sempit">
      <KepalaBesar judul="Ganti password dulu" />
      <p className="dialog-isi">Ini pertama kali kamu masuk sebagai admin. Buat password baru sebelum membuka panel.</p>
      <section className="kartu">
        <FormSandi tanyaLama={false} url="/api/admin/sandi" tombol="Simpan & buka panel" onSelesai={() => router.refresh()} />
      </section>
    </div>
  );
}
