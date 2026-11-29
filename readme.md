# Shoeclean Backend

REST API untuk Shoeclean, sistem manajemen dan kasir usaha cuci sepatu. Dipakai oleh aplikasi Flutter (repositori frontend terpisah).

## Teknologi

- Node.js, Express 5, TypeScript 
- MySQL (Aiven) lewat `mysql2`, koneksi SSL
- JWT (`jsonwebtoken`) dan `bcrypt` untuk password
- `zod` untuk validasi data
- `multer` + `multer-storage-cloudinary` + Cloudinary untuk unggah foto (maks. 2 MB, jpg/jpeg/png/webp)
- `midtrans-client` untuk pembayaran online
- `cors` dan `dotenv` untuk konfigurasi *environment* dan akses *cross-origin*

## Fitur

- Tiga role: `admin`, `kasir`, `washer`, dibatasi di sisi server lewat JWT
- Pesanan dengan nomor resi `SC-YYYYMMDD-NNN` (urut per hari, zona WIB)
- Alur status berurutan: `diterima` → `dicuci` → `dikeringkan` → `dicek` → `selesai`
  - washer dan admin boleh memajukan sampai `dicek`
  - `selesai` hanya admin, dan wajib foto sesudah dicuci
- Foto sebelum dicuci wajib saat pesanan dibuat
- Riwayat perubahan status (`order_logs`)
- Pembayaran manual oleh kasir/admin atau online lewat Midtrans
- Pelacakan pesanan publik lewat nomor resi (tanpa nomor telepon)
- CRUD layanan dan manajemen akun pegawai oleh admin

## Menjalankan

### 1. Prasyarat

Node.js 18 atau lebih baru, database MySQL, akun Cloudinary, dan akun Midtrans (sandbox cukup).

### 2. Pasang dependensi

```bash
npm install
```

### 3. Isi `.env`

Buat file `.env` di folder backend (file ini jangan di-commit):

```env
PORT=2112

DB_HOST=
DB_PORT=
DB_USER=
DB_PASSWORD=
DB_NAME=shoeclean_db

JWT_SECRET=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

MIDTRANS_SERVER_KEY=
MIDTRANS_CLIENT_KEY=
MIDTRANS_IS_PRODUCTION=false
```

Key Midtrans ada di dashboard Midtrans: Settings > Access Keys. Pakai key sandbox dan `MIDTRANS_IS_PRODUCTION=false` selama pengembangan.

### 4. Jalankan

```bash
npm run dev     # pengembangan, memuat ulang otomatis
npm start       # tanpa watch
```

Server berjalan di `http://localhost:2112`.

### 5. Webhook Midtrans

Di dashboard Midtrans, isi Settings > Configuration > Payment Notification URL dengan:

```
https://<alamat-publik-backend>/api/payments/midtrans/notification
```

## Struktur

```
src/
  app.ts              titik masuk, pendaftaran route, error handler
  seed.ts             data awal
  config/             konfigurasi Cloudinary dan multer
  controllers/        auth, order, payment, service, user
  db/                 koneksi MySQL
  middlewares/        auth JWT, admin, role
  routes/
  types/
  validations/        skema zod
sql/                  skema dan migrasi database
```
