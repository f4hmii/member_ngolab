-- ============================================================
-- dump.sql — Ngolab Member System
-- Generated from: server/init_db.js
-- ============================================================

-- Buat & gunakan database
CREATE DATABASE IF NOT EXISTS ngolab_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ngolab_db;

-- ============================================================
-- 1. Tabel: users
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  wa_number VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'member',
  points INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 2. Tabel: menus
-- ============================================================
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 3. Tabel: promos
-- ============================================================
CREATE TABLE IF NOT EXISTS promos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  points_required INT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  monthly_limit_per_user INT DEFAULT 0,
  discount INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 4. Tabel: user_vouchers
-- ============================================================
CREATE TABLE IF NOT EXISTS user_vouchers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  promo_id INT NOT NULL,
  status VARCHAR(20) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users (id),
  FOREIGN KEY (promo_id) REFERENCES promos (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 5. Tabel: orders
-- ============================================================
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- Seed Data: Admin default
-- Password: admin123 (bcrypt hash)
-- ⚠️  Segera ganti password setelah login pertama!
-- ============================================================
INSERT INTO users (wa_number, name, password_hash, role)
SELECT '081234567890', 'Admin Ngolab',
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
  'admin'
WHERE NOT EXISTS (
  SELECT 1 FROM users WHERE role = 'admin'
);
