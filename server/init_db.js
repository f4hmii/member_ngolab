const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const uploadsPath = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsPath)) {
  fs.mkdirSync(uploadsPath);
}

const init = async () => {
  try {
    console.log('Connecting to MySQL...');
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: ''
    });

    console.log('Creating database ngolab_db if not exists...');
    await connection.query('CREATE DATABASE IF NOT EXISTS ngolab_db;');
    await connection.query('USE ngolab_db;');

    console.log('Creating tables...');

    // 1. Table Users
    await connection.query(`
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

    // 2. Table Menus
    await connection.query(`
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

    // 3. Table Promos (dengan kolom lengkap)
    await connection.query(`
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

    // 4. Table User Vouchers
    await connection.query(`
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

    // 5. Table Orders (dengan kolom lengkap)
    await connection.query(`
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

    console.log('Tables created successfully.');

    // Seed: Admin user (hanya jika belum ada)
    const [adminRows] = await connection.query("SELECT id FROM users WHERE role = 'admin'");
    if (adminRows.length === 0) {
      console.log('Creating default admin user...');
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('admin123', salt);
      await connection.query(
        "INSERT INTO users (wa_number, name, password_hash, role) VALUES (?, ?, ?, ?)",
        ['081234567890', 'Admin Ngolab', hashedPassword, 'admin']
      );
      console.log('✅ Admin created — WA: 081234567890 | Password: admin123');
      console.log('⚠️  Segera ganti password admin setelah login pertama!');
    } else {
      console.log('Admin user already exists, skipping seed.');
    }

    await connection.end();
    console.log('✅ Database initialization completed. Ready for production!');

  } catch (error) {
    console.error('❌ Failed to initialize database:', error);
  }
};

init();
