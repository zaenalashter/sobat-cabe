# Sobat Cabe — Metode Mas Udin (PWA)

Aplikasi penjadwalan & perawatan cabai Ori 212 (rawit/keriting) berdasarkan *Panduan Cabai Ori 212 Mas Udin, Edisi 3 (920 mdpl)*.

- Input tanggal tanam → jadwal otomatis H-14 … panen (olah lahan, pupuk dasar, kocor H-1, kocor akar, susulan, fungisida, spray vegetatif/generatif, Cal-Ha/Vitaron bergantian, dst.)
- Dosis dihitung dari jumlah tanaman; kalkulator kebutuhan
- Panduan lengkap (14 bagian), matriks pencampuran, diagnosa gejala
- Catatan panen & balik modal, cadangkan/pulihkan JSON
- Offline, bisa di-install (PWA), data tersimpan di perangkat

## Jalankan
```bash
npm install
npm run dev
npm run build   # tsc + vite build + service worker
npm run icons   # regenerasi ikon PNG
```

## Deploy ke Vercel
Impor repo di Vercel (preset **Vite**, build `npm run build`, output `dist`) atau `npx vercel --prod`. `vercel.json` sudah menangani SPA rewrite.

## Pengingat WhatsApp
Pengiriman terjadwal berjalan di server (Vercel Function + Cron, tiap jam; pengingat dikirim sekali sehari pada jam WIB yang dipilih di Setelan, bawaan 04.00, dengan satu percobaan ulang sejam kemudian), jadi kunci API tidak pernah ada di browser.

1. Buat database Upstash Redis (Vercel → Storage/Marketplace) — otomatis mengisi `UPSTASH_REDIS_REST_URL` / `_TOKEN`.
2. Isi environment variables di Vercel sesuai [.env.example](.env.example): `APP_SECRET`, `CRON_SECRET`, dan `WA_*` untuk API WhatsApp Anda (URL, header token, template body).
3. Deploy ulang, lalu buka **Setelan → Pengingat WhatsApp**: isi nomor + kode rahasia (`APP_SECRET`), tekan *Kirim pesan tes*, lalu aktifkan.

Aplikasi otomatis menyinkronkan jadwal & centang tugas ke server; tugas yang sudah dicentang tidak diingatkan lagi.

## Notifikasi push (Android/Chrome)
Muncul di layar HP walau aplikasi tertutup, memakai server & cron yang sama dengan WhatsApp.

1. Jalankan `npm run vapid`, salin tiga baris hasilnya (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`) ke Environment Variables Vercel, lalu deploy ulang.
2. Buka aplikasi di Chrome HP → menu **Instal aplikasi** (disarankan).
3. **Setelan → Pengingat di luar aplikasi**: isi kode rahasia, aktifkan *Notifikasi push*, tekan *Kirim notifikasi tes*.

## Ekspor kalender
Info lahan (atau Setelan, untuk semua lahan) → **Unduh jadwal (.ics)**, lalu buka berkasnya di HP. Alarm ditangani kalender sendiri dan tidak butuh internet. Impor ulang setelah jadwal berubah; UID tetap sehingga acara diperbarui, bukan digandakan.
