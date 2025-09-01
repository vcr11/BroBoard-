const db = require('../config/database');

class ExpenseParticipant {
  static async create(participantData) {
    const { expenseId, userId, shareType, shareValue, finalShareAmount } = participantData;
    const query = `
      INSERT INTO expense_participants (expense_id, user_id, share_type, share_value, final_share_amount)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    const result = await db.query(query, [expenseId, userId, shareType, shareValue, finalShareAmount]);
    return result.rows[0];
  }

  static async findByExpenseId(expenseId) {
    const query = `
      SELECT ep.*, u.name as user_name
      FROM expense_participants ep
      JOIN users u ON ep.user_id = u.id
      WHERE ep.expense_id = $1
    `;
    const result = await db.query(query, [expenseId]);
    return result.rows;
  }
}

module.exports = ExpenseParticipant;