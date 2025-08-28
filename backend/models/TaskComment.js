
class TaskComment {
  static async create(commentData) {
    try {
      const { taskId, userId, content, type } = commentData;

      const query = `
        INSERT INTO task_comments (task_id, user_id, content, type, created_at)
        VALUES ($1, $2, $3, $4, NOW())
        RETURNING *
      `;

      const values = [taskId, userId, content, type || 'comment'];
      const result = await global.pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('Error in TaskComment.create:', error);
      throw error;
    }
  }

  static async findByTaskId(taskId) {
    try {
      const query = `
        SELECT tc.*, u.name as user_name
        FROM task_comments tc
        LEFT JOIN users u ON tc.user_id = u.id
        WHERE tc.task_id = $1
        ORDER BY tc.created_at ASC
      `;
      const result = await global.pool.query(query, [taskId]);
      return result.rows;
    } catch (error) {
      console.error('Error in TaskComment.findByTaskId:', error);
      throw error;
    }
  }
}

module.exports = TaskComment;
