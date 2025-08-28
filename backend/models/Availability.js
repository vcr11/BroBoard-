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
      const query = 'SELECT * FROM availability WHERE user_id = $1 ORDER BY created_at DESC';
      const result = await global.pool.query(query, [userId]);

      return result.rows.map(row => {
        // Handle both availability_data (JSONB) and availability (text) columns
        if (row.availability_data) {
          if (typeof row.availability_data === 'string') {
            row.availability_data = JSON.parse(row.availability_data);
          }
        } else if (row.availability && typeof row.availability === 'string') {
          row.availability_data = JSON.parse(row.availability);
        }
        return row;
      });
    } catch (error) {
      console.error('Error in Availability.findByUserId:', error);
      throw error;
    }
  }

  // Create or update availability
  static async createOrUpdate(userId, availabilityData) {
    try {
      console.log('📅 Creating/updating availability for user:', userId);
      console.log('📋 Availability data:', availabilityData);

      if (!global.pool) {
        throw new Error('Database pool not initialized');
      }

      // Generate a default week key (current week) 
      const getCurrentWeek = require('../utils/weekKey');
      const defaultWeekKey = getCurrentWeek();

      // Check if user already has availability data
      const existingQuery = 'SELECT * FROM availability WHERE user_id = $1';
      const existingResult = await global.pool.query(existingQuery, [userId]);

      if (existingResult.rows.length > 0) {
        // Update existing record
        console.log('🔄 Updating existing availability record');
        const updateQuery = `
          UPDATE availability 
          SET availability_data = $1, week_key = $2, updated_at = NOW()
          WHERE user_id = $3
          RETURNING *
        `;
        const result = await global.pool.query(updateQuery, [JSON.stringify(availabilityData), defaultWeekKey, userId]);
        console.log('✅ Availability updated successfully');
        return result.rows[0];
      } else {
        // Create new record - provide default value for day column
        console.log('➕ Creating new availability record');
        const insertQuery = `
          INSERT INTO availability (user_id, availability_data, week_key, day, created_at, updated_at)
          VALUES ($1, $2, $3, $4, NOW(), NOW())
          RETURNING *
        `;
        const result = await global.pool.query(insertQuery, [userId, JSON.stringify(availabilityData), defaultWeekKey, 'weekly']);
        console.log('✅ Availability created successfully');
        return result.rows[0];
      }
    } catch (error) {
      console.error('❌ Create or update availability error:', error);
      console.error('Stack trace:', error.stack);
      throw error;
    }
  }
}

module.exports = Availability;