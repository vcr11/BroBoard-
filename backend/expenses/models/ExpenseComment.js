
class ExpenseComment {
  static async create(commentData) {
    try {
      const { expenseId, userId, comment } = commentData;
      
      const query = `
        INSERT INTO expense_comments (expense_id, user_id, content, created_at)
        VALUES ($1, $2, $3, NOW())
        RETURNING *
      `;
      
      const result = await global.pool.query(query, [expenseId, userId, comment]);
      return result.rows[0];
    } catch (error) {
      console.error('Error creating expense comment:', error);
      throw error;
    }
  }

  static async findByExpenseId(expenseId) {
    try {
      const query = `
        SELECT ec.*, u.name as user_name
        FROM expense_comments ec
        LEFT JOIN users u ON ec.user_id = u.id
        WHERE ec.expense_id = $1
        ORDER BY ec.created_at ASC
      `;
      
      const result = await global.pool.query(query, [expenseId]);
      return result.rows;
    } catch (error) {
      console.error('Error fetching expense comments:', error);
      throw error;
    }
  }
}

module.exports = ExpenseComment;
