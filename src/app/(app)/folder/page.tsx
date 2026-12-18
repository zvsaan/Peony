"use client";
import Penjelajah from "@/components/Penjelajah";

export default function HalamanFolder() {
  return <Penjelajah id={null} hrefFolder={(id) => (id ? `/folder/${id}` : "/folder")} />;
}
