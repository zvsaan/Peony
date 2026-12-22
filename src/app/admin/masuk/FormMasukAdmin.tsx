"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/components/klien";
import IsianSandi from "@/components/IsianSandi";

export default function FormMasukAdmin() {
  const router = useRouter();
  const [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState("");
  return (
    <form className="form" onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      aturSibuk(true); aturGalat("");
      try {
        await api("/api/admin/masuk", { json: { email: f.get("email"), sandi: f.get("sandi") } });
        router.replace("/admin");
        router.refresh();
      } catch (x) { aturGalat((x as Error).message); aturSibuk(false); }
    }}>
      <label className="label">Email admin
        <input className="isian" name="email" type="email" autoComplete="username" inputMode="email" required />
      </label>
      <label className="label">Password
        <IsianSandi name="sandi" autoComplete="current-password" required />
      </label>
      {galat && <p className="pesan-galat" role="alert">{galat}</p>}
      <button type="submit" className="tombol tombol--penuh" disabled={sibuk}>{sibuk ? "Masuk…" : "Masuk"}</button>
    </form>
  );
}
