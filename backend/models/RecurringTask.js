
class RecurringTask {
  static async create(taskData) {
    try {
      const { title, description, priority, recurrenceType, recurrenceInterval, createdBy, groupCode, isActive } = taskData;

      const query = `
        INSERT INTO recurring_tasks (title, description, priority, recurrence_type, recurrence_interval, created_by, group_code, is_active, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
        RETURNING *
      `;

      const values = [
        title, 
        description, 
        priority || 'medium', 
        recurrenceType, // daily, weekly, monthly
        recurrenceInterval || 1, // every X days/weeks/months
        createdBy, 
        groupCode,
        isActive !== undefined ? isActive : true
      ];

      const result = await global.pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('Error in RecurringTask.create:', error);
      throw error;
    }
  }

  static async findByGroupCode(groupCode) {
    try {
      const query = `
        SELECT rt.*, u.name as created_by_name
        FROM recurring_tasks rt
        LEFT JOIN users u ON rt.created_by = u.id
        WHERE rt.group_code = $1 AND rt.is_active = true
        ORDER BY rt.created_at DESC
      `;
      const result = await global.pool.query(query, [groupCode]);
      return result.rows;
    } catch (error) {
      console.error('Error in RecurringTask.findByGroupCode:', error);
      throw error;
    }
  }

  static async generateTasksForPeriod(recurringTask, startDate, endDate) {
    try {
      const tasks = [];
      let currentDate = new Date(startDate);
      
      while (currentDate <= endDate) {
        const task = await Task.create({
          title: recurringTask.title,
          description: recurringTask.description,
          priority: recurringTask.priority,
          dueDate: currentDate.toISOString().split('T')[0],
          createdBy: recurringTask.created_by,
          groupCode: recurringTask.group_code,
          status: 'pending',
          recurringTaskId: recurringTask.id
        });
        
        tasks.push(task);
        
        // Calculate next occurrence
        if (recurringTask.recurrence_type === 'daily') {
          currentDate.setDate(currentDate.getDate() + recurringTask.recurrence_interval);
        } else if (recurringTask.recurrence_type === 'weekly') {
          currentDate.setDate(currentDate.getDate() + (7 * recurringTask.recurrence_interval));
        } else if (recurringTask.recurrence_type === 'monthly') {
          currentDate.setMonth(currentDate.getMonth() + recurringTask.recurrence_interval);
        }
      }
      
      return tasks;
    } catch (error) {
      console.error('Error generating recurring tasks:', error);
      throw error;
    }
  }
}

module.exports = RecurringTask;
