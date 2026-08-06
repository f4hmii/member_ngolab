# 📦 Panduan Deployment — Ngolab Member App

**Dokumen ini ditujukan khusus untuk tim DevOps / Hosting.**  
Baca seluruh panduan ini sebelum memulai proses deployment.

---

## 🗂 Struktur Proyek

```
member_ngolab/
├── src/                    → Source code frontend (React + Vite)
├── public/                 → Aset publik (logo, QRIS, dll)
├── dist/                   → Hasil build frontend (dibuat saat npm run build)
├── server/                 → Source code backend (Node.js + Express)
│   ├── server.js           → Entry point server
│   ├── uploads/            → Folder penyimpanan gambar yang diupload user
│   ├── .env                → Konfigurasi server (WAJIB dibuat)
│   └── .env.example        → Template konfigurasi server
├── .env                    → Konfigurasi frontend (WAJIB dibuat sebelum build)
└── .env.example            → Template konfigurasi frontend
```

---

## ⚙️ Spesifikasi Teknis

| Komponen | Teknologi | Versi Minimum |
|----------|-----------|---------------|
| Frontend | React + Vite | Node.js ≥ 18 |
| Backend | Node.js + Express | Node.js ≥ 18 |
| Database | MySQL | MySQL ≥ 8.0 |
| Package Manager | npm | npm ≥ 8 |

---

## 🚀 Langkah-Langkah Deployment

### TAHAP 1 — Siapkan Database MySQL

1. Buat user MySQL khusus untuk aplikasi ini (jangan pakai `root` di production):
   ```sql
   CREATE USER 'ngolab_user'@'localhost' IDENTIFIED BY 'PasswordAmanAnda';
   GRANT ALL PRIVILEGES ON ngolab_db.* TO 'ngolab_user'@'localhost';
   FLUSH PRIVILEGES;
   ```

2. **Tidak perlu membuat tabel secara manual.** Tabel akan otomatis dibuat saat server pertama kali dijalankan.

---

### TAHAP 2 — Konfigurasi Backend

1. Masuk ke folder server:
   ```bash
   cd server/
   ```

2. Salin file template konfigurasi:
   ```bash
   cp .env.example .env
   ```

3. Edit file `.env` dengan nilai yang sesuai:
   ```env
   PORT=3000

   DB_HOST=localhost
   DB_USER=ngolab_user
   DB_PASSWORD=PasswordAmanAnda
   DB_NAME=ngolab_db

   JWT_SECRET=IsiDenganStringAcakYangSangatPanjangDanRahasia
   
   ADMIN_WA=08xxxxxxxxxx
   ADMIN_NAME=Admin Ngolab
   ADMIN_PASSWORD=PasswordAdminYangKuat!
   ```

   > **PENTING:**
   > - `JWT_SECRET` → isi dengan string acak panjang (min. 32 karakter), contoh: `xK9$mP2#qLzR8@vN7jW5!hT3aY6cU1bE`
   > - `ADMIN_PASSWORD` → ini adalah password yang akan digunakan untuk login pertama ke panel admin. **Ganti segera setelah deployment.**
   > - Jangan pernah commit file `.env` ke Git.

4. Install dependensi:
   ```bash
   npm install
   ```

5. Jalankan server (untuk test):
   ```bash
   npm start
   ```
   
   Jika berhasil, output terminal akan menampilkan:
   ```
   ✅ Akun admin berhasil dibuat — WA: 08xxxxxxxxxx
   ⚠️  Segera ganti password admin setelah login pertama!
   ✅ Database siap digunakan.
   🚀 Server berjalan di http://localhost:3000
   ```
   Atau jika admin sudah pernah dibuat:
   ```
   ℹ️  Akun admin sudah ada, lewati seed.
   ✅ Database siap digunakan.
   🚀 Server berjalan di http://localhost:3000
   ```

---

### TAHAP 3 — Jalankan Backend dengan PM2 (Direkomendasikan)

Agar server tetap berjalan setelah terminal ditutup atau server reboot, gunakan **PM2**:

```bash
# Install PM2 secara global (jika belum ada)
npm install -g pm2

# Jalankan server dengan PM2
pm2 start server.js --name ngolab-api

# Agar otomatis restart saat server reboot
pm2 startup
pm2 save
```

Perintah PM2 yang berguna:
```bash
pm2 status            # Cek status semua proses
pm2 logs ngolab-api   # Lihat log server
pm2 restart ngolab-api # Restart server
pm2 stop ngolab-api   # Stop server
```

---

### TAHAP 4 — Konfigurasi Frontend

1. Kembali ke folder root proyek:
   ```bash
   cd ../
   ```

2. Salin file template konfigurasi frontend:
   ```bash
   cp .env.example .env
   ```

