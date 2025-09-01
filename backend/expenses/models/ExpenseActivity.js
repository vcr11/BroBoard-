const db = require('../config/database');

class ExpenseActivity {
  static async create(activityData) {
    const { groupId, userId, activityType, entityType, entityId, description } = activityData;
    const query = `
      INSERT INTO expense_activities (group_id, user_id, activity_type, entity_type, entity_id, description, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, NOW())
      RETURNING *
    `;
    const result = await db.query(query, [groupId, userId, activityType, entityType, entityId, description]);
    return result.rows[0];
  }

  static async findByGroupId(groupId, limit = 50) {
    const query = `
      SELECT ea.*, u.name as user_name
      FROM expense_activities ea
      JOIN users u ON ea.user_id = u.id
      WHERE ea.group_id = $1
      ORDER BY ea.created_at DESC
      LIMIT $2
    `;
    const result = await db.query(query, [groupId, limit]);
    return result.rows;
  }
}

module.exports = ExpenseActivity;