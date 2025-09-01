// Debug script to check balance calculation
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function debugBalances() {
  try {
    console.log('🔍 Debugging Balance Calculation...\n');
    
    // Get all users
    const usersResult = await pool.query('SELECT id, name, group_code FROM users ORDER BY id');
    console.log('👥 Users in database:');
    usersResult.rows.forEach(user => {
      console.log(`  ID: ${user.id}, Name: ${user.name}, Group: ${user.group_code}`);
    });
    
    // Get all expenses
    const expensesResult = await pool.query(`
      SELECT e.*, u.name as payer_name 
      FROM expenses e 
      LEFT JOIN users u ON e.paid_by = u.id 
      ORDER BY e.created_at DESC
    `);
    console.log('\n💰 Expenses in database:');
    expensesResult.rows.forEach(expense => {
      console.log(`  ID: ${expense.id}, Amount: $${expense.amount}, Paid by: ${expense.payer_name} (ID: ${expense.paid_by})`);
      console.log(`    Split with: ${expense.split_with}`);
    });
    
    // Test balance calculation for a specific group
    if (usersResult.rows.length > 0) {
      const testGroupCode = usersResult.rows[0].group_code;
      console.log(`\n🧮 Testing balance calculation for group: ${testGroupCode}`);
      
      // Import the Expense model
      const Expense = require('./backend/expenses/models/Expense');
      const balances = await Expense.getGroupBalances(testGroupCode);
      
      console.log('\n📊 Calculated balances:');
      Object.entries(balances).forEach(([userId, balance]) => {
        console.log(`  User ID: ${userId}`);
        console.log(`    Name: ${balance.name}`);
        console.log(`    Total Paid: $${balance.totalPaid.toFixed(2)}`);
        console.log(`    Total Owes: $${balance.totalOwes.toFixed(2)}`);
        console.log(`    Net Balance: $${balance.netBalance.toFixed(2)}`);
        console.log('');
      });
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

debugBalances();