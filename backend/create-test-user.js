

const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
  ssl: {
    rejectUnauthorized: false
  }
});

async function createTestUser() {
  try {
    const email = 'vchandrashekarreddy2001@gmail.com';
    const password = 'Chandu*123';
    const name = 'Test User';
    const groupCode = '302';

    // Check if user already exists
    const existingUser = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    
    if (existingUser.rows.length > 0) {
      console.log('❌ User already exists. Deleting and recreating...');
      await pool.query('DELETE FROM users WHERE email = $1', [email]);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    console.log('🔐 Password hashed successfully');

    // Create user
    const result = await pool.query(`
      INSERT INTO users (name, email, password, group_code, created_at, updated_at)
      VALUES ($1, $2, $3, $4, NOW(), NOW())
      RETURNING *
    `, [name, email, hashedPassword, groupCode]);

    const user = result.rows[0];
    console.log('✅ Test user created successfully:');
    console.log('📧 Email:', user.email);
    console.log('🆔 ID:', user.id);
    console.log('👥 Group Code:', user.group_code);
    console.log('📅 Created:', user.created_at);

    // Test password comparison
    const isPasswordValid = await bcrypt.compare(password, user.password);
    console.log('🔍 Password verification:', isPasswordValid ? '✅ Valid' : '❌ Invalid');

  } catch (error) {
    console.error('❌ Error creating test user:', error);
  } finally {
    await pool.end();
  }
}

createTestUser();
