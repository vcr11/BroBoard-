class Availability {
  static async create(availabilityData) {
    try {
      const { userId, weekKey, availability, groupCode } = availabilityData;

      const query = `
        INSERT INTO availability (user_id, week_key, availability, group_code, created_at, updated_at)
        VALUES ($1, $2, $3, $4, NOW(), NOW())
        RETURNING *
      `;

      const result = await global.pool.query(query, [
        userId, weekKey, JSON.stringify(availability), groupCode
      ]);

      const row = result.rows[0];
      if (row.availability) {
        row.availability = JSON.parse(row.availability);
      }

      return row;
    } catch (error) {
      console.error('Error in Availability.create:', error);
      throw error;
    }
  }

  static async findByUserAndWeek(userId, weekKey) {
    try {
      const query = 'SELECT * FROM availability WHERE user_id = $1 AND week_key = $2';
      const result = await global.pool.query(query, [userId, weekKey]);

      const row = result.rows[0];
      if (row && row.availability) {
        row.availability = JSON.parse(row.availability);
      }

      return row || null;
    } catch (error) {
      console.error('Error in Availability.findByUserAndWeek:', error);
      throw error;
    }
  }

  static async findByGroupAndWeek(groupCode, weekKey) {
    try {
      const query = `
        SELECT a.*, u.name as user_name, u.email as user_email
        FROM availability a
        JOIN users u ON a.user_id = u.id
        WHERE a.group_code = $1 AND a.week_key = $2
        ORDER BY u.name
      `;
      const result = await global.pool.query(query, [groupCode, weekKey]);

      return result.rows.map(row => {
        if (row.availability) {
          row.availability = JSON.parse(row.availability);
        }
        return row;
      });
    } catch (error) {
      console.error('Error in Availability.findByGroupAndWeek:', error);
      throw error;
    }
  }

  static async updateByUserAndWeek(userId, weekKey, updates) {
    try {
      const keys = Object.keys(updates);
      const values = Object.values(updates);

      if (keys.length === 0) {
        throw new Error('No updates provided');
      }

      // Handle JSON stringification for availability field
      const processedValues = values.map((value, index) => {
        if (keys[index] === 'availability' && typeof value === 'object') {
          return JSON.stringify(value);
        }
        return value;
      });

      const setClause = keys.map((key, index) => `${key} = $${index + 1}`).join(', ');
      const query = `
        UPDATE availability 
        SET ${setClause}, updated_at = NOW() 
        WHERE user_id = $${keys.length + 1} AND week_key = $${keys.length + 2}
        RETURNING *
      `;

      const result = await global.pool.query(query, [...processedValues, userId, weekKey]);

      const row = result.rows[0];
      if (row && row.availability) {
        row.availability = JSON.parse(row.availability);
      }

      return row;
    } catch (error) {
      console.error('Error in Availability.updateByUserAndWeek:', error);
      throw error;
    }
  }

  static async deleteByUserAndWeek(userId, weekKey) {
    try {
      const query = 'DELETE FROM availability WHERE user_id = $1 AND week_key = $2 RETURNING *';
      const result = await global.pool.query(query, [userId, weekKey]);
      return result.rows[0];
    } catch (error) {
      console.error('Error in Availability.deleteByUserAndWeek:', error);
      throw error;
    }
  }

  static async findByUserId(userId) {
    try {
      const query = 'SELECT * FROM availability WHERE user_id = $1 ORDER BY week_key DESC';
      const result = await global.pool.query(query, [userId]);

      return result.rows.map(row => {
        if (row.availability) {
          row.availability = JSON.parse(row.availability);
        }
        return row;
      });
    } catch (error) {
      console.error('Error in Availability.findByUserId:', error);
      throw error;
    }
  }

  static async createOrUpdate(userId, availabilityData) {
    try {
      console.log('🔄 Creating/updating availability for user:', userId);
      console.log('📋 Availability data:', availabilityData);

      // Check if availability exists for this user
      const existing = await this.findByUserId(userId);

      if (existing) {
        console.log('📝 Updating existing availability');
        // Update existing availability
        const query = `
          UPDATE availability 
          SET availability_data = $1, updated_at = NOW()
          WHERE user_id = $2
          RETURNING *
        `;
        const result = await global.pool.query(query, [JSON.stringify(availabilityData), userId]);
        console.log('✅ Availability updated successfully');
        return result.rows[0];
      } else {
        console.log('➕ Creating new availability');
        // Create new availability
        const query = `
          INSERT INTO availability (user_id, availability_data, created_at, updated_at)
          VALUES ($1, $2, NOW(), NOW())
          RETURNING *
        `;
        const result = await global.pool.query(query, [userId, JSON.stringify(availabilityData)]);
        console.log('✅ Availability created successfully');
        return result.rows[0];
      }
    } catch (error) {
      console.error('❌ Error in createOrUpdate:', error);
      throw error;
    }
  }
}

module.exports = Availability;