"use client";
// Penyedia bersama untuk halaman yang butuh login: data pengguna, folder yang sedang dibuka (tujuan tombol +), toast, unggahan.
import { createContext, useContext, useState } from "react";
import { PenyediaToast } from "./Lembar";
import { PenyediaUnggah } from "./Unggahan";

export type Saya = { nama: string; email: string; /** masih memakai password awal: data belum boleh dimuat */ harusGanti?: boolean };
type FolderAktif = { id: string | null; bisaTambah: boolean };

const CtxSaya = createContext<Saya>({ nama: "", email: "" });
const CtxFolder = createContext<{ aktif: FolderAktif; atur: (f: FolderAktif) => void }>({ aktif: { id: null, bisaTambah: true }, atur: () => {} });
export const useSaya = () => useContext(CtxSaya);
export const useFolderAktif = () => useContext(CtxFolder);

export default function Penyedia({ saya, children }: { saya: Saya; children: React.ReactNode }) {
  const [aktif, atur] = useState<FolderAktif>({ id: null, bisaTambah: true });
  return (
    <CtxSaya.Provider value={saya}>
      <CtxFolder.Provider value={{ aktif, atur }}>
        <PenyediaToast>
          <PenyediaUnggah>{children}</PenyediaUnggah>
        </PenyediaToast>
      </CtxFolder.Provider>
    </CtxSaya.Provider>
  );
}

/** Penyedia untuk tamu di halaman tautan bagikan (tanpa data pengguna). */
export function PenyediaTamu({ children }: { children: React.ReactNode }) {
  return <PenyediaToast><PenyediaUnggah>{children}</PenyediaUnggah></PenyediaToast>;
}
