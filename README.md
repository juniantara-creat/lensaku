# Lensaku Rental

Starter project full-stack untuk website rental alat fotografi.

## Teknologi
- Frontend: React + Vite
- Backend: Laravel 13 API
- Database: MySQL

## Persyaratan
PHP 8.3+, Composer, Node.js LTS, npm, MySQL.

## 1. Siapkan backend Laravel
Folder `backend` berisi file aplikasi Laravel yang perlu ditempelkan ke project Laravel 13 baru.

Dari PowerShell:
```powershell
cd C:\
composer create-project laravel/laravel:^13.0 lensaku-rental-backend
```
Salin isi folder `backend` pada paket ini ke `C:\lensaku-rental-backend` (gabungkan folder, izinkan replace).

Lalu:
```powershell
cd C:\lensaku-rental-backend
```
Buat database MySQL bernama `lensaku_rental`, lalu sesuaikan `.env`:
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=lensaku_rental
DB_USERNAME=root
DB_PASSWORD=
```
Jalankan:
```powershell
php artisan key:generate
php artisan migrate --seed
php artisan storage:link
php artisan serve --host=127.0.0.1 --port=8001
```

## 2. Jalankan frontend
Ekstrak folder `frontend` dari paket ini ke `C:\lensaku-rental\frontend` atau gunakan lokasi pilihan.
```powershell
cd C:\lensaku-rental\frontend
npm install
npm run dev
```
Buka alamat yang ditampilkan Vite.

## 3. Catatan
- Jangan tutup terminal backend maupun frontend selama digunakan.
- API base URL di `frontend/src/services/api.js` adalah `http://127.0.0.1:8001/api`.
- Admin dashboard demo dapat dibuka melalui `/admin`. Ini belum dilindungi login/otorisasi; tambahkan autentikasi sebelum dipakai secara publik.
- Bukti pembayaran disimpan di Laravel `storage/app/public/payment-proofs`.
