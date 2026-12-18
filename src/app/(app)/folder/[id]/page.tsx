"use client";
import { use } from "react";
import Penjelajah from "@/components/Penjelajah";

export default function HalamanIsiFolder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <Penjelajah id={id} hrefFolder={(x) => (x ? `/folder/${x}` : "/folder")} />;
}
