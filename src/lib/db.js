import mysql from "mysql2/promise";
import pg from "pg";
import fs from "fs/promises";
import path from "path";
import { hashPassword } from "./auth.js";
import { verifyOtp } from "./otp.js";

// Database Configuration (Supports PostgreSQL 18 & MySQL)
const rawDbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
const isPg = Boolean(
  process.env.DB_TYPE === "postgres" ||
  (rawDbUrl && (rawDbUrl.startsWith("postgres://") || rawDbUrl.startsWith("postgresql://"))) ||
  Boolean(process.env.PGHOST || (process.env.DB_HOST && process.env.DB_HOST !== "localhost"))
);

const DB_CONFIG = {
  host: process.env.MYSQL_HOST || process.env.DB_HOST || "localhost",
  port: Number(process.env.MYSQL_PORT || process.env.DB_PORT || 3306),
  user: process.env.MYSQL_USER || process.env.DB_USER || "root",
  password: process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || "",
  database: process.env.MYSQL_DATABASE || process.env.DB_NAME || "shubhvivah",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 4000,
};

let pool = null;
let activeDbType = null;
let tablesInitialized = false;
let seedPromise = null;

function normalizePhoneDigits(value) {
  let digits = String(value || "").replace(/[^0-9]/g, "");
  if (digits.startsWith("91") && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }
  return digits;
}

function normalizeUserRecord(row) {
  if (!row) return null;
  let parsedCategoryData = row.category_data ?? null;
  if (typeof parsedCategoryData === "string") {
    try {
      parsedCategoryData = JSON.parse(parsedCategoryData);
    } catch {
      // keep raw string if not valid JSON
    }
  }
  return {
    ...row,
    id: Number(row.id),
    experience_years: Number(row.experience_years) || 0,
    terms_accepted: Boolean(row.terms_accepted ?? true),
    category_data: parsedCategoryData,
  };
}

async function upsertJsonUser(userRecord) {
  if (!userRecord) return null;
  const users = await readJsonFile("users.json");
  const emailLower = (userRecord.email || "").toLowerCase().trim();
  const idx = users.findIndex(
    (u) =>
      (emailLower && u.email && u.email.toLowerCase().trim() === emailLower) ||
      (userRecord.id && Number(u.id) === Number(userRecord.id))
  );
  if (idx !== -1) {
    users[idx] = { ...users[idx], ...userRecord };
  } else {
    users.push(userRecord);
  }
  await writeJsonFile("users.json", users);
  return userRecord;
}

// -------------------------------------------------------------
// JSON Storage Helpers
// -------------------------------------------------------------
function getDataDir() {
  return path.join(process.cwd(), "src", "data");
}

async function readJsonFile(filename, defaultData = []) {
  try {
    const filePath = path.join(getDataDir(), filename);
    const content = await fs.readFile(filePath, "utf-8");
    return JSON.parse(content);
  } catch {
    return defaultData;
  }
}

async function writeJsonFile(filename, data) {
  try {
    const backupDir = getDataDir();
    await fs.mkdir(backupDir, { recursive: true });
    const filePath = path.join(backupDir, filename);
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.warn(`Notice writing to ${filename}:`, err.message);
    return false;
  }
}

/**
 * Ensures Super Admin and standard initial records exist
 */
