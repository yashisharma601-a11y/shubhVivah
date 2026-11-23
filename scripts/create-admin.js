import pg from "pg";
import readline from "readline";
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

function prompt(query) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) =>
    rl.question(query, (ans) => {
      rl.close();
      resolve(ans.trim());
    })
  );
}

// Support command-line arguments:
// node scripts/create-admin.js --name="John Doe" --email="john@admin.com" --password="Password123" --phone="9876543210"
function parseArgs() {
  const args = {};
  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith("--")) {
      const [key, ...vals] = arg.slice(2).split("=");
      args[key] = vals.join("=");
    }
  }
  return args;
}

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

async function main() {
  console.log("\n=========================================");
  console.log("   👑 ShubhVivah Create New Admin Tool");
  console.log("=========================================\n");

  const args = parseArgs();

  const name = args.name || (await prompt("Enter Admin Full Name: "));
  if (!name) {
    console.error("❌ Admin Name is required.");
    process.exit(1);
  }

  const emailRaw = args.email || (await prompt("Enter Admin Email Address: "));
  const email = (emailRaw || "").toLowerCase().trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error("❌ A valid Email address is required.");
    process.exit(1);
  }

  const phone = args.phone || (await prompt("Enter Admin 10-digit Mobile Number: "));
  if (!phone || !/^[6-9]\d{9}$/.test(phone.replace(/[\s-]/g, ""))) {
    console.error("❌ A valid 10-digit Indian Mobile Number starting with 6-9 is required.");
    process.exit(1);
  }

  const password = args.password || (await prompt("Enter Admin Password (min 6 chars): "));
  if (!password || password.length < 6) {
    console.error("❌ Password must be at least 6 characters.");
    process.exit(1);
  }

  const client = await pool.connect();
  try {
    await ensureUsersTable(client);

    const existing = await client.query(
      "SELECT id, email, user_type FROM users WHERE email = $1 LIMIT 1",
      [email]
    );

    const { hash, salt } = hashPassword(password);

    if (existing.rows.length > 0) {
      console.log(`⚠️ User with email ${email} already exists (type: ${existing.rows[0].user_type}).`);
      const confirm = args.password ? "y" : await prompt("Promote/update this user to Admin with new password? (y/n): ");
      if (confirm.toLowerCase() === "y") {
        await client.query(
          `UPDATE users 
           SET name = $1, phone = $2, password_hash = $3, salt = $4, user_type = 'admin', status = 'active', updated_at = CURRENT_TIMESTAMP
           WHERE email = $5`,
          [name, phone, hash, salt, email]
        );
        console.log(`\n🎉 Success! User ${email} has been updated to Super Admin.`);
      } else {
        console.log("Aborted.");
      }
    } else {
      await client.query(
        `INSERT INTO users (name, email, phone, password_hash, salt, user_type, business_name, category, city, status, terms_accepted)
         VALUES ($1, $2, $3, $4, $5, 'admin', 'ShubhVivah Corporate', 'Platform Administration', 'New Delhi', 'active', TRUE)`,
        [name, email, phone, hash, salt]
      );
      console.log(`\n🎉 Success! New Super Admin created successfully.`);
    }

    console.log(`\nAdmin Credentials:`);
    console.log(`   Email:    ${email}`);
    console.log(`   Password: ${password}`);
    console.log(`   Phone:    ${phone}`);
    console.log(`\nYou can now log in at /admin with these credentials.\n`);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("❌ Error creating admin:", err);
  process.exit(1);
});
