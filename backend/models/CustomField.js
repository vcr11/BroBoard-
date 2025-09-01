class CustomField {
  static async create(fieldData) {
    try {
      const {
        groupCode,
        name,
        fieldType,
        options,
        isRequired = false,
        defaultValue,
        showInCard = true,
        isFilterable = true,
        fieldOrder = 0,
        createdBy
      } = fieldData;

      const query = `
        INSERT INTO custom_fields (
          group_code, name, field_type, options, is_required, 
          default_value, show_in_card, is_filterable, field_order, created_by
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *
      `;

      const values = [
        groupCode, name, fieldType, 
        options ? JSON.stringify(options) : null,
        isRequired, defaultValue, showInCard, isFilterable, fieldOrder, createdBy
      ];

      const result = await global.queryWithRetry(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('Error in CustomField.create:', error);
      throw error;
    }
  }

  static async findByGroupCode(groupCode) {
    try {
      const query = `
        SELECT cf.*, u.name as created_by_name
        FROM custom_fields cf
        LEFT JOIN users u ON cf.created_by = u.id
        WHERE cf.group_code = $1
        ORDER BY cf.field_order ASC, cf.created_at ASC
      `;
      const result = await global.queryWithRetry(query, [groupCode]);
      return result.rows.map(row => ({
        ...row,
        options: row.options ? JSON.parse(row.options) : null
      }));
    } catch (error) {
      console.error('Error in CustomField.findByGroupCode:', error);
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

      // Handle options serialization
      if (updates.options) {
        const optionsIndex = keys.indexOf('options');
        values[optionsIndex] = JSON.stringify(updates.options);
      }

      const setClause = keys.map((key, index) => `${key} = $${index + 1}`).join(', ');
      const query = `
        UPDATE custom_fields
        SET ${setClause}, updated_at = NOW()
        WHERE id = $${keys.length + 1}
        RETURNING *
      `;

      const result = await global.queryWithRetry(query, [...values, id]);
      const row = result.rows[0];
      return {
        ...row,
        options: row.options ? JSON.parse(row.options) : null
      };
    } catch (error) {
      console.error('Error in CustomField.updateById:', error);
      throw error;
    }
  }

  static async deleteById(id) {
    try {
      const query = 'DELETE FROM custom_fields WHERE id = $1 RETURNING *';
      const result = await global.queryWithRetry(query, [id]);
      return result.rows[0];
    } catch (error) {
      console.error('Error in CustomField.deleteById:', error);
      throw error;
    }
  }

  static async setTaskFieldValue(taskId, customFieldId, value) {
    try {
      const query = `
        INSERT INTO task_custom_field_values (task_id, custom_field_id, value)
        VALUES ($1, $2, $3)
        ON CONFLICT (task_id, custom_field_id)
        DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
        RETURNING *
      `;
      const result = await global.queryWithRetry(query, [taskId, customFieldId, value]);
      return result.rows[0];
    } catch (error) {
      console.error('Error in CustomField.setTaskFieldValue:', error);
      throw error;
    }
  }

  static async getTaskFieldValues(taskId) {
    try {
      const query = `
        SELECT tcfv.*, cf.name, cf.field_type, cf.options
        FROM task_custom_field_values tcfv
        JOIN custom_fields cf ON tcfv.custom_field_id = cf.id
        WHERE tcfv.task_id = $1
      `;
      const result = await global.queryWithRetry(query, [taskId]);
      return result.rows.map(row => ({
        ...row,
        options: row.options ? JSON.parse(row.options) : null
      }));
    } catch (error) {
      console.error('Error in CustomField.getTaskFieldValues:', error);
      throw error;
    }
  }
}

module.exports = CustomField;