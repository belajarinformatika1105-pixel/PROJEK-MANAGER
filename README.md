# Product Manager - SPA dengan DummyJSON API

## Cara Menjalankan Aplikasi

1. Pastikan Anda memiliki **Laragon** atau web server lain (Apache/Nginx) yang sudah berjalan.
2. Letakkan folder project ini di dalam `C:\laragon\www\` (bawaan Laragon).
3. Akses melalui browser: `http://localhost/nama_folder/`
4. **Tidak perlu MongoDB** karena aplikasi menggunakan mock API DummyJSON.
5. Semua fitur (Tambah, Edit, Hapus) berjalan dengan metode HTTP POST, PUT, DELETE.

## Catatan
- Data tidak permanen, refresh akan mengembalikan ke data awal dari API.
- Fokus tugas: Manipulasi DOM + HTTP Request menggunakan Vanilla JS & Fetch API.