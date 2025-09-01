const { Pool } = require('pg');

// Initialize PostgreSQL connection with better error handling for Neon
const pool = new Pool({
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      database: process.env.DB_NAME,
      ssl: {
        rejectUnauthorized: false,
        sslmode: 'require'
      },
      max: 3, // Reduced for Neon's serverless nature
      min: 0, // Allow pool to scale down to 0 for Neon
      idleTimeoutMillis: 20000, // 20 seconds idle timeout (shorter for Neon)
      connectionTimeoutMillis: 20000, // Increased connection timeout for compute wake-up
      acquireTimeoutMillis: 60000, // Increased acquire timeout for compute wake-up
      createTimeoutMillis: 20000, // Time to wait for new connection
      destroyTimeoutMillis: 5000, // Time to wait to destroy connection
      reapIntervalMillis: 1000, // Check for idle connections every second
      createRetryIntervalMillis: 500, // Retry creating connection every 500ms
      // Optimized for Neon's compute lifecycle
      keepAlive: false, // Disable keepalive for serverless
      // Handle connection interruptions gracefully
      statement_timeout: 30000, // 30 second statement timeout
      query_timeout: 30000, // 30 second query timeout
      application_name: 'BroBoard_App' // Help identify connections in Neon console
    });

async function initializeDatabase() {
  try {
    console.log('🔧 Initializing database tables...');

    // Test connection first
    await testConnectionWithRetry();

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
    });

    console.log('✅ Availability table created or already exists');

    // Create tasks table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_by INTEGER REFERENCES users(id) ON DELETE CASCADE,
        priority VARCHAR(20) DEFAULT 'medium',
        status VARCHAR(20) DEFAULT 'pending',
        due_date DATE,
        group_code VARCHAR(255) NOT NULL,
        category VARCHAR(100) DEFAULT 'general',
        completed_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Add category column if it doesn't exist (for existing tables)
    await pool.query(`
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS category VARCHAR(100) DEFAULT 'general'
    `);
    console.log('✅ Tasks table created or already exists');

    // Create expenses table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS expenses (
        id SERIAL PRIMARY KEY,
        description TEXT NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        category VARCHAR(100),
        paid_by INTEGER REFERENCES users(id) ON DELETE CASCADE,
        split_with JSONB DEFAULT '[]',
        split_type VARCHAR(50) DEFAULT 'equal',
        custom_splits JSONB DEFAULT '{}',
        group_code VARCHAR(255) NOT NULL,
        participants JSONB DEFAULT '[]',
        notes TEXT,
        receipt_url VARCHAR(500),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    
    // Add participants column if it doesn't exist
    await pool.query(`
      ALTER TABLE expenses ADD COLUMN IF NOT EXISTS participants JSONB DEFAULT '[]'
    `);
    
    // Create settlements table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS settlements (
        id SERIAL PRIMARY KEY,
        from_user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        to_user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        amount DECIMAL(10, 2) NOT NULL,
        group_code VARCHAR(255) NOT NULL,
        status VARCHAR(20) DEFAULT 'completed',
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    
    console.log('✅ Expenses and settlements tables created or already exist');

    // Create notifications table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        type VARCHAR(50) NOT NULL,
        related_id INTEGER,
        related_type VARCHAR(50),
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ Notifications table created or already exists');

    // Create recurring tasks table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS recurring_tasks (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        priority VARCHAR(20) DEFAULT 'medium',
        recurrence_type VARCHAR(20) NOT NULL,
        recurrence_interval INTEGER DEFAULT 1,
        created_by INTEGER REFERENCES users(id) ON DELETE CASCADE,
        group_code VARCHAR(255) NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ Recurring tasks table created or already exists');

    console.log('🎉 Database initialization complete!');
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
}

global.pool = pool;

    // Add error event handler to prevent crashes
    pool.on('error', (err) => {
      if (err.code === '57P01' || err.message.includes('terminating connection')) {
        console.log('🔄 Database connection terminated (Neon compute sleep), will reconnect on next query');
      } else {
        console.error('Unexpected error on idle client:', err);
      }
    });

    // Handle connection events
    pool.on('connect', (client) => {
      console.log('✅ New database client connected');
    });

    pool.on('remove', (client) => {
      console.log('🔌 Database client removed from pool');
    });

    // Test the connection with retry logic
    const testConnectionWithRetry = async (retries = 3) => {
      for (let i = 0; i < retries; i++) {
        try {
          await pool.query('SELECT NOW()');
          console.log('Database connection established');
          return;
        } catch (error) {
          console.error(`Database connection test failed (attempt ${i + 1}):`, error.message);
          if (i === retries - 1) throw error;
          await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds before retry
        }
      }
    };

    module.exports = {
  pool,
  initializeDatabase
};