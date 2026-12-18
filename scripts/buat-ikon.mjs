// Ikon PWA Peony dari public/logo-peony.svg. Jalankan: npm run ikon (sharp ikut terpasang bersama Next.js).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const pub = fileURLToPath(new URL("../public/", import.meta.url));
const svg = readFileSync(join(pub, "logo-peony.svg"));
// ikon persegi penuh (sudut dibulatkan sendiri oleh HP), jadi buang rx di latar
const penuh = Buffer.from(svg.toString().replace('rx="18"', 'rx="0"'));
for (const [nama, ukuran, sumber] of [["icon-512.png", 512, penuh], ["icon-192.png", 192, penuh], ["apple-touch-icon.png", 180, penuh], ["favicon-32.png", 32, svg]]) {
  await sharp(sumber, { density: 400 }).resize(ukuran, ukuran).png().toFile(join(pub, nama));
}
console.log("ikon Peony dibuat");
