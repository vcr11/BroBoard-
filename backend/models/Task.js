class Task {
  static async create(taskData) {
    try {
      const {
        title,
        description,
        assignedTo,
        createdBy,
        priority = 'medium',
        status = 'todo',
        dueDate,
        dueTime,
        dueWindowStart,
        dueWindowEnd,
        groupCode,
        category = 'general',
        recurrenceType = 'one_time',
        recurrenceConfig,
        parentTemplateId,
        recurrenceInstanceDate,
        autoAssigned = false,
        customFieldValues = []
      } = taskData;

      console.log('📝 Task.create called with data:', taskData);

      if (!title || !createdBy || !groupCode) {
        throw new Error('Title, createdBy, and groupCode are required');
      }

      const query = `
        INSERT INTO tasks (
          title, description, assigned_to, created_by, priority, status, due_date, 
          due_time, due_window_start, due_window_end, group_code, 
          recurrence_type, recurrence_config, parent_template_id, 
          recurrence_instance_date, auto_assigned, created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, NOW(), NOW())
        RETURNING *
      `;

      const values = [
        title,
        description || null,
        assignedTo || null,
        createdBy,
        priority,
        status,
        dueDate || null,
        dueTime || null,
        dueWindowStart || null,
        dueWindowEnd || null,
        groupCode,
        recurrenceType,
        recurrenceConfig ? JSON.stringify(recurrenceConfig) : null,
        parentTemplateId || null,
        recurrenceInstanceDate || null,
        autoAssigned
      ];

      console.log('🔍 Executing query with values:', values);

      const result = await global.queryWithRetry(query, values);
      const task = result.rows[0];
      
      // Set custom field values if provided
      if (customFieldValues.length > 0) {
        const CustomField = require('./CustomField');
        for (const fieldValue of customFieldValues) {
          await CustomField.setTaskFieldValue(task.id, fieldValue.customFieldId, fieldValue.value);
        }
      }
      
      console.log('✅ Task created successfully:', task);
      return task;
    } catch (error) {
      console.error('❌ Error in Task.create:', error);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const query = `
        SELECT t.*,
               u1.name as created_by_name,
               u2.name as assigned_to_name,
               tt.name as template_name
        FROM tasks t
        LEFT JOIN users u1 ON t.created_by = u1.id
        LEFT JOIN users u2 ON t.assigned_to = u2.id
        LEFT JOIN task_templates tt ON t.parent_template_id = tt.id
        WHERE t.id = $1
      `;
      const result = await global.queryWithRetry(query, [id]);
      
      if (result.rows.length === 0) return null;
      
      const task = {
        ...result.rows[0],
        recurrence_config: result.rows[0].recurrence_config ? 
          JSON.parse(result.rows[0].recurrence_config) : null
      };
      
      // Get custom field values
      const CustomField = require('./CustomField');
      task.customFieldValues = await CustomField.getTaskFieldValues(task.id);
      
      return task;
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
               u2.name as assigned_to_name,
               tt.name as template_name
        FROM tasks t
        LEFT JOIN users u1 ON t.created_by = u1.id
        LEFT JOIN users u2 ON t.assigned_to = u2.id
        LEFT JOIN task_templates tt ON t.parent_template_id = tt.id
        WHERE t.group_code = $1
        ORDER BY t.created_at DESC
      `;
      const result = await global.queryWithRetry(query, [groupCode]);
      
      // Parse JSON fields and get custom field values
      const tasks = [];
      for (const row of result.rows) {
        const task = {
          ...row,
          recurrence_config: row.recurrence_config ? JSON.parse(row.recurrence_config) : null
        };
        
        // Get custom field values
        const CustomField = require('./CustomField');
        task.customFieldValues = await CustomField.getTaskFieldValues(task.id);
        
        tasks.push(task);
      }
      
      return tasks;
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
      const result = await global.queryWithRetry(query, [userId]);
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
      const result = await global.queryWithRetry(query, [userId]);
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

      const result = await global.queryWithRetry(query, [...values, id]);
      return result.rows[0];
    } catch (error) {
      console.error('Error in Task.updateById:', error);
      throw error;
    }
  }

  static async deleteById(id) {
    try {
      const query = 'DELETE FROM tasks WHERE id = $1 RETURNING *';
      const result = await global.queryWithRetry(query, [id]);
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
      const result = await global.queryWithRetry(query);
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
        SET status = $1::varchar, 
            updated_at = NOW(),
            completed_at = CASE WHEN $1::varchar = 'done' THEN NOW() ELSE completed_at END
        WHERE id = $2::integer
        RETURNING *
      `;
      const result = await global.queryWithRetry(query, [status, parseInt(id)]);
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
      const result = await global.queryWithRetry(query, [userId, id]);
      return result.rows[0];
    } catch (error) {
      console.error('Error in Task.assignTask:', error);
      throw error;
    }
  }
}

module.exports = Task;