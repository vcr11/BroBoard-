const db = require('../config/database');

class UserBalance {
  static async upsert(balanceData) {
    const { groupId, userId, netAmount } = balanceData;
    const query = `
      INSERT INTO user_balances (group_id, user_id, net_amount, updated_at)
      VALUES ($1, $2, $3, NOW())
      ON CONFLICT (group_id, user_id)
      DO UPDATE SET net_amount = $3, updated_at = NOW()
      RETURNING *
    `;
    const result = await db.query(query, [groupId, userId, netAmount]);
    return result.rows[0];
  }

  static async findByGroupId(groupId) {
    const query = `
      SELECT ub.*, u.name as user_name
      FROM user_balances ub
      JOIN users u ON ub.user_id = u.id
      WHERE ub.group_id = $1
      ORDER BY ub.net_amount DESC
    `;
    const result = await db.query(query, [groupId]);
    return result.rows;
  }
}

module.exports = UserBalance;