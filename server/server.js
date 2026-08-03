const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;
const SECRET_KEY = 'ngolab_secret_key_123';

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Koneksi ke MySQL
const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'ngolab_db'
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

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
    const token = jwt.sign({ id: user.id, wa_number: user.wa_number, name: user.name, role: user.role }, SECRET_KEY, { expiresIn: '7d' });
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
    
    const token = jwt.sign({ id: user.id, wa_number: user.wa_number, name: user.name, role: user.role }, SECRET_KEY, { expiresIn: '7d' });
    res.json({ message: 'Login Admin berhasil', token, user: { id: user.id, name: user.name, wa_number: user.wa_number, role: user.role, points: user.points } });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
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
      SELECT COUNT(*) as count FROM orders o 
      JOIN menus m ON o.menu_id = m.id 
      WHERE m.category IN ('breakfast', 'sarapan') AND o.status != 'cancelled'
    `);
    const ordersBreakfast = bfRows[0].count;

    // 3. Orders Lunch (Tidak menghitung yang dibatalkan)
    const [lunchRows] = await connection.execute(`
      SELECT COUNT(*) as count FROM orders o 
      JOIN menus m ON o.menu_id = m.id 
      WHERE m.category IN ('lunch', 'makan_siang') AND o.status != 'cancelled'
    `);
    const ordersLunch = lunchRows[0].count;

    // 4. Promos
    const [promoRows] = await connection.execute(`SELECT COUNT(*) as count FROM promos`);
    const activePromos = promoRows[0].count;

    // 5. Active Menus
    await connection.execute(`UPDATE menus SET is_active = 0 WHERE date < CURDATE() AND is_active = 1`);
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
    await connection.execute(`UPDATE menus SET is_active = 0 WHERE date < CURDATE() AND is_active = 1`);
    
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
    await connection.execute(`UPDATE menus SET is_active = 0 WHERE date < CURDATE() AND is_active = 1`);
    
    const [rows] = await connection.execute(`SELECT * FROM menus WHERE is_active=1 ORDER BY created_at DESC`);
    await connection.end();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.post('/api/admin/menus', authenticateToken, requireAdmin, upload.single('image'), async (req, res) => {
  const { name, category, price, date } = req.body;
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
  if (!name || !category || !price || !date) return res.status(400).json({ error: 'Data tidak lengkap' });
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [result] = await connection.execute(
      `INSERT INTO menus (name, category, price, date, image_url) VALUES (?, ?, ?, ?, ?)`,
      [name, category, price, date, imageUrl]
    );
    await connection.end();
    res.status(201).json({ message: 'Menu berhasil ditambahkan', menuId: result.insertId });
  } catch (err) {
    console.error('Add Menu Error:', err);
    res.status(500).json({ error: 'Gagal menambahkan menu' });
  }
});

app.put('/api/admin/menus/:id', authenticateToken, requireAdmin, upload.single('image'), async (req, res) => {
  const { id } = req.params;
  const { name, category, price, date, is_active } = req.body;
  const isActiveBool = (is_active === 'true' || is_active === true || is_active === 1 || is_active === '1') ? 1 : 0;
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
  try {
    const connection = await mysql.createConnection(dbConfig);
    if (imageUrl) {
      await connection.execute(
        `UPDATE menus SET name=?, category=?, price=?, date=?, is_active=?, image_url=? WHERE id=?`,
        [name, category, price, date, isActiveBool, imageUrl, id]
      );
    } else {
      await connection.execute(
        `UPDATE menus SET name=?, category=?, price=?, date=?, is_active=? WHERE id=?`,
        [name, category, price, date, isActiveBool, id]
      );
    }
    await connection.end();
    res.json({ message: 'Menu berhasil diperbarui' });
  } catch (err) {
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

app.post('/api/orders', authenticateToken, upload.single('paymentProof'), async (req, res) => {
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

app.put('/api/orders/:id/payment', authenticateToken, upload.single('paymentProof'), async (req, res) => {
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

app.post('/api/orders/checkout', authenticateToken, upload.single('paymentProof'), async (req, res) => {
  const { menu_ids, order_date, voucher_id, discount_applied } = req.body;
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

      await connection.execute(
        `INSERT INTO orders (user_id, menu_id, order_date, payment_proof_url, status, discount_applied, voucher_id) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [req.user.id, menuId, order_date, paymentProofUrl, status, discountForThisOrder, vIdForThisOrder]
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
        orders.id, orders.order_date as date, orders.payment_proof_url as paymentProof, orders.status, orders.discount_applied,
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
        orders.id, orders.order_date as date, orders.payment_proof_url as paymentProof, orders.status, orders.discount_applied,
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

app.listen(PORT, () => console.log(`Backend server (MySQL) is running on http://localhost:${PORT}`));
