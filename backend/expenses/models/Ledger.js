const db = require('../config/database');

class Ledger {
  static async create(ledgerData) {
    const { groupId, expenseId, userId, direction, amount, currency = 'USD', kind = 'expense' } = ledgerData;
    const query = `
      INSERT INTO ledger (group_id, expense_id, user_id, direction, amount, currency, kind, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
      RETURNING *
    `;
    const result = await db.query(query, [groupId, expenseId, userId, direction, amount, currency, kind]);
    return result.rows[0];
  }

  static async findByGroupId(groupId) {
    const query = `
      SELECT l.*, u.name as user_name
      FROM ledger l
      JOIN users u ON l.user_id = u.id
      WHERE l.group_id = $1
      ORDER BY l.created_at DESC
    `;
    const result = await db.query(query, [groupId]);
    return result.rows;
  }
}

module.exports = Ledger;