3. Edit file `.env`, isi dengan URL backend yang sudah di-deploy:
   ```env
   VITE_API_URL=https://api.domain-anda.com
   ```
   
   > Contoh: `VITE_API_URL=https://api.ngolab.id`  
   > Sesuaikan dengan domain/subdomain yang digunakan untuk backend.

4. Install dependensi frontend:
   ```bash
   npm install
   ```

5. Build frontend untuk production:
   ```bash
   npm run build
   ```
   
   Hasil build akan ada di folder `dist/`.

---

### TAHAP 5 — Deploy Frontend

Upload isi folder `dist/` ke layanan static hosting pilihan Anda:

#### Opsi A — Nginx (VPS)
```nginx
server {
    listen 80;
    server_name app.domain-anda.com;
    root /var/www/ngolab/dist;
    index index.html;

    # Penting untuk React Router (SPA)
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

#### Opsi B — Vercel / Netlify
- Upload folder `dist/` atau hubungkan repository Git
- Set environment variable `VITE_API_URL` di dashboard Vercel/Netlify
- Pastikan ada konfigurasi redirect SPA:
  - **Netlify:** Buat file `public/_redirects` berisi `/* /index.html 200`
  - **Vercel:** Sudah otomatis

---

### TAHAP 6 — Konfigurasi CORS Backend (Wajib di Production)

Edit file `server/server.js`, ubah baris CORS dari:
```js
app.use(cors());
```
Menjadi:
```js
app.use(cors({
  origin: 'https://app.domain-anda.com'
}));
```

Restart server setelah perubahan ini:
```bash
pm2 restart ngolab-api
```

---

### TAHAP 7 — Konfigurasi Reverse Proxy Backend (Nginx)

Jika backend berjalan di port 3000 dan ingin diakses via domain:

```nginx
server {
    listen 80;
    server_name api.domain-anda.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;

        # Untuk upload gambar besar (max 10MB)
        client_max_body_size 10M;
    }
}
```

---

## 🔐 Akun Admin Default

Akun admin **otomatis dibuat** saat server pertama kali dijalankan berdasarkan nilai di `server/.env`:

| Field | Nilai (dari .env) |
|-------|-------------------|
| No. WA / Login | Sesuai `ADMIN_WA` di `.env` |
| Password | Sesuai `ADMIN_PASSWORD` di `.env` |
| URL Login Admin | `https://app.domain-anda.com/admin/login` |

> [!CAUTION]
> **WAJIB:** Ganti password admin segera setelah login pertama melalui panel admin → menu **Pengaturan Akun**.

---

## 🗂 Manajemen Folder `uploads/`

Folder `server/uploads/` digunakan untuk menyimpan:
- Gambar menu yang diupload admin
- Bukti transfer pembayaran dari member

**Pastikan folder ini:**
- Memiliki izin write: `chmod 755 server/uploads/`
- Di-backup secara berkala
- Tidak ikut ter-push ke Git (sudah ada di `.gitignore`)

---

## 🔄 Proses Update Aplikasi

Jika ada update kode dari developer:

```bash
# 1. Pull perubahan terbaru
git pull origin main

# 2. Jika ada perubahan di backend
cd server/
npm install
pm2 restart ngolab-api

# 3. Jika ada perubahan di frontend
cd ../
npm install
npm run build
# Kemudian upload ulang isi folder dist/ ke hosting
```

---

## 🛑 Troubleshooting

### Server tidak mau start
- Cek apakah MySQL berjalan: `systemctl status mysql`
- Cek apakah port 3000 sudah dipakai: `lsof -i :3000`
- Cek log error: `pm2 logs ngolab-api`

### Error koneksi database
- Pastikan nilai `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` di `server/.env` sudah benar
- Pastikan user MySQL memiliki akses ke database: `SHOW GRANTS FOR 'ngolab_user'@'localhost';`

### Gambar tidak muncul di aplikasi
- Pastikan `client_max_body_size 10M;` sudah ada di konfigurasi Nginx
- Pastikan folder `server/uploads/` bisa ditulis (`chmod 755`)
- Cek apakah `VITE_API_URL` sudah mengarah ke URL backend yang benar

### Halaman refresh menampilkan 404 (React Router)
- Pastikan konfigurasi Nginx atau hosting memiliki redirect SPA (`try_files $uri /index.html`)

### Tidak bisa login sebagai admin
- Pastikan server sudah dijalankan minimal sekali agar akun admin ter-seed
- Cek log server saat startup untuk memastikan seed berhasil
- Admin login melalui URL khusus: `/admin/login`

---

## 📞 Kontak Developer

Jika ada pertanyaan teknis terkait kode aplikasi, hubungi developer proyek Ngolab.

---

*Dokumen ini dibuat otomatis. Terakhir diperbarui: 6 Agustus 2026*
