const { Pool } = require('pg');

// Initialize PostgreSQL connection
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

async function initializeDatabase() {
  try {
    console.log('🔧 Initializing database tables...');

    // Create users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        group_code VARCHAR(255),
        is_verified BOOLEAN DEFAULT FALSE,
        verification_token VARCHAR(255),
        reset_token VARCHAR(255),
        reset_token_expires TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ Users table created or already exists');

    // Create availability table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS availability (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        availability_data JSONB,
        week_key VARCHAR(50),
        day VARCHAR(20),
        time_slots TEXT[],
        group_code VARCHAR(255),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    
    // Check if availability_data column exists, if not add it
    await pool.query(`
      DO $$ 
      BEGIN 
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                      WHERE table_name='availability' AND column_name='availability_data') THEN
          ALTER TABLE availability ADD COLUMN availability_data JSONB;
        END IF;
      END $$;
    `);
    
    // Remove NOT NULL constraint from week_key if it exists
    await pool.query(`
      ALTER TABLE availability ALTER COLUMN week_key DROP NOT NULL;
    `).catch(err => {
      // Ignore error if constraint doesn't exist
      console.log('Note: week_key constraint may not exist or already removed');
    });
    
    // Remove NOT NULL constraint from day column if it exists
    await pool.query(`
      ALTER TABLE availability ALTER COLUMN day DROP NOT NULL;
    `).catch(err => {
      // Ignore error if constraint doesn't exist
      console.log('Note: day constraint may not exist or already removed');
    });s
    await pool.query(`
      ALTER TABLE availability ALTER COLUMN day DROP NOT NULL;
    `).catch(err => {
      // Ignore error if constraint doesn't exist
      console.log('Note: day constraint may not exist or already removed');
    });
    
    console.log('✅ Availability table created or already exists');

    // Create tasks table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
        group_code VARCHAR(255),
        week_key VARCHAR(50) NOT NULL,
        day VARCHAR(20),
        time_slot VARCHAR(50),
        status VARCHAR(50) DEFAULT 'pending',
        created_by INTEGER REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ Tasks table created or already exists');

    console.log('🎉 Database initialization complete!');
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
}

module.exports = {
  pool,
  initializeDatabase
};