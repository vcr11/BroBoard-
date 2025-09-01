const db = require('../config/database');

class ExpensePayer {
  static async create(payerData) {
    const { expenseId, userId, amountPaid } = payerData;
    const query = `
      INSERT INTO expense_payers (expense_id, user_id, amount_paid)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    const result = await db.query(query, [expenseId, userId, amountPaid]);
    return result.rows[0];
  }

  static async findByExpenseId(expenseId) {
    const query = `
      SELECT ep.*, u.name as user_name
      FROM expense_payers ep
      JOIN users u ON ep.user_id = u.id
      WHERE ep.expense_id = $1
    `;
    const result = await db.query(query, [expenseId]);
    return result.rows;
  }
}

module.exports = ExpensePayer;