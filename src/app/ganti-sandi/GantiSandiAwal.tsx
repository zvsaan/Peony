"use client";
import { useRouter } from "next/navigation";
import { FormSandi } from "@/components/FormSandi";

export default function GantiSandiAwal() {
  const router = useRouter();
  return <FormSandi tanyaLama={false} onSelesai={() => { router.replace("/"); router.refresh(); }} />;
}
