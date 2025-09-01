// Simple script to add test data for expenses
require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  ...(process.env.DATABASE_URL ? {
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  } : {
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
    ssl: { rejectUnauthorized: false }
  })
});

async function addTestData() {
  try {
    console.log('Adding test data...');
    
    // Check if users exist
    const usersResult = await pool.query('SELECT COUNT(*) FROM users');
    console.log('Users in database:', usersResult.rows[0].count);
    
    // Check if expenses exist
    const expensesResult = await pool.query('SELECT COUNT(*) FROM expenses');
    console.log('Expenses in database:', expensesResult.rows[0].count);
    
    // If no users, create some test users
    if (parseInt(usersResult.rows[0].count) === 0) {
      console.log('Creating test users...');
      await pool.query(`
        INSERT INTO users (name, email, password, group_code) VALUES
        ('John Doe', 'john@test.com', '$2b$10$test', 'TEST123'),
        ('Jane Smith', 'jane@test.com', '$2b$10$test', 'TEST123'),
        ('Bob Wilson', 'bob@test.com', '$2b$10$test', 'TEST123')
      `);
      console.log('Test users created');
    }
    
    // If no expenses, create some test expenses
    if (parseInt(expensesResult.rows[0].count) === 0) {
      console.log('Creating test expenses...');
      const users = await pool.query('SELECT id FROM users LIMIT 3');
      const userIds = users.rows.map(u => u.id);
      
      await pool.query(`
        INSERT INTO expenses (description, amount, category, paid_by, split_with, group_code) VALUES
        ('Grocery Shopping', 85.50, 'food', $1, $2, 'TEST123'),
        ('Electricity Bill', 120.00, 'utilities', $3, $4, 'TEST123'),
        ('Movie Night', 45.00, 'entertainment', $5, $6, 'TEST123')
      `, [
        userIds[0], JSON.stringify([userIds[1], userIds[2]]),
        userIds[1], JSON.stringify([userIds[0], userIds[2]]),
        userIds[2], JSON.stringify([userIds[0], userIds[1]])
      ]);
      console.log('Test expenses created');
    }
    
    console.log('Test data setup complete!');
    
  } catch (error) {
    console.error('Error adding test data:', error);
  } finally {
    await pool.end();
  }
}

addTestData();