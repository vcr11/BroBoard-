
class Settlement {
  static async create(settlementData) {
    try {
      const { fromUserId, toUserId, amount, groupCode, notes } = settlementData;
      
      const query = `
        INSERT INTO settlements (from_user_id, to_user_id, amount, group_code, notes, created_at)
        VALUES ($1, $2, $3, $4, $5, NOW())
        RETURNING *
      `;
      
      const result = await global.pool.query(query, [fromUserId, toUserId, amount, groupCode, notes]);
      return result.rows[0];
    } catch (error) {
      console.error('Error creating settlement:', error);
      throw error;
    }
  }

  static async findByGroupCode(groupCode) {
    try {
      const query = `
        SELECT s.*, 
               from_user.name as from_user_name,
               to_user.name as to_user_name
        FROM settlements s
        LEFT JOIN users from_user ON s.from_user_id = from_user.id
        LEFT JOIN users to_user ON s.to_user_id = to_user.id
        WHERE s.group_code = $1
        ORDER BY s.created_at DESC
      `;
      
      const result = await global.pool.query(query, [groupCode]);
      return result.rows;
    } catch (error) {
      console.error('Error fetching settlements:', error);
      throw error;
    }
  }
}

module.exports = Settlement;
