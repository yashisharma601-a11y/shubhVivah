import pg from "pg";
import { hashPassword } from "../src/lib/auth.js";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("❌ ERROR: DATABASE_URL is not set in your environment.");
  process.exit(1);
}

const pool = new pg.Pool({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

async function ensureUsersTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      phone VARCHAR(20) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      salt VARCHAR(255) NOT NULL,
      user_type VARCHAR(50) NOT NULL,
      business_name VARCHAR(255) NULL,
      category VARCHAR(100) NULL,
      city VARCHAR(100) NULL,
      state VARCHAR(100) NULL,
      address TEXT NULL,
      bride_name VARCHAR(100) NULL,
      groom_name VARCHAR(100) NULL,
      wedding_date VARCHAR(50) NULL,
      wedding_location VARCHAR(255) NULL,
      wedding_budget VARCHAR(50) NULL,
      guest_count VARCHAR(50) NULL,
      avatar_url TEXT NULL,
      bio TEXT NULL,
      gst_number VARCHAR(50) NULL,
      experience_years INT DEFAULT 0,
      status VARCHAR(50) DEFAULT 'active',
      reset_otp VARCHAR(10) NULL,
      reset_otp_expires TIMESTAMP NULL,
      terms_accepted BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

async function seedAdmin() {
  const adminName = process.env.ADMIN_NAME || "ShubhVivah Super Admin";
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@shubhvivah.com").toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@123";
  const adminPhone = process.env.ADMIN_PHONE || "9999999999";

  console.log(`\n🌱 Seeding default Super Admin...`);
  console.log(`   Email: ${adminEmail}`);
  console.log(`   Phone: ${adminPhone}`);

  const client = await pool.connect();
  try {
    await ensureUsersTable(client);

    const existing = await client.query(
      "SELECT id, email, user_type FROM users WHERE email = $1 LIMIT 1",
      [adminEmail]
    );

    const { hash, salt } = hashPassword(adminPassword);

    if (existing.rows.length > 0) {
      await client.query(
        `UPDATE users 
         SET name = $1, phone = $2, password_hash = $3, salt = $4, user_type = 'admin', status = 'active', updated_at = CURRENT_TIMESTAMP
         WHERE email = $5`,
        [adminName, adminPhone, hash, salt, adminEmail]
      );
      console.log(`✅ Default Super Admin [${adminEmail}] updated successfully with credentials from environment!`);
    } else {
      await client.query(
        `INSERT INTO users (name, email, phone, password_hash, salt, user_type, business_name, category, city, status, terms_accepted)
         VALUES ($1, $2, $3, $4, $5, 'admin', 'ShubhVivah Corporate', 'Platform Administration', 'New Delhi', 'active', TRUE)`,
        [adminName, adminEmail, adminPhone, hash, salt]
      );
      console.log(`✅ Default Super Admin [${adminEmail}] created successfully!`);
    }
  } finally {
    client.release();
    await pool.end();
  }
}

seedAdmin().catch((err) => {
  console.error("❌ Failed to seed admin:", err);
  process.exit(1);
});
