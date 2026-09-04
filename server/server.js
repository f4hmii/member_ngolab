require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET_KEY = process.env.JWT_SECRET || 'ngolab_secret_key_123';

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Koneksi ke MySQL
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'ngolab_db'
};

// =============================================
// AUTO-SEED: Buat tabel & akun admin otomatis
// =============================================
const initializeDatabase = async () => {
  try {
    // Koneksi tanpa nama database dulu untuk CREATE DATABASE
    const initConn = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    });

    const dbName = process.env.DB_NAME || 'ngolab_db';
    await initConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\`;`);
    await initConn.query(`USE \`${dbName}\`;`);

    // Buat tabel users
    await initConn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        wa_number VARCHAR(20) UNIQUE NOT NULL,
        name VARCHAR(100) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(20) DEFAULT 'member',
        points INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Buat tabel menus
    await initConn.query(`
      CREATE TABLE IF NOT EXISTS menus (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        category VARCHAR(50) NOT NULL,
        price INT NOT NULL,
        date VARCHAR(20) NULL,
        is_everyday BOOLEAN DEFAULT FALSE,
        image_url VARCHAR(255),
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Buat tabel promos
    await initConn.query(`
      CREATE TABLE IF NOT EXISTS promos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        points_required INT NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        monthly_limit_per_user INT DEFAULT 0,
        discount INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Buat tabel user_vouchers
    await initConn.query(`
      CREATE TABLE IF NOT EXISTS user_vouchers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        promo_id INT NOT NULL,
        status VARCHAR(20) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id),
        FOREIGN KEY (promo_id) REFERENCES promos (id)
      )
    `);

    // Buat tabel orders
    await initConn.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        menu_id INT NOT NULL,
        order_date VARCHAR(20) NOT NULL,
        payment_proof_url VARCHAR(255),
        status VARCHAR(50) DEFAULT 'pending',
        discount_applied INT DEFAULT 0,
        voucher_id INT DEFAULT NULL,
        quantity INT DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id),
        FOREIGN KEY (menu_id) REFERENCES menus (id)
      )
    `);

    // Migrasi: Tambah kolom quantity jika belum ada di database lama
    try {
      await initConn.query(`ALTER TABLE orders ADD COLUMN quantity INT DEFAULT 1`);
      console.log('✅ Kolom quantity berhasil ditambahkan ke tabel orders.');
    } catch (err) {
      // Abaikan jika kolom sudah ada (ER_DUP_FIELDNAME / errno 1060)
      if (err.errno !== 1060 && err.code !== 'ER_DUP_FIELDNAME') {
        console.error('⚠️  Gagal migrasi kolom quantity:', err.message);
      }
    }

    // Migrasi: Tambah kolom notes jika belum ada
    try {
      await initConn.query(`ALTER TABLE orders ADD COLUMN notes TEXT NULL`);
      console.log('✅ Kolom notes berhasil ditambahkan ke tabel orders.');
    } catch (err) {
      if (err.errno !== 1060 && err.code !== 'ER_DUP_FIELDNAME') {
        console.error('⚠️  Gagal migrasi kolom notes:', err.message);
      }
    }
    
    // Migrasi: Tambah kolom is_everyday jika belum ada di database lama
    try {
      await initConn.query(`ALTER TABLE menus ADD COLUMN is_everyday BOOLEAN DEFAULT FALSE`);
      console.log('✅ Kolom is_everyday berhasil ditambahkan ke tabel menus.');
    } catch (err) {
      if (err.errno !== 1060 && err.code !== 'ER_DUP_FIELDNAME') {
        console.error('⚠️  Gagal migrasi kolom is_everyday:', err.message);
      }
    }

    // Migrasi: Ubah kolom date di tabel menus agar boleh NULL
    try {
      await initConn.query(`ALTER TABLE menus MODIFY date VARCHAR(20) NULL`);
      console.log('✅ Kolom date di tabel menus berhasil diubah menjadi NULL.');
    } catch (err) {
      console.error('⚠️  Gagal mengubah kolom date menjadi NULL:', err.message);
    }

    // Pastikan folder uploads ada
    const uploadsPath = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadsPath)) {
      fs.mkdirSync(uploadsPath, { recursive: true });
    }

    // Seed akun admin (hanya jika belum ada)
    const [adminRows] = await initConn.query("SELECT id FROM users WHERE role = 'admin'");
    if (adminRows.length === 0) {
      const adminWa = process.env.ADMIN_WA || '081234567890';
      const adminName = process.env.ADMIN_NAME || 'Admin Ngolab';
      const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(adminPassword, salt);
      await initConn.query(
        "INSERT INTO users (wa_number, name, password_hash, role) VALUES (?, ?, ?, ?)",
        [adminWa, adminName, hashedPassword, 'admin']
      );
      console.log(`✅ Akun admin berhasil dibuat — WA: ${adminWa}`);
      console.log('⚠️  Segera ganti password admin setelah login pertama!');
    } else {
      console.log('ℹ️  Akun admin sudah ada, lewati seed.');
    }

    await initConn.end();
    console.log('✅ Database siap digunakan.');
  } catch (error) {
    console.error('❌ Gagal inisialisasi database:', error.message);
    // Jangan hentikan server, mungkin DB sudah ada
  }
};

// Konfigurasi Multer menggunakan memori buffer agar bisa diproses oleh sharp
const storage = multer.memoryStorage();
const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // Batasan file maksimal 10MB
});

// Middleware untuk kompresi gambar otomatis
const compressImage = async (req, res, next) => {
  if (!req.file) return next();
  
  try {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const filename = uniqueSuffix + '.jpg';
    const outputPath = path.join(__dirname, 'uploads', filename);
    
    // Pastikan folder uploads ada
    if (!fs.existsSync(path.join(__dirname, 'uploads'))) {
      fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive: true });
    }
    
    // Kompresi gambar: resolusi maks 1080px (sisi terpanjang), ubah ke JPEG dengan kualitas 80%
    await sharp(req.file.buffer)
      .resize({ width: 1080, height: 1080, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 80, progressive: true })
      .toFile(outputPath);
      
    // Perbarui properti file agar kompatibel dengan handler express berikutnya
    req.file.filename = filename;
    req.file.path = outputPath;
    
    next();
  } catch (err) {
    console.error('Image compression error:', err);
    return res.status(500).json({ error: 'Gagal memproses dan mengompres gambar.' });
  }
};

const authenticateToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Akses ditolak.' });
  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) return res.status(403).json({ error: 'Token tidak valid.' });
    req.user = user;
    next();
  });
};

const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Akses khusus admin.' });
  next();
};

app.post('/api/auth/register', async (req, res) => {
  const { wa_number, name, password } = req.body;
  if (!wa_number || !name || !password) return res.status(400).json({ error: 'Data tidak lengkap' });
  try {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const connection = await mysql.createConnection(dbConfig);
    const [result] = await connection.execute(
      `INSERT INTO users (wa_number, name, password_hash) VALUES (?, ?, ?)`,
      [wa_number, name, hashedPassword]
    );
    await connection.end();
    res.status(201).json({ message: 'Registrasi berhasil', userId: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Nomor WA sudah terdaftar.' });
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { wa_number, password } = req.body;
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute(`SELECT * FROM users WHERE wa_number = ?`, [wa_number]);
    await connection.end();
    if (rows.length === 0) return res.status(401).json({ error: 'Nomor WA tidak ditemukan.' });
    const user = rows[0];
    
    // Cegah admin login lewat form biasa
    if (user.role === 'admin') {
      return res.status(403).json({ error: 'Admin harus login lewat jalur khusus.' });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) return res.status(401).json({ error: 'Password salah.' });
    const token = jwt.sign({ id: user.id, wa_number: user.wa_number, name: user.name, role: user.role }, SECRET_KEY, { expiresIn: '30d' });
    res.json({ message: 'Login berhasil', token, user: { id: user.id, name: user.name, wa_number: user.wa_number, role: user.role, points: user.points } });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.post('/api/auth/admin-login', async (req, res) => {
  const { password } = req.body;
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute(`SELECT * FROM users WHERE role = 'admin' LIMIT 1`);
    await connection.end();
    if (rows.length === 0) return res.status(404).json({ error: 'Admin belum disetup.' });
    const user = rows[0];
    
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) return res.status(401).json({ error: 'Password salah.' });
    
    const token = jwt.sign({ id: user.id, wa_number: user.wa_number, name: user.name, role: user.role }, SECRET_KEY, { expiresIn: '30d' });
    res.json({ message: 'Login Admin berhasil', token, user: { id: user.id, name: user.name, wa_number: user.wa_number, role: user.role, points: user.points } });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.post('/api/auth/reset-password', async (req, res) => {
  const { wa_number, new_password } = req.body;
  if (!wa_number || !new_password) {
    return res.status(400).json({ error: 'Data tidak lengkap. Harap isi nomor WhatsApp dan kata sandi baru.' });
  }
  if (new_password.length < 6) {
    return res.status(400).json({ error: 'Kata sandi baru minimal harus 6 karakter.' });
  }

  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute(`SELECT * FROM users WHERE wa_number = ?`, [wa_number]);
    
    if (rows.length === 0) {
      await connection.end();
      return res.status(404).json({ error: 'Nomor WhatsApp tidak terdaftar.' });
    }

    const user = rows[0];

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(new_password, salt);
    
    await connection.execute(`UPDATE users SET password_hash = ? WHERE id = ?`, [hashedPassword, user.id]);
    await connection.end();
    
    res.json({ message: 'Kata sandi berhasil diatur ulang. Silakan masuk menggunakan sandi baru Anda.' });
  } catch (err) {
    console.error('Reset Password Error:', err);
    res.status(500).json({ error: 'Terjadi kesalahan pada database server.' });
  }
});

app.get('/api/users/me', authenticateToken, async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute(`SELECT id, wa_number, name, role, points, created_at FROM users WHERE id = ?`, [req.user.id]);
    await connection.end();
    if (rows.length === 0) return res.status(404).json({ error: 'User tidak ditemukan' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.put('/api/users/me/profile', authenticateToken, async (req, res) => {
  const { wa_number } = req.body;
  if (!wa_number) {
    return res.status(400).json({ error: 'Nomor WA harus diisi.' });
  }

  try {
    const connection = await mysql.createConnection(dbConfig);
    const [existing] = await connection.execute(`SELECT id FROM users WHERE wa_number = ? AND id != ?`, [wa_number, req.user.id]);
    if (existing.length > 0) {
      await connection.end();
      return res.status(400).json({ error: 'Nomor WA sudah terdaftar.' });
    }

    await connection.execute(`UPDATE users SET wa_number = ? WHERE id = ?`, [wa_number, req.user.id]);
    await connection.end();
    
    res.json({ message: 'Profil berhasil diperbarui.' });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.post('/api/users/me/password', authenticateToken, async (req, res) => {
  const { newPassword } = req.body;
  if (!newPassword) {
    return res.status(400).json({ error: 'Data tidak lengkap.' });
  }

  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute(`SELECT id FROM users WHERE id = ?`, [req.user.id]);
    
    if (rows.length === 0) {
      await connection.end();
      return res.status(404).json({ error: 'User tidak ditemukan.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    
    await connection.execute(`UPDATE users SET password_hash = ? WHERE id = ?`, [hashedPassword, req.user.id]);
    await connection.end();
    
    res.json({ message: 'Kata sandi berhasil diubah.' });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.get('/api/admin/dashboard', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    
    // 1. Total Member
    const [memberRows] = await connection.execute(`SELECT COUNT(*) as count FROM users WHERE role = 'member'`);
    const totalMember = memberRows[0].count;

    // 2. Orders Breakfast (Tidak menghitung yang dibatalkan)
    const [bfRows] = await connection.execute(`
      SELECT COALESCE(SUM(quantity), 0) as count FROM orders o 
      JOIN menus m ON o.menu_id = m.id 
      WHERE m.category IN ('breakfast', 'sarapan') AND o.status != 'cancelled'
    `);
    const ordersBreakfast = bfRows[0].count;

    // 3. Orders Lunch (Tidak menghitung yang dibatalkan)
    const [lunchRows] = await connection.execute(`
      SELECT COALESCE(SUM(quantity), 0) as count FROM orders o 
      JOIN menus m ON o.menu_id = m.id 
      WHERE m.category IN ('lunch', 'makan_siang') AND o.status != 'cancelled'
    `);
    const ordersLunch = lunchRows[0].count;

    // 4. Promos
    const [promoRows] = await connection.execute(`SELECT COUNT(*) as count FROM promos`);
    const activePromos = promoRows[0].count;

    // 5. Active Menus
    await connection.execute(`UPDATE menus SET is_active = 0 WHERE is_everyday = 0 AND date < CURDATE() AND is_active = 1`);
    const [menuRows] = await connection.execute(`SELECT * FROM menus WHERE is_active = 1 ORDER BY created_at DESC`);
    
    await connection.end();

    const menusBreakfast = menuRows.filter(m => m.category === 'breakfast' || m.category === 'sarapan');
    const menusLunch = menuRows.filter(m => m.category === 'lunch' || m.category === 'makan_siang');

    res.json({
      totalMember,
      ordersBreakfast,
      ordersLunch,
      activePromos,
      menus: {
        breakfast: menusBreakfast,
        lunch: menusLunch
      }
    });
  } catch (err) {
    console.error('Dashboard Error:', err);
    res.status(500).json({ error: 'Gagal memuat data dashboard' });
  }
});

app.get('/api/admin/menus', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    // Otomatis disable menu yang tanggalnya sudah lewat
    await connection.execute(`UPDATE menus SET is_active = 0 WHERE is_everyday = 0 AND date < CURDATE() AND is_active = 1`);
    
    const [rows] = await connection.execute(`SELECT * FROM menus ORDER BY created_at DESC`);
    await connection.end();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.get('/api/admin/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute(`SELECT id, name, wa_number, points, created_at FROM users WHERE role = 'member' ORDER BY created_at DESC`);
    await connection.end();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.put('/api/admin/users/:id/points', authenticateToken, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { points } = req.body;
  if (points === undefined) return res.status(400).json({ error: 'Poin harus diisi' });
  try {
    const connection = await mysql.createConnection(dbConfig);
    await connection.execute(`UPDATE users SET points = GREATEST(0, points + ?) WHERE id = ?`, [parseInt(points), id]);
    await connection.end();
    res.json({ message: 'Poin berhasil diperbarui' });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Ganti sandi member oleh admin (dengan verifikasi sandi admin)
app.put('/api/admin/users/:id/password', authenticateToken, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { adminPassword, newPassword } = req.body;

  if (!adminPassword || !newPassword) {
    return res.status(400).json({ error: 'Data tidak lengkap.' });
  }

  try {
    const connection = await mysql.createConnection(dbConfig);

    // Verifikasi sandi admin
    const [adminRows] = await connection.execute(`SELECT password_hash FROM users WHERE id = ? AND role = 'admin'`, [req.user.id]);
    if (adminRows.length === 0) {
      await connection.end();
      return res.status(404).json({ error: 'Data admin tidak ditemukan.' });
    }

    const validPassword = await bcrypt.compare(adminPassword, adminRows[0].password_hash);
    if (!validPassword) {
      await connection.end();
      return res.status(401).json({ error: 'Sandi admin salah. Aksi dibatalkan.' });
    }

    // Pastikan target adalah member (bukan admin)
    const [memberRows] = await connection.execute(`SELECT id FROM users WHERE id = ? AND role = 'member'`, [id]);
    if (memberRows.length === 0) {
      await connection.end();
      return res.status(404).json({ error: 'Member tidak ditemukan.' });
    }

    // Hash dan update sandi baru
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    await connection.execute(`UPDATE users SET password_hash = ? WHERE id = ?`, [hashedPassword, id]);
    await connection.end();

    res.json({ message: 'Sandi member berhasil diubah.' });
  } catch (err) {
    console.error('Change Member Password Error:', err);
    res.status(500).json({ error: 'Database error.' });
  }
});

// Hapus akun member oleh admin (dengan verifikasi sandi admin)
app.delete('/api/admin/users/:id', authenticateToken, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { adminPassword } = req.body;

  if (!adminPassword) {
    return res.status(400).json({ error: 'Sandi admin diperlukan untuk konfirmasi.' });
  }

  try {
    const connection = await mysql.createConnection(dbConfig);

    // Verifikasi sandi admin
    const [adminRows] = await connection.execute(`SELECT password_hash FROM users WHERE id = ? AND role = 'admin'`, [req.user.id]);
    if (adminRows.length === 0) {
      await connection.end();
      return res.status(404).json({ error: 'Data admin tidak ditemukan.' });
    }

    const validPassword = await bcrypt.compare(adminPassword, adminRows[0].password_hash);
    if (!validPassword) {
      await connection.end();
      return res.status(401).json({ error: 'Sandi admin salah. Aksi dibatalkan.' });
    }

    // Pastikan target adalah member (bukan admin)
    const [memberRows] = await connection.execute(`SELECT id, name FROM users WHERE id = ? AND role = 'member'`, [id]);
    if (memberRows.length === 0) {
      await connection.end();
      return res.status(404).json({ error: 'Member tidak ditemukan.' });
    }

    // Hapus data terkait terlebih dahulu (foreign key)
    await connection.execute(`DELETE FROM user_vouchers WHERE user_id = ?`, [id]);
    await connection.execute(`UPDATE orders SET user_id = NULL WHERE user_id = ?`, [id]).catch(() => {
      // Jika kolom tidak nullable, hapus saja orders-nya
      return connection.execute(`DELETE FROM orders WHERE user_id = ?`, [id]);
    });
    await connection.execute(`DELETE FROM users WHERE id = ?`, [id]);

    await connection.end();
    res.json({ message: `Akun member berhasil dihapus.` });
  } catch (err) {
    console.error('Delete Member Error:', err);
    res.status(500).json({ error: 'Gagal menghapus akun member.' });
  }
});

// --- PROMO ENDPOINTS ---

app.get('/api/admin/promos', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute(`SELECT * FROM promos ORDER BY created_at DESC`);
    await connection.end();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.post('/api/admin/promos', authenticateToken, requireAdmin, async (req, res) => {
  const { title, description, points_required, monthly_limit_per_user, discount } = req.body;
  if (!title || points_required === undefined) return res.status(400).json({ error: 'Data tidak lengkap' });

  try {
    const connection = await mysql.createConnection(dbConfig);
    const [result] = await connection.execute(
      `INSERT INTO promos (title, description, points_required, monthly_limit_per_user, discount) VALUES (?, ?, ?, ?, ?)`,
      [title, description || '', parseInt(points_required), parseInt(monthly_limit_per_user) || 0, parseInt(discount) || 0]
    );
    await connection.end();
    res.status(201).json({ id: result.insertId, message: 'Promo berhasil ditambahkan' });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.delete('/api/admin/promos/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    await connection.execute(`DELETE FROM promos WHERE id = ?`, [req.params.id]);
    await connection.end();
    res.json({ message: 'Promo berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.get('/api/promos', authenticateToken, async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute(`
      SELECT p.*, 
        (SELECT COUNT(*) FROM user_vouchers uv 
         WHERE uv.promo_id = p.id 
         AND uv.user_id = ? 
         AND MONTH(uv.created_at) = MONTH(CURRENT_DATE()) 
         AND YEAR(uv.created_at) = YEAR(CURRENT_DATE())
        ) as user_redeem_count
      FROM promos p WHERE p.is_active = 1 ORDER BY p.created_at DESC
    `, [req.user.id]);
    await connection.end();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.put('/api/admin/promos/:id/status', authenticateToken, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { is_active } = req.body;
  const isActiveBool = (is_active === 'true' || is_active === true || is_active === 1 || is_active === '1') ? 1 : 0;
  try {
    const connection = await mysql.createConnection(dbConfig);
    await connection.execute(`UPDATE promos SET is_active = ? WHERE id = ?`, [isActiveBool, id]);
    await connection.end();
    res.json({ message: 'Status promo berhasil diperbarui' });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// --- VOUCHER ENDPOINTS ---

app.post('/api/promos/:id/redeem', authenticateToken, async (req, res) => {
  const promoId = req.params.id;
  const userId = req.user.id;

  try {
    const connection = await mysql.createConnection(dbConfig);
    await connection.beginTransaction();

    // Cek apakah promo ada dan aktif
    const [promos] = await connection.execute('SELECT * FROM promos WHERE id = ? AND is_active = 1', [promoId]);
    if (promos.length === 0) {
      await connection.rollback();
      await connection.end();
      return res.status(404).json({ error: 'Promo tidak ditemukan atau tidak aktif' });
    }
    const promo = promos[0];

    // Cek poin user
    const [users] = await connection.execute('SELECT points FROM users WHERE id = ?', [userId]);
    const user = users[0];

    if (user.points < promo.points_required) {
      await connection.rollback();
      await connection.end();
      return res.status(400).json({ error: 'Poin tidak cukup' });
    }

    // Cek batas penukaran per bulan
    if (promo.monthly_limit_per_user > 0) {
      const [vouchersCount] = await connection.execute(
        `SELECT COUNT(*) as count FROM user_vouchers 
         WHERE user_id = ? AND promo_id = ? AND MONTH(created_at) = MONTH(CURRENT_DATE()) AND YEAR(created_at) = YEAR(CURRENT_DATE())`,
        [userId, promoId]
      );
      if (vouchersCount[0].count >= promo.monthly_limit_per_user) {
        await connection.rollback();
        await connection.end();
        return res.status(400).json({ error: `Batas maksimal penukaran promo ini (${promo.monthly_limit_per_user} kali/bulan) telah tercapai.` });
      }
    }

    // Kurangi poin
    await connection.execute('UPDATE users SET points = points - ? WHERE id = ?', [promo.points_required, userId]);

    // Buat voucher
    await connection.execute('INSERT INTO user_vouchers (user_id, promo_id, status) VALUES (?, ?, "active")', [userId, promoId]);

    // Ambil poin terbaru
    const [updatedUsers] = await connection.execute('SELECT points FROM users WHERE id = ?', [userId]);

    await connection.commit();
    await connection.end();

    res.json({ message: 'Promo berhasil ditukar!', newPoints: updatedUsers[0].points });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Terjadi kesalahan server' });
  }
});

app.get('/api/user/vouchers', authenticateToken, async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute(`
      SELECT uv.id, uv.status, uv.created_at, p.title, p.description, p.discount 
      FROM user_vouchers uv
      JOIN promos p ON uv.promo_id = p.id
      WHERE uv.user_id = ?
      ORDER BY uv.created_at DESC
    `, [req.user.id]);
    await connection.end();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.get('/api/admin/vouchers', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute(`
      SELECT uv.id, uv.status, uv.created_at, u.name as user_name, u.wa_number, p.title as promo_title
      FROM user_vouchers uv
      JOIN users u ON uv.user_id = u.id
      JOIN promos p ON uv.promo_id = p.id
      ORDER BY uv.created_at DESC
    `);
    await connection.end();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.put('/api/admin/vouchers/:id/use', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    await connection.execute('UPDATE user_vouchers SET status = "used" WHERE id = ?', [req.params.id]);
    await connection.end();
    res.json({ message: 'Voucher berhasil ditandai sebagai terpakai' });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// --- END PROMO ENDPOINTS ---

app.get('/api/menus', async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    // Otomatis disable menu yang tanggalnya sudah lewat
    await connection.execute(`UPDATE menus SET is_active = 0 WHERE is_everyday = 0 AND date < CURDATE() AND is_active = 1`);
    
    const [rows] = await connection.execute(`SELECT * FROM menus WHERE is_active=1 ORDER BY created_at DESC`);
    await connection.end();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.post('/api/admin/menus', authenticateToken, requireAdmin, upload.single('image'), compressImage, async (req, res) => {
  const { name, category, price, date, is_everyday } = req.body;
  const isEverydayBool = (is_everyday === 'true' || is_everyday === true || is_everyday === 1 || is_everyday === '1') ? 1 : 0;
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
  if (!name || !category || !price || (!isEverydayBool && !date)) return res.status(400).json({ error: 'Data tidak lengkap' });
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [result] = await connection.execute(
      `INSERT INTO menus (name, category, price, date, is_everyday, image_url) VALUES (?, ?, ?, ?, ?, ?)`,
      [name, category, price, isEverydayBool ? null : date, isEverydayBool, imageUrl]
    );
    await connection.end();
    res.status(201).json({ message: 'Menu berhasil ditambahkan', menuId: result.insertId });
  } catch (err) {
    console.error('Add Menu Error:', err);
    res.status(500).json({ error: 'Gagal menambahkan menu' });
  }
});

app.put('/api/admin/menus/:id', authenticateToken, requireAdmin, upload.single('image'), compressImage, async (req, res) => {
  const { id } = req.params;
  const { name, category, price, date, is_active, is_everyday } = req.body;
  const isEverydayBool = (is_everyday === 'true' || is_everyday === true || is_everyday === 1 || is_everyday === '1') ? 1 : 0;
  const isActiveBool = (is_active === 'true' || is_active === true || is_active === 1 || is_active === '1') ? 1 : 0;
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
  if (!name || !category || !price || (!isEverydayBool && !date)) return res.status(400).json({ error: 'Data tidak lengkap' });
  try {
    const connection = await mysql.createConnection(dbConfig);
    if (imageUrl) {
      await connection.execute(
        `UPDATE menus SET name=?, category=?, price=?, date=?, is_everyday=?, is_active=?, image_url=? WHERE id=?`,
        [name, category, price, isEverydayBool ? null : date, isEverydayBool, isActiveBool, imageUrl, id]
      );
    } else {
      await connection.execute(
        `UPDATE menus SET name=?, category=?, price=?, date=?, is_everyday=?, is_active=? WHERE id=?`,
        [name, category, price, isEverydayBool ? null : date, isEverydayBool, isActiveBool, id]
      );
    }
    await connection.end();
    res.json({ message: 'Menu berhasil diperbarui' });
  } catch (err) {
    console.error('Update Menu Error:', err);
    res.status(500).json({ error: 'Gagal mengupdate menu' });
  }
});

app.delete('/api/admin/menus/:id', authenticateToken, requireAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const connection = await mysql.createConnection(dbConfig);
    await connection.execute(`DELETE FROM menus WHERE id=?`, [id]);
    await connection.end();
    res.json({ message: 'Menu berhasil dihapus' });
  } catch (err) {
    console.error('Delete Menu Error:', err);
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({ error: 'Menu ini sudah pernah dipesan sehingga tidak bisa dihapus permanen untuk menjaga riwayat. Silakan gunakan fitur Nonaktifkan menu.' });
    }
    res.status(500).json({ error: 'Gagal menghapus menu' });
  }
});

app.post('/api/orders', authenticateToken, upload.single('paymentProof'), compressImage, async (req, res) => {
  const { menu_id, order_date } = req.body;
  const paymentProofUrl = req.file ? `/uploads/${req.file.filename}` : null;
  const status = paymentProofUrl ? 'pending' : 'pending_payment';
  if (!menu_id || !order_date) return res.status(400).json({ error: 'Data pesanan tidak lengkap' });
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [result] = await connection.execute(
      `INSERT INTO orders (user_id, menu_id, order_date, payment_proof_url, status) VALUES (?, ?, ?, ?, ?)`,
      [req.user.id, menu_id, order_date, paymentProofUrl, status]
    );
    await connection.end();
    res.status(201).json({ message: 'Pesanan berhasil dibuat', orderId: result.insertId });
  } catch (err) {
    res.status(500).json({ error: 'Gagal membuat pesanan' });
  }
});

app.put('/api/orders/:id/payment', authenticateToken, upload.single('paymentProof'), compressImage, async (req, res) => {
  const { id } = req.params;
  const paymentProofUrl = req.file ? `/uploads/${req.file.filename}` : null;
  
  if (!paymentProofUrl) {
    return res.status(400).json({ error: 'File bukti bayar harus diunggah' });
  }

  try {
    const connection = await mysql.createConnection(dbConfig);
    // Verifikasi apakah pesanan ini milik user yang sedang login
    const [orders] = await connection.execute(`SELECT * FROM orders WHERE id=? AND user_id=?`, [id, req.user.id]);
    
    if (orders.length === 0) {
      await connection.end();
      return res.status(404).json({ error: 'Pesanan tidak ditemukan' });
    }

    const orderDate = orders[0].order_date;

    // Update seluruh pesanan user ini di tanggal yang sama yang masih pending_payment
    await connection.execute(
      `UPDATE orders SET payment_proof_url=?, status='pending' WHERE user_id=? AND order_date=? AND status='pending_payment'`,
      [paymentProofUrl, req.user.id, orderDate]
    );
    await connection.end();
    res.json({ message: 'Bukti pembayaran berhasil diunggah' });
  } catch (err) {
    console.error('Upload Payment Error:', err);
    res.status(500).json({ error: 'Gagal mengunggah bukti bayar' });
  }
});

app.post('/api/orders/checkout', authenticateToken, upload.single('paymentProof'), compressImage, async (req, res) => {
  const { menu_ids, order_date, voucher_id, discount_applied, quantities, notes } = req.body;
  const paymentProofUrl = req.file ? `/uploads/${req.file.filename}` : null;
  
  if (!menu_ids || !order_date) {
    return res.status(400).json({ error: 'Data tidak lengkap' });
  }

  let menuIdsArray = [];
  try {
    menuIdsArray = JSON.parse(menu_ids);
  } catch(e) {
    menuIdsArray = [menu_ids];
  }

  let quantitiesMap = {};
  if (quantities) {
    try {
      quantitiesMap = JSON.parse(quantities);
    } catch(e) {
      quantitiesMap = {};
    }
  }

  let notesMap = {};
  if (notes) {
    try {
      notesMap = JSON.parse(notes);
    } catch(e) {
      notesMap = {};
    }
  }

  try {
    const connection = await mysql.createConnection(dbConfig);
    await connection.beginTransaction();

    // Verify and use voucher if provided
    if (voucher_id && voucher_id !== 'null') {
      const [vouchers] = await connection.execute(`SELECT * FROM user_vouchers WHERE id = ? AND user_id = ? AND status = 'active'`, [voucher_id, req.user.id]);
      if (vouchers.length === 0) {
        await connection.rollback();
        await connection.end();
        return res.status(400).json({ error: 'Voucher tidak valid atau sudah digunakan' });
      }
      
      await connection.execute(`UPDATE user_vouchers SET status = 'used' WHERE id = ?`, [voucher_id]);
    }

    const appliedDiscount = parseInt(discount_applied) || 0;

    // Insert orders
    for (let i = 0; i < menuIdsArray.length; i++) {
      const menuId = menuIdsArray[i];
      // Only apply discount to the first order to avoid double discounting on the same bill
      const discountForThisOrder = (i === 0 && voucher_id && voucher_id !== 'null') ? appliedDiscount : 0;
      const vIdForThisOrder = (i === 0 && voucher_id && voucher_id !== 'null') ? voucher_id : null;
      
      const status = paymentProofUrl ? 'pending' : 'pending_payment';
      const qty = parseInt(quantitiesMap[menuId]) || 1;
      const note = notesMap[menuId] || null;

      await connection.execute(
        `INSERT INTO orders (user_id, menu_id, order_date, payment_proof_url, status, discount_applied, voucher_id, quantity, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [req.user.id, menuId, order_date, paymentProofUrl, status, discountForThisOrder, vIdForThisOrder, qty, note]
      );
    }

    await connection.commit();
    await connection.end();
    res.status(201).json({ message: 'Pesanan berhasil dikirim' });
  } catch (err) {
    console.error('Checkout Error:', err);
    res.status(500).json({ error: 'Gagal membuat pesanan' });
  }
});