async function ensureSeedData() {
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@shubhvivah.com").toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@123";
  const adminPhone = process.env.ADMIN_PHONE || "9999999999";
  const adminName = process.env.ADMIN_NAME || "ShubhVivah Super Admin";
  const adminId = Number(process.env.ADMIN_ID) || 100;

  // Ensure DB pool & schema are initialized before seeding
  await getPool();

  const { hash, salt } = hashPassword(adminPassword);

  // Sync admin to PostgreSQL/MySQL if database is connected
  if (pool && activeDbType === "postgres") {
    try {
      const existingInDb = await pool.query(
        "SELECT id FROM users WHERE LOWER(email) = $1 OR user_type = 'admin' LIMIT 1",
        [adminEmail]
      );
      if (existingInDb.rows.length === 0) {
        await pool.query(
          `INSERT INTO users (name, email, phone, password_hash, salt, user_type, business_name, category, city, status, terms_accepted)
           VALUES ($1, $2, $3, $4, $5, 'admin', 'ShubhVivah Corporate', 'Platform Administration', 'New Delhi', 'active', TRUE)
           ON CONFLICT (email) DO NOTHING`,
          [adminName, adminEmail, adminPhone, hash, salt]
        );
      }
    } catch (err) {
      console.warn("Admin PostgreSQL sync warning:", err.message);
    }
  } else if (pool && activeDbType === "mysql") {
    try {
      const [rows] = await pool.query(
        "SELECT id FROM users WHERE LOWER(email) = ? OR user_type = 'admin' LIMIT 1",
        [adminEmail]
      );
      if (!rows || rows.length === 0) {
        await pool.query(
          `INSERT INTO users (name, email, phone, password_hash, salt, user_type, business_name, category, city, status, terms_accepted)
           VALUES (?, ?, ?, ?, ?, 'admin', 'ShubhVivah Corporate', 'Platform Administration', 'New Delhi', 'active', TRUE)`,
          [adminName, adminEmail, adminPhone, hash, salt]
        );
      }
    } catch (err) {
      console.warn("Admin MySQL sync warning:", err.message);
    }
  }

  // Ensure fallback JSON admin exists without clobbering existing users
  const users = await readJsonFile("users.json");
  const existingAdminIdx = users.findIndex(
    (u) => u.user_type === "admin" || (u.email && u.email.toLowerCase() === adminEmail) || u.phone === adminPhone
  );

  if (existingAdminIdx === -1) {
    users.push({
      id: adminId,
      name: adminName,
      email: adminEmail,
      phone: adminPhone,
      password_hash: hash,
      salt: salt,
      user_type: "admin",
      business_name: "ShubhVivah Corporate",
      category: "Platform Administration",
      city: "New Delhi",
      status: "active",
      reset_otp: null,
      reset_otp_expires: null,
      terms_accepted: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    await writeJsonFile("users.json", users);
  }
}

function ensureSeedReady() {
  if (!seedPromise) {
    seedPromise = ensureSeedData().catch((err) => {
      console.error("Seed initialization warning:", err.message);
    });
  }
  return seedPromise;
}

// -------------------------------------------------------------
// Database Pool Initializer (PostgreSQL 18 & MySQL with Fallback)
// -------------------------------------------------------------
async function getPool() {
  if (pool) return pool;

  const runtimeDbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || rawDbUrl || "";
  const runtimeIsPg = Boolean(
    isPg ||
    (runtimeDbUrl && (runtimeDbUrl.startsWith("postgres://") || runtimeDbUrl.startsWith("postgresql://")))
  );

  // 1. Try PostgreSQL (from DATABASE_URL or PostgreSQL env settings)
  if (runtimeIsPg) {
    try {
      let pgConfig = {};
      const hostVal = process.env.PGHOST || process.env.DB_HOST || "";
      const isLocalhost = hostVal === "localhost" || hostVal === "127.0.0.1" || runtimeDbUrl.includes("localhost") || runtimeDbUrl.includes("127.0.0.1");
      const sslConfig =
        process.env.DB_SSL === "false" || isLocalhost
          ? false
          : { rejectUnauthorized: false };

      if (
        runtimeDbUrl &&
        (runtimeDbUrl.startsWith("postgres://") || runtimeDbUrl.startsWith("postgresql://")) &&
        !runtimeDbUrl.includes("YOUR_PASSWORD")
      ) {
        pgConfig = {
          connectionString: runtimeDbUrl,
          ssl: sslConfig,
        };
      } else {
        const pass = process.env.PGPASSWORD || process.env.DB_PASSWORD || "";
        if (pass && pass !== "YOUR_PASSWORD") {
          pgConfig = {
            host: process.env.PGHOST || process.env.DB_HOST || "localhost",
            port: Number(process.env.PGPORT || process.env.DB_PORT || 5432),
            user: process.env.PGUSER || process.env.DB_USER || "postgres",
            password: pass,
            database: process.env.PGDATABASE || process.env.DB_NAME || "shubhvivah",
            ssl: sslConfig,
          };
        }
      }

      if (pgConfig.connectionString || (pgConfig.host && pgConfig.password)) {
        pgConfig.connectionTimeoutMillis = 6000;
        const pgPool = new pg.Pool(pgConfig);
        const testClient = await pgPool.connect();
        await testClient.query("SELECT 1;");
        testClient.release();

        pool = pgPool;
        activeDbType = "postgres";

        if (!tablesInitialized) {
          await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
              id SERIAL PRIMARY KEY,
              name VARCHAR(255) NOT NULL,
              email VARCHAR(255) NOT NULL UNIQUE,
              phone VARCHAR(20) NOT NULL,
              alternate_phone VARCHAR(30) NULL,
              password_hash VARCHAR(255) NOT NULL,
              salt VARCHAR(255) NOT NULL,
              user_type VARCHAR(50) NOT NULL,
              business_name VARCHAR(255) NULL,
              category VARCHAR(100) NULL,
              category_data JSONB NULL,
              city VARCHAR(100) NULL,
              state VARCHAR(100) NULL,
              country VARCHAR(100) DEFAULT 'India',
              address TEXT NULL,
              pincode VARCHAR(20) NULL,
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
              reset_otp_hash VARCHAR(255) NULL,
              reset_otp_salt VARCHAR(255) NULL,
              reset_otp_expires TIMESTAMP NULL,
              reset_otp_sent_at TIMESTAMP NULL,
              terms_accepted BOOLEAN DEFAULT TRUE,
              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
              updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
          `);

          // Ensure newly added columns exist on pre-existing PostgreSQL tables
          await pool.query(`
            ALTER TABLE users
              ADD COLUMN IF NOT EXISTS alternate_phone VARCHAR(30) NULL,
              ADD COLUMN IF NOT EXISTS category_data JSONB NULL,
              ADD COLUMN IF NOT EXISTS country VARCHAR(100) DEFAULT 'India',
              ADD COLUMN IF NOT EXISTS pincode VARCHAR(20) NULL,
              ADD COLUMN IF NOT EXISTS reset_otp_hash VARCHAR(255) NULL,
              ADD COLUMN IF NOT EXISTS reset_otp_salt VARCHAR(255) NULL,
              ADD COLUMN IF NOT EXISTS reset_otp_sent_at TIMESTAMP NULL;
          `);

          await pool.query(`
            CREATE TABLE IF NOT EXISTS vendor_registrations (
              id SERIAL PRIMARY KEY,
              business_name VARCHAR(255) NOT NULL,
              category VARCHAR(100) NOT NULL,
              owner_name VARCHAR(255) NOT NULL,
              email VARCHAR(255) NOT NULL,
              phone VARCHAR(20) NOT NULL,
              whatsapp VARCHAR(20) NULL,
              website VARCHAR(255) NULL,
              description TEXT NOT NULL,
              country VARCHAR(100) NOT NULL DEFAULT 'India',
              state VARCHAR(100) NOT NULL,
              city VARCHAR(100) NOT NULL,
              address TEXT NOT NULL,
              pincode VARCHAR(20) NOT NULL,
              services_offered TEXT NOT NULL,
              starting_price VARCHAR(100) NOT NULL,
              pricing_type VARCHAR(50) NOT NULL DEFAULT 'Starting From',
              service_areas TEXT NULL,
              experience_years INT DEFAULT 0,
              weddings_completed INT DEFAULT 0,
              logo_url TEXT NULL,
              cover_image_url TEXT NULL,
              portfolio_images JSONB NULL,
              instagram_url VARCHAR(255) NULL,
              facebook_url VARCHAR(255) NULL,
              youtube_url VARCHAR(255) NULL,
              working_hours VARCHAR(100) NULL,
              availability VARCHAR(100) NULL,
              preferred_contact VARCHAR(50) DEFAULT 'Phone',
              terms_accepted BOOLEAN DEFAULT TRUE,
              status VARCHAR(50) DEFAULT 'pending',
              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
              updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
          `);

          await pool.query(`
            CREATE TABLE IF NOT EXISTS chatbot_inquiries (
              id SERIAL PRIMARY KEY,
              full_name VARCHAR(255) NOT NULL,
              mobile_number VARCHAR(20) NOT NULL,
              email VARCHAR(255) NULL,
              looking_for VARCHAR(50) NOT NULL,
              age VARCHAR(20) NULL,
              preferred_location VARCHAR(255) NULL,
              query TEXT NOT NULL,
              source VARCHAR(100) NOT NULL DEFAULT 'Sathi AI Chatbot',
              conversation_summary TEXT NULL,
              status VARCHAR(50) NOT NULL DEFAULT 'New',
              admin_remarks TEXT NULL,
              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
              updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
          `);

          tablesInitialized = true;
          console.log("✅ Connected to PostgreSQL 18 database (shubhvivah) successfully.");
        }

        return pool;
      }
    } catch (pgError) {
      console.warn("⚠️ PostgreSQL connection note (fallback to JSON):", pgError.message);
    }
  }

  // 2. Try MySQL if configured
  try {
    const serverConnection = await mysql.createConnection({
      host: DB_CONFIG.host,
      port: DB_CONFIG.port,
      user: DB_CONFIG.user,
      password: DB_CONFIG.password,
      connectTimeout: DB_CONFIG.connectTimeout,
    });

    await serverConnection.query(
      `CREATE DATABASE IF NOT EXISTS \`${DB_CONFIG.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await serverConnection.end();

    pool = mysql.createPool(DB_CONFIG);
    activeDbType = "mysql";

    if (!tablesInitialized) {
      // 1. Users Table
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255) NOT NULL UNIQUE,
          phone VARCHAR(20) NOT NULL,
          password_hash VARCHAR(255) NOT NULL,
          salt VARCHAR(255) NOT NULL,
          user_type ENUM('couple', 'vendor', 'seller', 'admin') NOT NULL,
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
          experience_years INT NULL DEFAULT 0,
          status VARCHAR(50) NOT NULL DEFAULT 'active',
          reset_otp VARCHAR(10) NULL,
          reset_otp_expires DATETIME NULL,
          terms_accepted BOOLEAN NOT NULL DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_user_email (email),
          INDEX idx_user_phone (phone),
          INDEX idx_user_type (user_type)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      // 2. Vendor Registrations Table
      await pool.query(`
        CREATE TABLE IF NOT EXISTS vendor_registrations (
          id INT AUTO_INCREMENT PRIMARY KEY,
          business_name VARCHAR(255) NOT NULL,
          category VARCHAR(100) NOT NULL,
          owner_name VARCHAR(255) NOT NULL,
          email VARCHAR(255) NOT NULL,
          phone VARCHAR(20) NOT NULL,
          whatsapp VARCHAR(20) NULL,
          website VARCHAR(255) NULL,
          description TEXT NOT NULL,
          country VARCHAR(100) NOT NULL DEFAULT 'India',
          state VARCHAR(100) NOT NULL,
          city VARCHAR(100) NOT NULL,
          address TEXT NOT NULL,
          pincode VARCHAR(20) NOT NULL,
          services_offered TEXT NOT NULL,
          starting_price VARCHAR(100) NOT NULL,
          pricing_type VARCHAR(50) NOT NULL DEFAULT 'Starting From',
          service_areas TEXT NULL,
          experience_years INT NULL DEFAULT 0,
          weddings_completed INT NULL DEFAULT 0,
          logo_url TEXT NULL,
          cover_image_url TEXT NULL,
          portfolio_images JSON NULL,
          instagram_url VARCHAR(255) NULL,
          facebook_url VARCHAR(255) NULL,
          youtube_url VARCHAR(255) NULL,
          working_hours VARCHAR(100) NULL,
          availability VARCHAR(100) NULL,
          preferred_contact VARCHAR(50) NULL DEFAULT 'Phone',
          terms_accepted BOOLEAN NOT NULL DEFAULT TRUE,
          status VARCHAR(50) NOT NULL DEFAULT 'pending',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_category (category),
          INDEX idx_city (city),
          INDEX idx_email (email),
          INDEX idx_phone (phone)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      tablesInitialized = true;
    }

    return pool;
  } catch {
    pool = null;
    activeDbType = null;
    return null;
  }
}

export async function runDbQuery(sql, values = []) {
  const active = await getPool();
  if (!active) return null;

  try {
    if (activeDbType === "postgres") {
      let paramCount = 1;
      const pgSql = sql.replace(/\?/g, () => `$${paramCount++}`);
      return await active.query(pgSql, values);
    } else {
      return await active.query(sql, values);
    }
  } catch (e) {
    console.warn("DB query warning:", e.message);
    return null;
  }
}

// -------------------------------------------------------------
// User Authentication & Profile Queries
// -------------------------------------------------------------
export async function createUser(userData) {
  await ensureSeedReady();

  const formattedUser = {
    name: userData.name.trim(),
    email: userData.email.toLowerCase().trim(),
    phone: normalizePhoneDigits(userData.phone) || userData.phone.trim(),
    alternate_phone: userData.alternate_phone || null,
    password_hash: userData.password_hash,
    salt: userData.salt,
    user_type: userData.user_type, // 'couple' | 'vendor' | 'seller' | 'admin'
    business_name: userData.business_name || null,
    category: userData.category || null,
    category_data: userData.category_data || null,
    city: userData.city || null,
    state: userData.state || null,
    country: userData.country || "India",
    address: userData.address || null,
    pincode: userData.pincode || null,
    bride_name: userData.bride_name || null,
    groom_name: userData.groom_name || null,
    wedding_date: userData.wedding_date || null,
    wedding_location: userData.wedding_location || null,
    wedding_budget: userData.wedding_budget || null,
    guest_count: userData.guest_count || null,
    avatar_url: userData.avatar_url || null,
    bio: userData.bio || null,
    gst_number: userData.gst_number || null,
    experience_years: Number(userData.experience_years) || 0,
    status: userData.status || "active",
    reset_otp: null,
    reset_otp_hash: null,
    reset_otp_salt: null,
    reset_otp_expires: null,
    reset_otp_sent_at: null,
    terms_accepted: Boolean(userData.terms_accepted ?? true),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // Duplicate check across primary DB and JSON backup
  const existingByEmail = await findUserByEmailOrPhone(formattedUser.email);
  const existingByPhone = await findUserByEmailOrPhone(formattedUser.phone);
  if (existingByEmail || existingByPhone) {
    throw new Error("An account with this email address or mobile number already exists.");
  }

  const active = await getPool();

  if (active && activeDbType === "postgres") {
    try {
      const insertResult = await active.query(
        `INSERT INTO users (
          name, email, phone, alternate_phone, password_hash, salt, user_type,
          business_name, category, category_data, city, state, country, address, pincode,
          bride_name, groom_name, wedding_date, wedding_location, wedding_budget, guest_count,
          avatar_url, bio, gst_number, experience_years, status, terms_accepted
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12, $13, $14, $15,
          $16, $17, $18, $19, $20, $21,
          $22, $23, $24, $25, $26, $27
        ) RETURNING *`,
        [
          formattedUser.name,
          formattedUser.email,
          formattedUser.phone,
          formattedUser.alternate_phone,
          formattedUser.password_hash,
          formattedUser.salt,
          formattedUser.user_type,
          formattedUser.business_name,
          formattedUser.category,
          formattedUser.category_data ? JSON.stringify(formattedUser.category_data) : null,
          formattedUser.city,
          formattedUser.state,
          formattedUser.country,
          formattedUser.address,
          formattedUser.pincode,
          formattedUser.bride_name,
          formattedUser.groom_name,
          formattedUser.wedding_date,
          formattedUser.wedding_location,
          formattedUser.wedding_budget,
          formattedUser.guest_count,
          formattedUser.avatar_url,
          formattedUser.bio,
          formattedUser.gst_number,
          formattedUser.experience_years,
          formattedUser.status,
          formattedUser.terms_accepted,
        ]
      );

      if (insertResult.rows && insertResult.rows[0]) {
        const createdUser = normalizeUserRecord(insertResult.rows[0]);
        await upsertJsonUser(createdUser);
        return createdUser;
      }
    } catch (pgErr) {
      if (pgErr.code === "23505") {
        throw new Error("An account with this email address or mobile number already exists.");
      }
      console.error("PostgreSQL createUser error (falling back to JSON):", pgErr.message);
    }
  } else if (active && activeDbType === "mysql") {
    try {
      const [result] = await active.query(
        `INSERT INTO users (
          name, email, phone, password_hash, salt, user_type, business_name, category, city, state, address, terms_accepted
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          formattedUser.name,
          formattedUser.email,
          formattedUser.phone,
          formattedUser.password_hash,
          formattedUser.salt,
          formattedUser.user_type,
          formattedUser.business_name,
          formattedUser.category,
          formattedUser.city,
          formattedUser.state,
          formattedUser.address,
          formattedUser.terms_accepted ? 1 : 0,
        ]
      );
      if (result && result.insertId) {
        const createdUser = { id: Number(result.insertId), ...formattedUser };
        await upsertJsonUser(createdUser);
        return createdUser;
      }
    } catch (myErr) {
      if (myErr.code === "ER_DUP_ENTRY") {
        throw new Error("An account with this email address or mobile number already exists.");
      }
      console.error("MySQL createUser error (falling back to JSON):", myErr.message);
    }
  }

  // JSON fallback when no SQL DB is connected
  const users = await readJsonFile("users.json");
  const newUser = {
    id: users.length > 0 ? Math.max(...users.map((u) => Number(u.id) || 0)) + 1 : 1,
    ...formattedUser,
  };
  users.push(newUser);
  const written = await writeJsonFile("users.json", users);
  if (!written) {
    throw new Error(
      "Unable to save account: database connection is unavailable and local file storage is read-only. Please check DATABASE_URL configuration."
    );
  }
  return newUser;
}

export async function findUserByEmailOrPhone(identifier) {
  if (!identifier) return null;
  await ensureSeedReady();

  const clean = String(identifier).toLowerCase().trim();
  const rawDigits = String(identifier).replace(/[^0-9]/g, "");
  const phoneDigits = normalizePhoneDigits(identifier);
  const adminUsername = (process.env.ADMIN_USERNAME || "admin").toLowerCase().trim();
  const adminId = String(process.env.ADMIN_ID || "100").trim();
  const isAdminShortcut = clean === "admin" || clean === adminUsername || clean === adminId;

  // 1. Check PostgreSQL / MySQL first
  const active = await getPool();
  if (active && activeDbType === "postgres") {
    try {
      let res;
      if (isAdminShortcut) {
        res = await active.query(
          "SELECT * FROM users WHERE user_type = 'admin' ORDER BY id ASC LIMIT 1"
        );
      } else {
        res = await active.query(
          `SELECT * FROM users
           WHERE LOWER(email) = $1
              OR ($2 <> '' AND (
                REGEXP_REPLACE(phone, '[^0-9]', '', 'g') = $2
                OR (LENGTH($2) = 10 AND RIGHT(REGEXP_REPLACE(phone, '[^0-9]', '', 'g'), 10) = $2)
              ))
              OR ($3 <> '' AND REGEXP_REPLACE(phone, '[^0-9]', '', 'g') = $3)
           LIMIT 1`,
          [clean, phoneDigits, rawDigits]
        );
      }
      if (res.rows && res.rows.length > 0) {
        return normalizeUserRecord(res.rows[0]);
      }
    } catch (err) {
      console.warn("PostgreSQL findUserByEmailOrPhone warning:", err.message);
    }
  } else if (active && activeDbType === "mysql") {
    try {
      let rows;
      if (isAdminShortcut) {
        [rows] = await active.query(
          "SELECT * FROM users WHERE user_type = 'admin' ORDER BY id ASC LIMIT 1"
        );
      } else {
        [rows] = await active.query(
          `SELECT * FROM users WHERE LOWER(email) = ? OR phone = ? OR phone = ? LIMIT 1`,
          [clean, phoneDigits, rawDigits]
        );
      }
      if (rows && rows.length > 0) {
        return normalizeUserRecord(rows[0]);
      }
    } catch (err) {
      console.warn("MySQL findUserByEmailOrPhone warning:", err.message);
    }
  }

  // 2. Fallback to JSON storage
  const users = await readJsonFile("users.json");
  return (
    users.find((u) => {
      if (u.email && u.email.toLowerCase().trim() === clean) return true;
      const storedPhone = normalizePhoneDigits(u.phone);
      const storedRaw = String(u.phone || "").replace(/[^0-9]/g, "");
      if (phoneDigits && storedPhone && storedPhone === phoneDigits) return true;
      if (rawDigits && storedRaw && storedRaw === rawDigits) return true;
      if (u.phone && u.phone.toLowerCase().trim() === clean) return true;
      if (u.user_type === "admin" && isAdminShortcut) return true;
      return false;
    }) || null
  );
}

export async function findUserById(id) {
  if (!id) return null;
  await ensureSeedReady();

  const numId = Number(id);
  const active = await getPool();
  if (active && activeDbType === "postgres" && Number.isFinite(numId)) {
    try {
      const res = await active.query("SELECT * FROM users WHERE id = $1 LIMIT 1", [numId]);
      if (res.rows && res.rows.length > 0) {
        return normalizeUserRecord(res.rows[0]);
      }
    } catch (err) {
      console.warn("PostgreSQL findUserById warning:", err.message);
    }
  } else if (active && activeDbType === "mysql" && Number.isFinite(numId)) {
    try {
      const [rows] = await active.query("SELECT * FROM users WHERE id = ? LIMIT 1", [numId]);
      if (rows && rows.length > 0) {
        return normalizeUserRecord(rows[0]);
      }
    } catch (err) {
      console.warn("MySQL findUserById warning:", err.message);
    }
  }

  const users = await readJsonFile("users.json");
  return users.find((u) => Number(u.id) === numId) || null;
}

export async function getAllUsers() {
  await ensureSeedReady();

  const jsonUsers = await readJsonFile("users.json");
  const active = await getPool();

  if (active && activeDbType === "postgres") {
    try {
      const res = await active.query("SELECT * FROM users ORDER BY id ASC");
      const pgUsers = (res.rows || []).map(normalizeUserRecord);
      const seenEmails = new Set(pgUsers.map((u) => (u.email || "").toLowerCase().trim()));
      const merged = [...pgUsers];
      for (const ju of jsonUsers) {
        const emailKey = (ju.email || "").toLowerCase().trim();
        if (emailKey && !seenEmails.has(emailKey)) {
          merged.push(ju);
        }
      }
      return merged;
    } catch (err) {
      console.warn("PostgreSQL getAllUsers warning:", err.message);
    }
  } else if (active && activeDbType === "mysql") {
    try {
      const [rows] = await active.query("SELECT * FROM users ORDER BY id ASC");
      const sqlUsers = (rows || []).map(normalizeUserRecord);
      const seenEmails = new Set(sqlUsers.map((u) => (u.email || "").toLowerCase().trim()));
      const merged = [...sqlUsers];
      for (const ju of jsonUsers) {
        const emailKey = (ju.email || "").toLowerCase().trim();
        if (emailKey && !seenEmails.has(emailKey)) {
          merged.push(ju);
        }
      }
      return merged;
    } catch (err) {
      console.warn("MySQL getAllUsers warning:", err.message);
    }
  }

  return jsonUsers;
}

export async function updateUser(userId, updateData) {
  await ensureSeedReady();
  const existing = await findUserById(userId);
  if (!existing) return null;

  const updatedRecord = {
    ...existing,
    ...updateData,
    updated_at: new Date().toISOString(),
  };

  const active = await getPool();
  if (active && activeDbType === "postgres") {
    try {
      const res = await active.query(
        `UPDATE users SET
          name = $1,
          phone = $2,
          city = $3,
          state = $4,
          address = $5,
          business_name = $6,
          category = $7,
          bride_name = $8,
          groom_name = $9,
          wedding_date = $10,
          wedding_location = $11,
          wedding_budget = $12,
          guest_count = $13,
          avatar_url = $14,
          bio = $15,
          gst_number = $16,
          experience_years = $17,
          status = $18,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $19 OR LOWER(email) = $20
        RETURNING *`,
        [
          updatedRecord.name,
          updatedRecord.phone,
          updatedRecord.city || null,
          updatedRecord.state || null,
          updatedRecord.address || null,
          updatedRecord.business_name || null,
          updatedRecord.category || null,
          updatedRecord.bride_name || null,
          updatedRecord.groom_name || null,
          updatedRecord.wedding_date || null,
          updatedRecord.wedding_location || null,
          updatedRecord.wedding_budget || null,
          updatedRecord.guest_count || null,
          updatedRecord.avatar_url || null,
          updatedRecord.bio || null,
          updatedRecord.gst_number || null,
          Number(updatedRecord.experience_years) || 0,
          updatedRecord.status || "active",
          Number(userId),
          (existing.email || "").toLowerCase().trim(),
        ]
      );
      if (res.rows && res.rows[0]) {
        const pgUpdated = normalizeUserRecord(res.rows[0]);
        await upsertJsonUser(pgUpdated);
        return pgUpdated;
      }
    } catch (err) {
      console.warn("PostgreSQL updateUser warning:", err.message);
    }
  } else if (active && activeDbType === "mysql") {
    try {
      await active.query(
        `UPDATE users SET name = ?, phone = ?, city = ?, business_name = ?, category = ?, status = ?, updated_at = NOW() WHERE id = ?`,
        [
          updatedRecord.name,
          updatedRecord.phone,
          updatedRecord.city || null,
          updatedRecord.business_name || null,
          updatedRecord.category || null,
          updatedRecord.status || "active",
          Number(userId),
        ]
      );
    } catch (err) {
      console.warn("MySQL updateUser warning:", err.message);
    }
  }

  await upsertJsonUser(updatedRecord);
  return updatedRecord;
}

export async function updateUserStatus(userId, status, adminRemarks = "") {
  await ensureSeedReady();
  const existing = await findUserById(userId);
  if (!existing) return null;

  const updated = await updateUser(existing.id, {
    status,
    admin_remarks: adminRemarks || existing.admin_remarks || "",
    status_updated_at: new Date().toISOString(),
  });
  return updated;
}

export async function deleteUserById(userId) {
  await ensureSeedReady();
  const existing = await findUserById(userId);
  if (!existing) return { deleted: false, reason: "not_found" };
  if (existing.user_type === "admin") {
    return { deleted: false, reason: "cannot_delete_admin" };
  }

  const active = await getPool();
  if (active && activeDbType === "postgres") {
    try {
      await active.query("DELETE FROM users WHERE id = $1 OR LOWER(email) = $2", [
        Number(userId),
        (existing.email || "").toLowerCase().trim(),
      ]);
    } catch (err) {
      console.warn("PostgreSQL deleteUser warning:", err.message);
    }
  } else if (active && activeDbType === "mysql") {
    try {
      await active.query("DELETE FROM users WHERE id = ?", [Number(userId)]);
    } catch (err) {
      console.warn("MySQL deleteUser warning:", err.message);
    }
  }

  const users = await readJsonFile("users.json");
  const emailLower = (existing.email || "").toLowerCase().trim();
  const filtered = users.filter(
    (u) => Number(u.id) !== Number(userId) && (!emailLower || u.email?.toLowerCase().trim() !== emailLower)
  );
  await writeJsonFile("users.json", filtered);
  return { deleted: true };
}

export async function updateUserPassword(userId, password_hash, salt) {
  await ensureSeedReady();
  const existing = await findUserById(userId);

  const active = await getPool();
  if (active && activeDbType === "postgres") {
    try {
      await active.query(
        `UPDATE users
         SET password_hash = $1,
             salt = $2,
             reset_otp = NULL,
             reset_otp_hash = NULL,
             reset_otp_salt = NULL,
             reset_otp_expires = NULL,
             reset_otp_sent_at = NULL,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3 OR LOWER(email) = $4`,
        [password_hash, salt, Number(userId), (existing?.email || "").toLowerCase().trim()]
      );
    } catch (err) {
      console.warn("PostgreSQL updateUserPassword warning:", err.message);
    }
  } else if (active && activeDbType === "mysql") {
    try {
      await active.query(
        `UPDATE users SET password_hash = ?, salt = ?, reset_otp = NULL, reset_otp_expires = NULL, updated_at = NOW() WHERE id = ?`,
        [password_hash, salt, Number(userId)]
      );
    } catch (err) {
      console.warn("MySQL updateUserPassword warning:", err.message);
    }
  }

  const users = await readJsonFile("users.json");
  const emailLower = (existing?.email || "").toLowerCase().trim();
  const userIdx = users.findIndex(
    (u) => Number(u.id) === Number(userId) || (emailLower && u.email?.toLowerCase().trim() === emailLower)
  );
  if (userIdx !== -1) {
    users[userIdx].password_hash = password_hash;
    users[userIdx].salt = salt;
    users[userIdx].reset_otp_hash = null;
    users[userIdx].reset_otp_salt = null;
    users[userIdx].reset_otp_expires = null;
    users[userIdx].reset_otp_sent_at = null;
    delete users[userIdx].reset_otp;
    users[userIdx].updated_at = new Date().toISOString();
    await writeJsonFile("users.json", users);
  }
  return true;
}

export async function setUserResetOtp(userId, otpHash, salt, expiresAt) {
  await ensureSeedReady();
  const existing = await findUserById(userId);
  const sentAt = new Date();

  const active = await getPool();
  if (active && activeDbType === "postgres") {
    try {
      await active.query(
        `UPDATE users
         SET reset_otp = NULL,
             reset_otp_hash = $1,
             reset_otp_salt = $2,
             reset_otp_expires = $3,
             reset_otp_sent_at = $4
         WHERE id = $5 OR LOWER(email) = $6`,
        [
          otpHash,
          salt,
          expiresAt.toISOString(),
          sentAt.toISOString(),
          Number(userId),
          (existing?.email || "").toLowerCase().trim(),
        ]
      );
    } catch (err) {
      console.warn("PostgreSQL setUserResetOtp warning:", err.message);
    }
  }

  const users = await readJsonFile("users.json");
  const emailLower = (existing?.email || "").toLowerCase().trim();
  const userIdx = users.findIndex(
    (u) => Number(u.id) === Number(userId) || (emailLower && u.email?.toLowerCase().trim() === emailLower)
  );
  if (userIdx !== -1) {
    users[userIdx].reset_otp_hash = otpHash;
    users[userIdx].reset_otp_salt = salt;
    users[userIdx].reset_otp_expires = expiresAt.toISOString();
    users[userIdx].reset_otp_sent_at = sentAt.toISOString();
    delete users[userIdx].reset_otp;
    await writeJsonFile("users.json", users);
  }
  return true;
}

export async function verifyUserResetOtp(userId, enteredOtp) {
  const user = await findUserById(userId);
  if (!user) {
    return { isValid: false, message: "User account not found." };
  }

  if (!user.reset_otp_hash || !user.reset_otp_salt) {
    return {
      isValid: false,
      message: "No active password reset request found. Please request a new OTP.",
    };
  }

  if (!user.reset_otp_expires || Date.now() > new Date(user.reset_otp_expires).getTime()) {
    return {
      isValid: false,
      message: "Verification code has expired (5-minute limit). Please request a new OTP.",
    };
  }

  const isMatch = verifyOtp(enteredOtp, user.reset_otp_hash, user.reset_otp_salt);
  if (!isMatch) {
    return {
      isValid: false,
      message: "Invalid verification code. Please check your email and enter the correct 6-digit OTP.",
    };
  }

  return { isValid: true };
}

// -------------------------------------------------------------
// Vendor Services Queries
// -------------------------------------------------------------
export async function getServices(vendorId = null) {
  const services = await readJsonFile("services.json");
  if (vendorId) {
    return services.filter((s) => s.vendor_id === Number(vendorId));
  }
  return services;
}

export async function saveService(serviceData) {
  const services = await readJsonFile("services.json");
  let savedService;

  if (serviceData.id) {
    const idx = services.findIndex((s) => s.id === Number(serviceData.id));
    if (idx !== -1) {
      services[idx] = {
        ...services[idx],
        ...serviceData,
        updated_at: new Date().toISOString(),
      };
      savedService = services[idx];
    }
  }

  if (!savedService) {
    const newId = services.length > 0 ? Math.max(...services.map((s) => s.id || 0)) + 1 : 1;
    savedService = {
      id: newId,
      ...serviceData,
      status: serviceData.status || "active",
      created_at: new Date().toISOString(),
    };
    services.unshift(savedService);
  }

  await writeJsonFile("services.json", services);
  return savedService;
}

export async function deleteService(id, vendorId = null) {
  const services = await readJsonFile("services.json");
  const filtered = services.filter((s) => {
    if (vendorId) return !(s.id === Number(id) && s.vendor_id === Number(vendorId));
    return s.id !== Number(id);
  });
  await writeJsonFile("services.json", filtered);
  return true;
}

// -------------------------------------------------------------
// Seller Products Queries
// -------------------------------------------------------------
export async function getProducts(sellerId = null) {
  const products = await readJsonFile("products.json");
  if (sellerId) {
    return products.filter((p) => p.seller_id === Number(sellerId));
  }
  return products;
}

export async function saveProduct(productData) {
  const products = await readJsonFile("products.json");
  let savedProduct;

  if (productData.id) {
    const idx = products.findIndex((p) => p.id === Number(productData.id));
    if (idx !== -1) {
      products[idx] = {
        ...products[idx],
        ...productData,
        updated_at: new Date().toISOString(),
      };
      savedProduct = products[idx];
    }
  }

  if (!savedProduct) {
    const newId = products.length > 0 ? Math.max(...products.map((p) => p.id || 0)) + 1 : 1;
    savedProduct = {
      id: newId,
      ...productData,
      status: productData.status || "active",
      created_at: new Date().toISOString(),
    };
    products.unshift(savedProduct);
  }

  await writeJsonFile("products.json", products);
  return savedProduct;
}

export async function deleteProduct(id, sellerId = null) {
  const products = await readJsonFile("products.json");
  const filtered = products.filter((p) => {
    if (sellerId) return !(p.id === Number(id) && p.seller_id === Number(sellerId));
    return p.id !== Number(id);
  });
  await writeJsonFile("products.json", filtered);
  return true;
}

// -------------------------------------------------------------
// Bookings Queries
// -------------------------------------------------------------
export async function getBookings({ coupleId, vendorId } = {}) {
  const bookings = await readJsonFile("bookings.json");
  return bookings.filter((b) => {
    if (coupleId && b.couple_id !== Number(coupleId)) return false;
    if (vendorId && b.vendor_id !== Number(vendorId)) return false;
    return true;
  });
}

export async function saveBooking(bookingData) {
  const bookings = await readJsonFile("bookings.json");
  const newBooking = {
    id: `BK-${Math.floor(1000 + Math.random() * 9000)}`,
    ...bookingData,
    booking_status: bookingData.booking_status || "Pending",
    payment_status: bookingData.payment_status || "Pending",
    created_at: new Date().toISOString(),
  };
  bookings.unshift(newBooking);
  await writeJsonFile("bookings.json", bookings);
  return newBooking;
}

export async function updateBookingStatus(bookingId, status) {
  const bookings = await readJsonFile("bookings.json");
  const idx = bookings.findIndex((b) => String(b.id) === String(bookingId));
  if (idx !== -1) {
    bookings[idx].booking_status = status;
    bookings[idx].updated_at = new Date().toISOString();
    await writeJsonFile("bookings.json", bookings);
    return bookings[idx];
  }
  return null;
}

// -------------------------------------------------------------
// Orders Queries
// -------------------------------------------------------------
export async function getOrders({ sellerId, customerEmail } = {}) {
  const orders = await readJsonFile("orders.json");
  return orders.filter((o) => {
    if (sellerId && o.seller_id !== Number(sellerId)) return false;
    if (customerEmail && o.customer_email?.toLowerCase() !== customerEmail.toLowerCase()) return false;
    return true;
  });
}

export async function updateOrderStatus(orderId, status) {
  const orders = await readJsonFile("orders.json");
  const idx = orders.findIndex((o) => String(o.id) === String(orderId));
  if (idx !== -1) {
    orders[idx].order_status = status;
    orders[idx].updated_at = new Date().toISOString();
    await writeJsonFile("orders.json", orders);
    return orders[idx];
  }
  return null;
}

// -------------------------------------------------------------
// Enquiries Queries
// -------------------------------------------------------------
export async function getEnquiries({ coupleId, targetId, targetType } = {}) {
  const enquiries = await readJsonFile("enquiries.json");
  return enquiries.filter((e) => {
    if (coupleId && e.couple_id !== Number(coupleId)) return false;
    if (targetId && e.target_id !== Number(targetId)) return false;
    if (targetType && e.target_type !== targetType) return false;
    return true;
  });
}

export async function saveEnquiry(data) {
  const enquiries = await readJsonFile("enquiries.json");
  const newEnquiry = {
    id: enquiries.length > 0 ? Math.max(...enquiries.map((e) => e.id || 0)) + 1 : 1,
    ...data,
    status: "New",
    reply_message: null,
    created_at: new Date().toISOString(),
  };
  enquiries.unshift(newEnquiry);
  await writeJsonFile("enquiries.json", enquiries);
  return newEnquiry;
}

export async function replyEnquiry(enquiryId, replyMessage) {
  const enquiries = await readJsonFile("enquiries.json");
  const idx = enquiries.findIndex((e) => e.id === Number(enquiryId));
  if (idx !== -1) {
    enquiries[idx].reply_message = replyMessage;
    enquiries[idx].status = "Replied";
    enquiries[idx].replied_at = new Date().toISOString();
    await writeJsonFile("enquiries.json", enquiries);
    return enquiries[idx];
  }
  return null;
}

// -------------------------------------------------------------
// Couple Planning Tools: Wishlist, Checklist, Budget
// -------------------------------------------------------------
export async function getWishlist(coupleId) {
  const list = await readJsonFile("wishlist.json");
  return list.filter((w) => w.couple_id === Number(coupleId));
}

export async function addToWishlist(item) {
  const list = await readJsonFile("wishlist.json");
  const exists = list.some((w) => w.couple_id === Number(item.couple_id) && w.item_id === item.item_id);
  if (exists) return false;

  const newItem = {
    id: list.length > 0 ? Math.max(...list.map((w) => w.id || 0)) + 1 : 1,
    ...item,
    created_at: new Date().toISOString(),
  };
  list.unshift(newItem);
  await writeJsonFile("wishlist.json", list);
  return newItem;
}

export async function removeFromWishlist(id, coupleId) {
  const list = await readJsonFile("wishlist.json");
  const filtered = list.filter((w) => !(w.id === Number(id) && w.couple_id === Number(coupleId)));
  await writeJsonFile("wishlist.json", filtered);
  return true;
}

export async function getChecklist(coupleId) {
  const items = await readJsonFile("checklist.json");
  return items.filter((c) => c.couple_id === Number(coupleId));
}

export async function saveChecklistItem(item) {
  const items = await readJsonFile("checklist.json");
  let saved;
  if (item.id) {
    const idx = items.findIndex((c) => c.id === Number(item.id));
    if (idx !== -1) {
      items[idx] = { ...items[idx], ...item };
      saved = items[idx];
    }
  }
  if (!saved) {
    saved = {
      id: items.length > 0 ? Math.max(...items.map((c) => c.id || 0)) + 1 : 1,
      ...item,
      completed: item.completed ?? false,
      created_at: new Date().toISOString(),
    };
    items.push(saved);
  }
  await writeJsonFile("checklist.json", items);
  return saved;
}

export async function toggleChecklistItem(id, coupleId) {
  const items = await readJsonFile("checklist.json");
  const idx = items.findIndex((c) => c.id === Number(id) && c.couple_id === Number(coupleId));
  if (idx !== -1) {
    items[idx].completed = !items[idx].completed;
    await writeJsonFile("checklist.json", items);
    return items[idx];
  }
  return null;
}

export async function deleteChecklistItem(id, coupleId) {
  const items = await readJsonFile("checklist.json");
  const filtered = items.filter((c) => !(c.id === Number(id) && c.couple_id === Number(coupleId)));
  await writeJsonFile("checklist.json", filtered);
  return true;
}

export async function getBudgetItems(coupleId) {
  const items = await readJsonFile("budget.json");
  return items.filter((b) => b.couple_id === Number(coupleId));
}

export async function saveBudgetItem(item) {
  const items = await readJsonFile("budget.json");
  let saved;
  if (item.id) {
    const idx = items.findIndex((b) => b.id === Number(item.id));
    if (idx !== -1) {
      items[idx] = { ...items[idx], ...item };
      saved = items[idx];
    }
  }
  if (!saved) {
    saved = {
      id: items.length > 0 ? Math.max(...items.map((b) => b.id || 0)) + 1 : 1,
      ...item,
      created_at: new Date().toISOString(),
    };
    items.push(saved);
  }
  await writeJsonFile("budget.json", items);
  return saved;
}

export async function deleteBudgetItem(id, coupleId) {
  const items = await readJsonFile("budget.json");
  const filtered = items.filter((b) => !(b.id === Number(id) && b.couple_id === Number(coupleId)));
  await writeJsonFile("budget.json", filtered);
  return true;
}

// -------------------------------------------------------------
// Vendor Reviews & Availability Queries
// -------------------------------------------------------------
export async function getReviews(vendorId) {
  const reviews = await readJsonFile("reviews.json");
  return reviews.filter((r) => r.vendor_id === Number(vendorId));
}

export async function replyReview(reviewId, replyText) {
  const reviews = await readJsonFile("reviews.json");
  const idx = reviews.findIndex((r) => r.id === Number(reviewId));
  if (idx !== -1) {
    reviews[idx].reply_text = replyText;
    await writeJsonFile("reviews.json", reviews);
    return reviews[idx];
  }
  return null;
}

// -------------------------------------------------------------
// Vendor Registrations & Contact Inquiries
// -------------------------------------------------------------
export async function getVendorRegistrations() {
  return await readJsonFile("vendor_registrations.json");
}

export async function updateVendorRegistrationStatus(id, status) {
  const list = await readJsonFile("vendor_registrations.json");
  const idx = list.findIndex((v) => v.id === Number(id));
  if (idx !== -1) {
    list[idx].status = status;
    list[idx].updated_at = new Date().toISOString();
    await writeJsonFile("vendor_registrations.json", list);
    return list[idx];
  }
  return null;
}

export async function saveVendorRegistration(vendorData) {
  const backupDir = getDataDir();
  await fs.mkdir(backupDir, { recursive: true });
  const backupFile = path.join(backupDir, "vendor_registrations.json");

  let existing = [];
  try {
    const fileData = await fs.readFile(backupFile, "utf-8");
    existing = JSON.parse(fileData);
  } catch {
    existing = [];
  }

  const newRecord = {
    id: existing.length + 1,
    ...vendorData,
    created_at: new Date().toISOString(),
    status: "pending",
  };

  existing.unshift(newRecord);
  await fs.writeFile(backupFile, JSON.stringify(existing, null, 2), "utf-8");
  return { success: true, id: newRecord.id, storage: "local_backup" };
}

export async function saveContactInquiry(inquiryData) {
  const backupDir = getDataDir();
  await fs.mkdir(backupDir, { recursive: true });
  const backupFile = path.join(backupDir, "contact_inquiries.json");

  let existing = [];
  try {
    const fileData = await fs.readFile(backupFile, "utf-8");
    existing = JSON.parse(fileData);
  } catch {
    existing = [];
  }

  const newRecord = {
    id: existing.length + 1,
    ...inquiryData,
    submitted_at: new Date().toISOString(),
    status: "new",
  };

  existing.unshift(newRecord);
  await fs.writeFile(backupFile, JSON.stringify(existing, null, 2), "utf-8");
  return newRecord;
}

// -------------------------------------------------------------
// Sathi AI Chatbot Inquiries
// -------------------------------------------------------------
export async function getChatbotInquiries() {
  return await readJsonFile("chatbot_inquiries.json");
}

export async function saveChatbotInquiry(data) {
  const backupDir = getDataDir();
  await fs.mkdir(backupDir, { recursive: true });

  const chatbotFile = path.join(backupDir, "chatbot_inquiries.json");
  const contactFile = path.join(backupDir, "contact_inquiries.json");

  let existing = [];
  try {
    const fileData = await fs.readFile(chatbotFile, "utf-8");
    existing = JSON.parse(fileData);
  } catch {
    existing = [];
  }

  // Duplicate check within 2 minutes for same phone
  const twoMinutesAgo = Date.now() - 2 * 60 * 1000;
  const isDuplicate = existing.some((item) => {
    const itemTime = new Date(item.submitted_at || item.created_at || 0).getTime();
    return (
      item.mobile_number === data.mobileNumber &&
      itemTime > twoMinutesAgo
    );
  });

  if (isDuplicate) {
    const existingRecord = existing.find((item) => item.mobile_number === data.mobileNumber);
    return {
      success: true,
      duplicate: true,
      id: existingRecord?.id || "SATHI-DUP",
      message: "A match inquiry with this mobile number was recently submitted. Our team is already reviewing it!",
    };
  }

  const newId = existing.length > 0 ? Math.max(...existing.map((e) => Number(e.id) || 0)) + 1 : 1;
  const timestamp = new Date().toISOString();

  const formattedRecord = {
    id: newId,
    full_name: (data.fullName || "").trim(),
    name: (data.fullName || "").trim(),
    mobile_number: (data.mobileNumber || "").trim(),
    phone: (data.mobileNumber || "").trim(),
    email: (data.email || "").trim(),
    looking_for: data.lookingFor || "Bride",
    age: data.age ? String(data.age).trim() : "",
    preferred_location: (data.preferredLocation || "").trim(),
    city: (data.preferredLocation || "").trim(),
    query: (data.query || "").trim(),
    message: `[Matrimonial Inquiry - Looking for: ${data.lookingFor || "Partner"}${data.age ? `, Age: ${data.age}` : ""}${data.preferredLocation ? `, Location: ${data.preferredLocation}` : ""}]\n\nRequirement: ${(data.query || "").trim()}`,
    source: "Sathi AI Chatbot",
    conversation_summary: (data.conversationSummary || "").trim(),
    status: "New", // 'New' | 'Contacted' | 'In Progress' | 'Resolved'
    submitted_at: timestamp,
    created_at: timestamp,
  };

  existing.unshift(formattedRecord);
  await fs.writeFile(chatbotFile, JSON.stringify(existing, null, 2), "utf-8");

  // Also sync to contact_inquiries.json for unified admin views
  try {
    let contactExisting = [];
    try {
      const cData = await fs.readFile(contactFile, "utf-8");
      contactExisting = JSON.parse(cData);
    } catch {
      contactExisting = [];
    }
    contactExisting.unshift({
      ...formattedRecord,
      userType: "couple",
      couple_name: formattedRecord.full_name,
      couple_phone: formattedRecord.mobile_number,
      couple_email: formattedRecord.email,
    });
    await fs.writeFile(contactFile, JSON.stringify(contactExisting, null, 2), "utf-8");
  } catch (err) {
    console.warn("Contact inquiries sync notice:", err.message);
  }

  // Also sync to PostgreSQL if connected
  try {
    await runDbQuery(
      `INSERT INTO chatbot_inquiries (
        full_name, mobile_number, email, looking_for, age, preferred_location, query, source, conversation_summary, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        formattedRecord.full_name,
        formattedRecord.mobile_number,
        formattedRecord.email || null,
        formattedRecord.looking_for,
        formattedRecord.age || null,
        formattedRecord.preferred_location || null,
        formattedRecord.query,
        "Sathi AI Chatbot",
        formattedRecord.conversation_summary || null,
        "New",
      ]
    );
  } catch (dbErr) {
    console.warn("PostgreSQL chatbot inquiry sync note:", dbErr.message);
  }

  return {
    success: true,
    id: newId,
    data: formattedRecord,
    message: "Inquiry saved successfully",
  };
}

export async function updateChatbotInquiryStatus(id, status, remarks = "") {
  const backupDir = getDataDir();
  const chatbotFile = path.join(backupDir, "chatbot_inquiries.json");
  const contactFile = path.join(backupDir, "contact_inquiries.json");

  let existing = [];
  try {
    const fileData = await fs.readFile(chatbotFile, "utf-8");
    existing = JSON.parse(fileData);
  } catch {
    existing = [];
  }

  const idx = existing.findIndex((e) => String(e.id) === String(id));
  if (idx !== -1) {
    existing[idx].status = status;
    if (remarks) existing[idx].admin_remarks = remarks;
    existing[idx].updated_at = new Date().toISOString();
    await fs.writeFile(chatbotFile, JSON.stringify(existing, null, 2), "utf-8");

    // Also update in contact_inquiries if present
    try {
      const cData = await fs.readFile(contactFile, "utf-8");
      const cList = JSON.parse(cData);
      const cIdx = cList.findIndex((c) => String(c.id) === String(id) && c.source === "Sathi AI Chatbot");
      if (cIdx !== -1) {
        cList[cIdx].status = status;
        if (remarks) cList[cIdx].admin_remarks = remarks;
        await fs.writeFile(contactFile, JSON.stringify(cList, null, 2), "utf-8");
      }
    } catch {}

    // Update in PostgreSQL
    try {
      await runDbQuery(
        `UPDATE chatbot_inquiries SET status = ?, admin_remarks = ?, updated_at = NOW() WHERE id = ?`,
        [status, remarks || null, Number(id)]
      );
    } catch {}

    return existing[idx];
  }
  return null;
}

// -------------------------------------------------------------
// OTP Verification Queries
// -------------------------------------------------------------
export async function saveOtpVerification({ target, type, otp, expiresAt }) {
  const records = await readJsonFile("otp_verifications.json", []);
  const cleanTarget = target.toLowerCase().trim();
  const existingIdx = records.findIndex((r) => r.target.toLowerCase() === cleanTarget);

  const newEntry = {
    target: cleanTarget,
    type,
    otp,
    expiresAt: expiresAt.toISOString(),
    verified: false,
    updated_at: new Date().toISOString(),
  };

  if (existingIdx !== -1) {
    records[existingIdx] = newEntry;
  } else {
    records.push(newEntry);
  }

  await writeJsonFile("otp_verifications.json", records);
  return true;
}

export async function verifyOtpCode(target, otp) {
  const records = await readJsonFile("otp_verifications.json", []);
  const cleanTarget = target.toLowerCase().trim();
  const found = records.find((r) => r.target.toLowerCase() === cleanTarget);

  if (!found) return false;
  if (found.otp !== otp.trim()) return false;
  if (new Date(found.expiresAt).getTime() < Date.now()) return false;

  found.verified = true;
  await writeJsonFile("otp_verifications.json", records);
  return true;
}

// -------------------------------------------------------------
// Extended Registration Profiles (Couple, Seller, Vendor, Partner Preferences, Documents)
// -------------------------------------------------------------
export async function saveCoupleProfile(profileData) {
  const profiles = await readJsonFile("couple_profiles.json", []);
  const idx = profiles.findIndex((p) => p.userId === Number(profileData.userId));
  const record = {
    ...profileData,
    userId: Number(profileData.userId),
    updated_at: new Date().toISOString(),
  };
  if (idx !== -1) {
    profiles[idx] = { ...profiles[idx], ...record };
  } else {
    profiles.push({ ...record, created_at: new Date().toISOString() });
  }
  await writeJsonFile("couple_profiles.json", profiles);
  return record;
}

export async function saveSellerProfile(profileData) {
  const profiles = await readJsonFile("seller_profiles.json", []);
  const idx = profiles.findIndex((p) => p.userId === Number(profileData.userId));
  const record = {
    ...profileData,
    userId: Number(profileData.userId),
    updated_at: new Date().toISOString(),
  };
  if (idx !== -1) {
    profiles[idx] = { ...profiles[idx], ...record };
  } else {
    profiles.push({ ...record, created_at: new Date().toISOString() });
  }
  await writeJsonFile("seller_profiles.json", profiles);
  return record;
}

export async function saveVendorProfile(profileData) {
  const profiles = await readJsonFile("vendor_profiles.json", []);
  const idx = profiles.findIndex((p) => p.userId === Number(profileData.userId));
  const record = {
    ...profileData,
    userId: Number(profileData.userId),
    updated_at: new Date().toISOString(),
  };
  if (idx !== -1) {
    profiles[idx] = { ...profiles[idx], ...record };
  } else {
    profiles.push({ ...record, created_at: new Date().toISOString() });
  }
  await writeJsonFile("vendor_profiles.json", profiles);
  return record;
}

export async function savePartnerPreferences(prefData) {
  const prefs = await readJsonFile("partner_preferences.json", []);
  const idx = prefs.findIndex((p) => p.userId === Number(prefData.userId));
  const record = {
    ...prefData,
    userId: Number(prefData.userId),
    updated_at: new Date().toISOString(),
  };
  if (idx !== -1) {
    prefs[idx] = { ...prefs[idx], ...record };
  } else {
    prefs.push({ ...record, created_at: new Date().toISOString() });
  }
  await writeJsonFile("partner_preferences.json", prefs);
  return record;
}

export async function saveUserDocuments(docData) {
  const docs = await readJsonFile("user_documents.json", []);
  const newDoc = {
    id: docs.length > 0 ? Math.max(...docs.map((d) => d.id || 0)) + 1 : 1,
    ...docData,
    userId: Number(docData.userId),
    created_at: new Date().toISOString(),
  };
  docs.push(newDoc);
  await writeJsonFile("user_documents.json", docs);
  return newDoc;
}

export async function saveWeddingDetails(weddingData) {
  const details = await readJsonFile("wedding_details.json", []);
  const idx = details.findIndex((d) => d.userId === Number(weddingData.userId));
  const record = {
    ...weddingData,
    userId: Number(weddingData.userId),
    updated_at: new Date().toISOString(),
  };
  if (idx !== -1) {
    details[idx] = { ...details[idx], ...record };
  } else {
    details.push({ ...record, created_at: new Date().toISOString() });
  }
  await writeJsonFile("wedding_details.json", details);
  return record;
}

export async function saveCustomerPreferences(prefData) {
  const prefs = await readJsonFile("customer_service_preferences.json", []);
  const idx = prefs.findIndex((p) => p.userId === Number(prefData.userId));
  const record = {
    ...prefData,
    userId: Number(prefData.userId),
    updated_at: new Date().toISOString(),
  };
  if (idx !== -1) {
    prefs[idx] = { ...prefs[idx], ...record };
  } else {
    prefs.push({ ...record, created_at: new Date().toISOString() });
  }
  await writeJsonFile("customer_service_preferences.json", prefs);
  return record;
}

export async function saveVendorPackage(pkgData) {
  const pkgs = await readJsonFile("vendor_packages.json", []);
  const newPkg = {
    id: pkgs.length > 0 ? Math.max(...pkgs.map((p) => p.id || 0)) + 1 : 1,
    ...pkgData,
    userId: Number(pkgData.userId),
    created_at: new Date().toISOString(),
  };
  pkgs.push(newPkg);
  await writeJsonFile("vendor_packages.json", pkgs);
  return newPkg;
}

export async function saveVendorPortfolio(portfolioData) {
  const portfolios = await readJsonFile("vendor_portfolios.json", []);
  const idx = portfolios.findIndex((p) => p.userId === Number(portfolioData.userId));
  const record = {
    ...portfolioData,
    userId: Number(portfolioData.userId),
    updated_at: new Date().toISOString(),
  };
  if (idx !== -1) {
    portfolios[idx] = { ...portfolios[idx], ...record };
  } else {
    portfolios.push({ ...record, created_at: new Date().toISOString() });
  }
  await writeJsonFile("vendor_portfolios.json", portfolios);
  return record;
}


