# Peony

PWA penyimpanan file pribadi ala Drive (tema pink): unggah foto/video/file, folder, sampah 30 hari, berbagi lewat link (bisa lihat / bisa edit) dan antar akun.

- Next.js 16 + React 19, SQLite bawaan Node (`node:sqlite`), tanpa server database.
- Data di `data/` (atau env `PEONY_DATA`): `peony.db`, `berkas/` (file asli), `thumb/` (thumbnail buatan browser).
- Dua akun dibuat otomatis saat database kosong, password awal `password`, wajib diganti saat login pertama.
- Kuota 7 GB per akun, maksimal 200 MB per file, unggahan ditolak kalau sisa disk server < 5 GB.

```bash
npm install
echo "AUTH_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))")" > .env
npm test && npm run build && npm start
```

Di belakang nginx: `client_max_body_size 16m;` (unggahan dikirim per potongan 8 MB).
