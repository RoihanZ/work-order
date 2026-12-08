# Work Order Management

Aplikasi manajemen **Work Order** berbasis **Next.js (App Router)** dan **SQLite (`better-sqlite3`)** yang berfokus pada pemisahan logika domain dari lapisan HTTP/UI, aturan hak akses berbasis peran (**RBAC**), validasi transisi status tiket, serta _integration testing_ menggunakan `node:test`.

## Fitur Utama

- **Simulasi Autentikasi & Peran (`Bearer Token`)**: Mendukung pengujian peran `requester`, `technician`, dan `admin` beserta skenario token tidak valid (`401`).
- **Pembuatan & Daftar Work Order**: Membuat tiket baru dengan status awal `open` dan menampilkan daftar tiket sesuai aturan akses.
- **Penugasan Teknisi & Transisi Status**: Mengatur alur status `open` → `in_progress` → `resolved` → `closed` dengan validasi kebijakan di lapisan layanan (_service/policy layer_).
- **Integration Test Terisolasi**: Menguji alur autentikasi, kebijakan akses (`403`), dan perpindahan status menggunakan database SQLite `:memory:` serta _dependency injection_.

## Arsitektur Proyek

- `src/modules/work-orders/`: Definisi entitas/domain, aturan kebijakan (_policy_), _service layer_, dan _factory_ konteks.
- `src/modules/auth/`: Autentikasi _bearer token_ dan pemetaan pengguna aktif.
- `src/db/`: Koneksi SQLite (`better-sqlite3`), definisi skema, _seed_ data awal, dan _repository_.
- `app/api/work-orders/`: Route handler Next.js (`GET`, `POST`, `PATCH`) dan pemetaan error HTTP (`400`, `401`, `403`, `404`, `500`), dipisahkan dari handler internal agar mudah diuji.
- `app/work-orders/page.tsx`: Antarmuka web untuk simulasi peran, pembuatan tiket, penugasan teknisi, dan perubahan status.
- `test/`: _Unit & integration test suite_ berbasis `node:test`.

## Aturan Peran & Status

- **Alur Status**: `open` → `in_progress` → `resolved` → `closed`.
- **Requester**: Dapat membuat work order dan hanya dapat mengakses work order miliknya sendiri (akses ke tiket _requester_ lain ditolak dengan `403`).
- **Technician**: Dapat memindahkan status tiket yang ditangani (`in_progress`, `resolved`), namun tidak diizinkan melakukan transisi ke `closed` (`403`).
- **Admin**: Dapat menugaskan teknisi (_assign_) dan menutup tiket (`closed`) setelah status mencapai `resolved`.

## Menjalankan Proyek

1. **Install dependensi**:

   ```bash
   npm install
   ```
