// Muncul seketika saat pindah halaman (sudah di-prefetch), sambil halaman berikutnya datang dari server.
import { Kerangka } from "@/components/Item";

export default function Memuat() {
  return (
    <div className="isi">
      <header className="kepala-halaman"><span className="kerangka-judul" /></header>
      <Kerangka baris={4} />
    </div>
  );
}
