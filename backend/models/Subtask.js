
class Subtask {
  static async create(subtaskData) {
    try {
      const { title, description, parentTaskId, assignedTo, status } = subtaskData;

      const query = `
        INSERT INTO subtasks (title, description, parent_task_id, assigned_to, status, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
        RETURNING *
      `;

      const values = [title, description, parentTaskId, assignedTo || null, status || 'pending'];
      const result = await global.pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('Error in Subtask.create:', error);
      throw error;
    }
  }

  static async findByTaskId(taskId) {
    try {
      const query = `
        SELECT s.*, u.name as assigned_to_name
        FROM subtasks s
        LEFT JOIN users u ON s.assigned_to = u.id
        WHERE s.parent_task_id = $1
        ORDER BY s.created_at ASC
      `;
      const result = await global.pool.query(query, [taskId]);
      return result.rows;
    } catch (error) {
      console.error('Error in Subtask.findByTaskId:', error);
      throw error;
    }
  }

  static async updateStatus(id, status) {
    try {
      const query = `
        UPDATE subtasks 
        SET status = $1, updated_at = NOW() 
        WHERE id = $2
        RETURNING *
      `;
      const result = await global.pool.query(query, [status, id]);
      return result.rows[0];
    } catch (error) {
      console.error('Error in Subtask.updateStatus:', error);
      throw error;
    }
  }
}

module.exports = Subtask;