app.get('/api/orders', authenticateToken, async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute(`
      SELECT 
        orders.id, orders.order_date as date, orders.payment_proof_url as paymentProof, orders.status, orders.discount_applied, orders.quantity, orders.notes,
        menus.name as menuName, menus.category, menus.price
      FROM orders
      JOIN menus ON orders.menu_id = menus.id
      WHERE orders.user_id = ?
      ORDER BY orders.order_date DESC, orders.created_at DESC
    `, [req.user.id]);
    await connection.end();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.get('/api/admin/orders', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute(`
      SELECT 
        orders.id, orders.order_date as date, orders.payment_proof_url as paymentProof, orders.status, orders.discount_applied, orders.quantity, orders.notes,
        users.name as memberName, users.wa_number as memberWa,
        menus.name as menuName, menus.category, menus.price
      FROM orders
      JOIN users ON orders.user_id = users.id
      JOIN menus ON orders.menu_id = menus.id
      ORDER BY orders.order_date DESC, orders.created_at DESC
    `);
    await connection.end();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.put('/api/admin/orders/:id/verify', authenticateToken, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  try {
    const connection = await mysql.createConnection(dbConfig);
    
    // Ambil data pesanan
    const [orders] = await connection.execute(`SELECT user_id, status FROM orders WHERE id = ?`, [id]);
    if (orders.length === 0) {
      await connection.end();
      return res.status(404).json({ error: 'Pesanan tidak ditemukan' });
    }
    const order = orders[0];

    // Update status
    await connection.execute(`UPDATE orders SET status = ? WHERE id = ?`, [status, id]);
    
    // Tambah poin jika berubah menjadi approved, kurangi jika dibatalkan
    if (status === 'approved' && order.status !== 'approved') {
      await connection.execute(`UPDATE users SET points = points + 2 WHERE id = ?`, [order.user_id]);
    } else if (order.status === 'approved' && status !== 'approved') {
      await connection.execute(`UPDATE users SET points = GREATEST(0, points - 2) WHERE id = ?`, [order.user_id]);
    }

    await connection.end();
    res.json({ message: 'Status pesanan berhasil diperbarui' });
  } catch (err) {
    res.status(500).json({ error: 'Gagal memverifikasi pesanan' });
  }
});

app.post('/api/admin/maintenance/cleanup', authenticateToken, requireAdmin, async (req, res) => {
  const { password } = req.body;
  if (!password) {
    return res.status(400).json({ error: 'Kata sandi admin diperlukan untuk konfirmasi.' });
  }

  try {
    const connection = await mysql.createConnection(dbConfig);
    
    // Ambil password hash admin untuk diverifikasi
    const [adminRows] = await connection.execute(`SELECT password_hash FROM users WHERE id = ?`, [req.user.id]);
    if (adminRows.length === 0) {
      await connection.end();
      return res.status(404).json({ error: 'Data admin tidak ditemukan.' });
    }
    
    const validPassword = await bcrypt.compare(password, adminRows[0].password_hash);
    if (!validPassword) {
      await connection.end();
      return res.status(401).json({ error: 'Kata sandi admin salah. Pembersihan dibatalkan.' });
    }
    
    // Ambil pesanan yang berumur lebih dari 3 bulan (90 hari) dan memiliki bukti pembayaran
    const [rows] = await connection.execute(`
      SELECT id, payment_proof_url 
      FROM orders 
      WHERE created_at < DATE_SUB(NOW(), INTERVAL 3 MONTH) 
        AND payment_proof_url IS NOT NULL
    `);
    
    let deletedCount = 0;
    let totalSpaceSaved = 0; // dalam bytes
    
    for (const order of rows) {
      const relativePath = order.payment_proof_url; // '/uploads/filename.jpg'
      if (!relativePath) continue;
      
      const filename = path.basename(relativePath);
      const filePath = path.join(__dirname, 'uploads', filename);
      
      try {
        if (fs.existsSync(filePath)) {
          const stats = fs.statSync(filePath);
          totalSpaceSaved += stats.size;
          fs.unlinkSync(filePath); // Hapus file fisik
        }
        
        // Update database: set payment_proof_url = NULL agar tidak dibaca lagi
        await connection.execute(`UPDATE orders SET payment_proof_url = NULL WHERE id = ?`, [order.id]);
        deletedCount++;
      } catch (err) {
        console.error(`Gagal menghapus file ${filePath}:`, err);
      }
    }
    
    await connection.end();
    
    res.json({
      success: true,
      message: `Pembersihan berhasil. ${deletedCount} file bukti transfer dihapus.`,
      deletedCount,
      spaceSavedMb: (totalSpaceSaved / (1024 * 1024)).toFixed(2)
    });
  } catch (err) {
    console.error('Cleanup Error:', err);
    res.status(500).json({ error: 'Gagal melakukan pembersihan berkala.' });
  }
});

// Jalankan inisialisasi database lalu mulai server
initializeDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Server berjalan di http://localhost:${PORT}`);
  });
});
