# Shoeclean — Backend API

Backend REST API untuk aplikasi **Shoeclean** (Point of Sale & Tracking Laundry Sepatu) yang dibangun menggunakan **Express.js**, **TypeScript**, dan **MySQL**. Sistem ini mendukung manajemen transaksi laundry sepatu, pelacakan status pengerjaan secara bertahap, serta otorisasi berbasis peran (*Role-Based Access Control*).

---

## Tech Stack

* **Runtime & Framework**: Node.js, Express.js
* **Language**: TypeScript
* **Database**: MySQL
* **Authentication & Security**: JSON Web Token (JWT), bcrypt
* **Environment Management**: dotenv

---

## Peran Pengguna (RBAC)

Sistem mendukung 3 peran utama dengan hak akses berbeda:
1. **`admin`**: Mengelola akun pegawai (registrasi pengguna baru), mengelola daftar layanan cuci, memantau seluruh transaksi, serta dapat memperbarui status pengerjaan dan pembayaran.
2. **`kasir`**: Membuat pesanan baru, melihat daftar pesanan, menghasilkan nomor resi unik, serta memperbarui status pembayaran menjadi lunas (`paid`).
3. **`washer`**: Memantau antrean sepatu masuk dan memperbarui tahapan status pengerjaan (`diterima` $\rightarrow$ `dicuci` $\rightarrow$ `dikeringkan` $\rightarrow$ `dicek` $\rightarrow$ `selesai`).

---

## Struktur Database (`shoeclean_db`)

Database terdiri dari 5 tabel utama:
* **`users`**: Menyimpan data akun pegawai (`id_user`, `username`, `email`, `password`, `role`, `avatar`, `created_at`, `updated_at`).
* **`services`**: Menyimpan daftar paket layanan cuci sepatu (`id_service`, `service_name`, `description`, `price`, `estimated_days`, `created_at`).
* **`orders`**: Menyimpan data transaksi utama (`id_order`, `receipt_number`, `customer_name`, `customer_phone`, `id_user`, `total_amount`, `payment_status`, `order_status`, `created_at`, `updated_at`).
* **`order_details`**: Menyimpan rincian item sepatu pada tiap transaksi (`id_detail`, `id_order`, `id_service`, `shoe_brand`, `shoe_color`, `notes`).
* **`order_logs`**: Mencatat riwayat perubahan status pengerjaan beserta pengguna yang mengubahnya (`id_log`, `id_order`, `status`, `changed_by`, `created_at`).

---

## Instalasi & Menjalankan Proyek

### 1. Clone Repositori
```bash
git clone https://github.com/USERNAME/shoeclean-backend.git
cd shoeclean-backend
```

### 2. Instal Dependensi
```bash
npm install
```

### 3. Konfigurasi Environment Variable
Buat file `.env` di root direktori backend dan sesuaikan dengan konfigurasi MySQL lokal Anda:
```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=shoeclean_db
JWT_SECRET=rahasia_jwt_shoeclean
```

### 4. Setup Database & Seeding
1. Jalankan skrip SQL pembuatan database dan tabel `shoeclean_db` di MySQL.
2. Jalankan perintah *seeding* untuk membuat akun `admin` awal dan paket layanan standar:
```bash
npm run seed
```

### 5. Jalankan Server
* **Mode Development**:
```bash
npm run dev
```
* **Build & Mode Production**:
```bash
npm run build
npm start
```

---

## 📌 Ringkasan Endpoint Utama

| Method | Endpoint | Akses Role | Deskripsi |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Publik | Login pengguna dan mendapatkan token JWT |
| `POST` | `/api/auth/register` | `admin` | Mendaftarkan akun pegawai baru (`kasir` / `washer` / `admin`) |
| `GET` | `/api/auth/profile` | Semua Role | Mengambil informasi profil pengguna yang sedang login |
| `GET` | `/api/services` | Semua Role | Menampilkan daftar layanan cuci sepatu |
| `POST` | `/api/services` | `admin` | Menambahkan paket layanan baru |
| `GET` | `/api/orders` | Semua Role | Mengambil daftar pesanan beserta detailnya |
| `POST` | `/api/orders` | `admin`, `kasir` | Membuat transaksi pesanan baru dan nomor resi |
| `PATCH` | `/api/orders/:id/status` | `admin`, `washer` | Memperbarui tahapan status pengerjaan & mencatat ke log |
| `PATCH` | `/api/orders/:id/payment` | `admin`, `kasir` | Memperbarui status pembayaran (`unpaid` / `paid`) |
