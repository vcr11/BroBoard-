class TaskTemplate {
  static async create(templateData) {
    try {
      const {
        name,
        description,
        groupCode,
        scope = 'personal',
        visibility = 'everyone',
        defaultTitle,
        defaultDescription,
        defaultPriority = 'medium',
        defaultDueTime,
        defaultDueWindowStart,
        defaultDueWindowEnd,
        recurrenceType = 'one_time',
        recurrenceConfig,
        autoAssign = true,
        createdBy,
        customFields = []
      } = templateData;

      const query = `
        INSERT INTO task_templates (
          name, description, group_code, scope, visibility,
          default_title, default_description, default_priority,
          default_due_time, default_due_window_start, default_due_window_end,
          recurrence_type, recurrence_config, auto_assign, created_by
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        RETURNING *
      `;

      const values = [
        name, description, groupCode, scope, visibility,
        defaultTitle, defaultDescription, defaultPriority,
        defaultDueTime, defaultDueWindowStart, defaultDueWindowEnd,
        recurrenceType, 
        recurrenceConfig ? JSON.stringify(recurrenceConfig) : null,
        autoAssign, createdBy
      ];

      const result = await global.queryWithRetry(query, values);
      const template = result.rows[0];

      // Add custom fields if provided
      if (customFields.length > 0) {
        await this.setTemplateCustomFields(template.id, customFields);
      }

      return template;
    } catch (error) {
      console.error('Error in TaskTemplate.create:', error);
      throw error;
    }
  }

  static async findByGroupCode(groupCode, scope = null) {
    try {
      let query = `
        SELECT tt.*, u.name as created_by_name,
               COUNT(tcf.id) as custom_fields_count
        FROM task_templates tt
        LEFT JOIN users u ON tt.created_by = u.id
        LEFT JOIN template_custom_fields tcf ON tt.id = tcf.template_id
        WHERE tt.group_code = $1
      `;
      const values = [groupCode];

      if (scope) {
        query += ` AND tt.scope = $2`;
        values.push(scope);
      }

      query += `
        GROUP BY tt.id, u.name
        ORDER BY tt.created_at DESC
      `;

      const result = await global.queryWithRetry(query, values);
      return result.rows.map(row => ({
        ...row,
        recurrence_config: row.recurrence_config ? JSON.parse(row.recurrence_config) : null
      }));
    } catch (error) {
      console.error('Error in TaskTemplate.findByGroupCode:', error);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const query = `
        SELECT tt.*, u.name as created_by_name
        FROM task_templates tt
        LEFT JOIN users u ON tt.created_by = u.id
        WHERE tt.id = $1
      `;
      const result = await global.queryWithRetry(query, [id]);
      
      if (result.rows.length === 0) return null;

      const template = {
        ...result.rows[0],
        recurrence_config: result.rows[0].recurrence_config ? 
          JSON.parse(result.rows[0].recurrence_config) : null
      };

      // Get custom fields
      template.customFields = await this.getTemplateCustomFields(id);

      return template;
    } catch (error) {
      console.error('Error in TaskTemplate.findById:', error);
      throw error;
    }
  }

  static async setTemplateCustomFields(templateId, customFields) {
    try {
      // Delete existing custom fields for this template
      await global.queryWithRetry(
        'DELETE FROM template_custom_fields WHERE template_id = $1',
        [templateId]
      );

      // Insert new custom fields
      if (customFields.length > 0) {
        const insertQuery = `
          INSERT INTO template_custom_fields (template_id, custom_field_id, default_value, is_required)
          VALUES ${customFields.map((_, i) => `($1, $${i * 3 + 2}, $${i * 3 + 3}, $${i * 3 + 4})`).join(', ')}
        `;

        const values = [templateId];
        customFields.forEach(cf => {
          values.push(cf.customFieldId, cf.defaultValue || null, cf.isRequired || false);
        });

        await global.queryWithRetry(insertQuery, values);
      }
    } catch (error) {
      console.error('Error in TaskTemplate.setTemplateCustomFields:', error);
      throw error;
    }
  }

  static async getTemplateCustomFields(templateId) {
    try {
      const query = `
        SELECT tcf.*, cf.name, cf.field_type, cf.options
        FROM template_custom_fields tcf
        JOIN custom_fields cf ON tcf.custom_field_id = cf.id
        WHERE tcf.template_id = $1
        ORDER BY cf.field_order ASC
      `;
      const result = await global.queryWithRetry(query, [templateId]);
      return result.rows.map(row => ({
        ...row,
        options: row.options ? JSON.parse(row.options) : null
      }));
    } catch (error) {
      console.error('Error in TaskTemplate.getTemplateCustomFields:', error);
      throw error;
    }
  }

  static async generateRecurringTasks(templateId, startDate, endDate) {
    try {
      const template = await this.findById(templateId);
      if (!template) throw new Error('Template not found');

      const tasks = [];
      const instances = this.calculateRecurrenceInstances(
        template.recurrence_type,
        template.recurrence_config,
        startDate,
        endDate
      );

      for (const instanceDate of instances) {
        // Check if instance already exists
        const existingQuery = `
          SELECT id FROM recurring_task_instances 
          WHERE template_id = $1 AND instance_date = $2
        `;
        const existing = await global.queryWithRetry(existingQuery, [templateId, instanceDate]);
        
        if (existing.rows.length === 0) {
          // Create task
          const Task = require('./Task');
          const taskData = {
            title: template.default_title,
            description: template.default_description,
            priority: template.default_priority,
            dueDate: instanceDate,
            dueTime: template.default_due_time,
            dueWindowStart: template.default_due_window_start,
            dueWindowEnd: template.default_due_window_end,
            createdBy: template.created_by,
            groupCode: template.group_code,
            parentTemplateId: templateId,
            recurrenceInstanceDate: instanceDate,
            autoAssigned: template.auto_assign
          };

          const task = await Task.create(taskData);
          
          // Record instance
          await global.queryWithRetry(`
            INSERT INTO recurring_task_instances (template_id, task_id, instance_date)
            VALUES ($1, $2, $3)
          `, [templateId, task.id, instanceDate]);

          tasks.push(task);
        }
      }

      return tasks;
    } catch (error) {
      console.error('Error in TaskTemplate.generateRecurringTasks:', error);
      throw error;
    }
  }

  static calculateRecurrenceInstances(recurrenceType, config, startDate, endDate) {
    const instances = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    let current = new Date(start);

    switch (recurrenceType) {
      case 'weekly':
        const weeklyDays = config?.days || [1]; // Default to Monday
        while (current <= end) {
          const dayOfWeek = current.getDay();
          if (weeklyDays.includes(dayOfWeek)) {
            instances.push(current.toISOString().split('T')[0]);
          }
          current.setDate(current.getDate() + 1);
        }
        break;

      case 'biweekly':
        const biweeklyDays = config?.days || [1];
        const anchorWeek = config?.anchorWeek || 0;
        let weekCount = 0;
        while (current <= end) {
          const dayOfWeek = current.getDay();
          if (biweeklyDays.includes(dayOfWeek) && weekCount % 2 === anchorWeek) {
            instances.push(current.toISOString().split('T')[0]);
          }
          if (dayOfWeek === 0) weekCount++; // New week on Sunday
          current.setDate(current.getDate() + 1);
        }
        break;

      case 'monthly':
        if (config?.byDate) {
          const targetDate = config.date;
          while (current <= end) {
            if (current.getDate() === targetDate) {
              instances.push(current.toISOString().split('T')[0]);
            }
            current.setDate(current.getDate() + 1);
          }
        } else if (config?.byWeekday) {
          // e.g., "1st Monday", "Last Friday"
          const { occurrence, dayOfWeek } = config.weekdayPattern;
          while (current <= end) {
            if (this.matchesWeekdayPattern(current, occurrence, dayOfWeek)) {
              instances.push(current.toISOString().split('T')[0]);
            }
            current.setDate(current.getDate() + 1);
          }
        }
        break;

      case 'advanced':
        // Handle cron-like patterns
        instances.push(...this.calculateAdvancedRecurrence(config, start, end));
        break;

      default:
        // one_time
        instances.push(start.toISOString().split('T')[0]);
    }

    return instances;
  }

  static matchesWeekdayPattern(date, occurrence, dayOfWeek) {
    if (date.getDay() !== dayOfWeek) return false;

    const month = date.getMonth();
    const year = date.getFullYear();
    
    if (occurrence === 'last') {
      // Check if this is the last occurrence of this weekday in the month
      const nextWeek = new Date(date);
      nextWeek.setDate(date.getDate() + 7);
      return nextWeek.getMonth() !== month;
    } else {
      // Check if this is the nth occurrence (1st, 2nd, 3rd, 4th)
      const firstOfMonth = new Date(year, month, 1);
      const firstOccurrence = new Date(firstOfMonth);
      const daysToAdd = (dayOfWeek - firstOfMonth.getDay() + 7) % 7;
      firstOccurrence.setDate(1 + daysToAdd);
      
      const targetDate = new Date(firstOccurrence);
      targetDate.setDate(firstOccurrence.getDate() + (occurrence - 1) * 7);
      
      return targetDate.getTime() === date.getTime();
    }
  }

  static calculateAdvancedRecurrence(config, startDate, endDate) {
    // Simplified cron-like implementation
    const instances = [];
    // This would need a proper cron parser for full functionality
    // For now, return empty array
    return instances;
  }

  static async updateById(id, updates) {
    try {
      const keys = Object.keys(updates);
      const values = Object.values(updates);

      if (keys.length === 0) {
        throw new Error('No updates provided');
      }

      // Handle recurrence_config serialization
      if (updates.recurrence_config) {
        const configIndex = keys.indexOf('recurrence_config');
        values[configIndex] = JSON.stringify(updates.recurrence_config);
      }

      const setClause = keys.map((key, index) => `${key} = $${index + 1}`).join(', ');
      const query = `
        UPDATE task_templates
        SET ${setClause}, updated_at = NOW()
        WHERE id = $${keys.length + 1}
        RETURNING *
      `;

      const result = await global.queryWithRetry(query, [...values, id]);
      const row = result.rows[0];
      return {
        ...row,
        recurrence_config: row.recurrence_config ? JSON.parse(row.recurrence_config) : null
      };
    } catch (error) {
      console.error('Error in TaskTemplate.updateById:', error);
      throw error;
    }
  }

  static async deleteById(id) {
    try {
      const query = 'DELETE FROM task_templates WHERE id = $1 RETURNING *';
      const result = await global.queryWithRetry(query, [id]);
      return result.rows[0];
    } catch (error) {
      console.error('Error in TaskTemplate.deleteById:', error);
      throw error;
    }
  }
}

module.exports = TaskTemplate;