class Task {
  static async create(taskData) {
    try {
      const { title, description, priority, dueDate, createdBy, assignedTo, status, groupCode } = taskData;

      console.log('📝 Task.create called with data:', {
        title, description, priority, dueDate, createdBy, assignedTo, status, groupCode
      });

      if (!title || !description) {
        throw new Error('Title and description are required');
      }

      const query = `
        INSERT INTO tasks (title, description, priority, due_date, created_by, assigned_to, status, group_code, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
        RETURNING *
      `;

      const values = [
        title, 
        description, 
        priority || 'medium', 
        dueDate || null, 
        createdBy, 
        assignedTo || null, 
        status || 'pending', 
        groupCode
      ];

      console.log('📝 Executing query with values:', values);

      const result = await global.pool.query(query, values);

      if (!result.rows || result.rows.length === 0) {
        throw new Error('No rows returned from insert operation');
      }

      console.log('✅ Task created successfully:', result.rows[0]);
      return result.rows[0];
    } catch (error) {
      console.error('❌ Error in Task.create:', error);
      console.error('Stack trace:', error.stack);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const query = 'SELECT * FROM tasks WHERE id = $1';
      const result = await global.pool.query(query, [id]);
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error in Task.findById:', error);
      throw error;
    }
  }

  static async findByGroupCode(groupCode) {
    try {
      const query = `
        SELECT t.*, 
               u1.name as created_by_name,
               u2.name as assigned_to_name
        FROM tasks t
        LEFT JOIN users u1 ON t.created_by = u1.id
        LEFT JOIN users u2 ON t.assigned_to = u2.id
        WHERE t.group_code = $1
        ORDER BY t.created_at DESC
      `;
      const result = await global.pool.query(query, [groupCode]);
      return result.rows;
    } catch (error) {
      console.error('Error in Task.findByGroupCode:', error);
      throw error;
    }
  }

  static async findByAssignedTo(userId) {
    try {
      const query = `
        SELECT t.*, 
               u1.name as created_by_name
        FROM tasks t
        LEFT JOIN users u1 ON t.created_by = u1.id
        WHERE t.assigned_to = $1
        ORDER BY t.created_at DESC
      `;
      const result = await global.pool.query(query, [userId]);
      return result.rows;
    } catch (error) {
      console.error('Error in Task.findByAssignedTo:', error);
      throw error;
    }
  }

  static async findByCreatedBy(userId) {
    try {
      const query = `
        SELECT t.*, 
               u2.name as assigned_to_name
        FROM tasks t
        LEFT JOIN users u2 ON t.assigned_to = u2.id
        WHERE t.created_by = $1
        ORDER BY t.created_at DESC
      `;
      const result = await global.pool.query(query, [userId]);
      return result.rows;
    } catch (error) {
      console.error('Error in Task.findByCreatedBy:', error);
      throw error;
    }
  }

  static async updateById(id, updates) {
    try {
      const keys = Object.keys(updates);
      const values = Object.values(updates);

      if (keys.length === 0) {
        throw new Error('No updates provided');
      }

      const setClause = keys.map((key, index) => `${key} = $${index + 1}`).join(', ');
      const query = `
        UPDATE tasks 
        SET ${setClause}, updated_at = NOW() 
        WHERE id = $${keys.length + 1}
        RETURNING *
      `;

      const result = await global.pool.query(query, [...values, id]);
      return result.rows[0];
    } catch (error) {
      console.error('Error in Task.updateById:', error);
      throw error;
    }
  }

  static async deleteById(id) {
    try {
      const query = 'DELETE FROM tasks WHERE id = $1 RETURNING *';
      const result = await global.pool.query(query, [id]);
      return result.rows[0];
    } catch (error) {
      console.error('Error in Task.deleteById:', error);
      throw error;
    }
  }

  static async findAll() {
    try {
      const query = `
        SELECT t.*, 
               u1.name as created_by_name,
               u2.name as assigned_to_name
        FROM tasks t
        LEFT JOIN users u1 ON t.created_by = u1.id
        LEFT JOIN users u2 ON t.assigned_to = u2.id
        ORDER BY t.created_at DESC
      `;
      const result = await global.pool.query(query);
      return result.rows;
    } catch (error) {
      console.error('Error in Task.findAll:', error);
      throw error;
    }
  }

  static async updateStatus(id, status) {
    try {
      const query = `
        UPDATE tasks 
        SET status = $1, updated_at = NOW() 
        WHERE id = $2
        RETURNING *
      `;
      const result = await global.pool.query(query, [status, id]);
      return result.rows[0];
    } catch (error) {
      console.error('Error in Task.updateStatus:', error);
      throw error;
    }
  }

  static async assignTask(id, userId) {
    try {
      const query = `
        UPDATE tasks 
        SET assigned_to = $1, updated_at = NOW() 
        WHERE id = $2
        RETURNING *
      `;
      const result = await global.pool.query(query, [userId, id]);
      return result.rows[0];
    } catch (error) {
      console.error('Error in Task.assignTask:', error);
      throw error;
    }
  }
}

module.exports = Task;