
const bcrypt = require('bcryptjs');

const bcrypt = require('bcryptjs');

class User {
  static async findByEmail(email) {
    try {
      const query = 'SELECT * FROM users WHERE email = $1';
      const result = await global.pool.query(query, [email]);
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error in findByEmail:', error);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const query = 'SELECT * FROM users WHERE id = $1';
      const result = await global.pool.query(query, [id]);
      const user = result.rows[0] || null;
      
      // Add _id field for compatibility with auth routes
      if (user && user.id) {
        user._id = user.id;
      }
      
      return user;
    } catch (error) {
      console.error('Error in findById:', error);
      throw error;
    }
  }

  static async create(userData) {
    try {
      const { name, email, password, groupCode = null } = userData;
      const hashedPassword = await bcrypt.hash(password, 10);
      
      const query = `
        INSERT INTO users (name, email, password, group_code, created_at, updated_at)
        VALUES ($1, $2, $3, $4, NOW(), NOW())
        RETURNING *
      `;
      
      const result = await global.pool.query(query, [name, email, hashedPassword, groupCode]);
      const user = result.rows[0];
      
      // Add _id field for compatibility with auth routes
      if (user && user.id) {
        user._id = user.id;
      }
      
      return user;
    } catch (error) {
      console.error('Error in create:', error);
      throw error;
    }
  }

  static async findOne(criteria) {
    try {
      const keys = Object.keys(criteria);
      const values = Object.values(criteria);
      
      if (keys.length === 0) {
        throw new Error('No criteria provided');
      }
      
      const whereClause = keys.map((key, index) => `${key} = $${index + 1}`).join(' AND ');
      const query = `SELECT * FROM users WHERE ${whereClause}`;
      
      const result = await global.pool.query(query, values);
      const user = result.rows[0] || null;
      
      // Add _id field for compatibility with auth routes
      if (user && user.id) {
        user._id = user.id;
      }
      
      return user;
    } catch (error) {
      console.error('Error in findOne:', error);
      throw error;
    }
  }

  static async find(criteria = {}) {
    try {
      const keys = Object.keys(criteria);
      const values = Object.values(criteria);
      
      let query = 'SELECT * FROM users';
      
      if (keys.length > 0) {
        const whereClause = keys.map((key, index) => `${key} = $${index + 1}`).join(' AND ');
        query += ` WHERE ${whereClause}`;
      }
      
      const result = await global.pool.query(query, values);
      return result.rows;
    } catch (error) {
      console.error('Error in find:', error);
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
        UPDATE users 
        SET ${setClause}, updated_at = NOW() 
        WHERE id = $${keys.length + 1}
        RETURNING *
      `;
      
      const result = await global.pool.query(query, [...values, id]);
      return result.rows[0];
    } catch (error) {
      console.error('Error in updateById:', error);
      throw error;
    }
  }

  static async deleteById(id) {
    try {
      const query = 'DELETE FROM users WHERE id = $1 RETURNING *';
      const result = await global.pool.query(query, [id]);
      return result.rows[0];
    } catch (error) {
      console.error('Error in deleteById:', error);
      throw error;
    }
  }

  // Instance methods for compatibility
  async save() {
    try {
      if (this.id) {
        // Update existing user
        const updates = { ...this };
        delete updates.id;
        const result = await User.updateById(this.id, updates);
        Object.assign(this, result);
        return this;
      } else {
        // Create new user
        const result = await User.create(this);
        Object.assign(this, result);
        return this;
      }
    } catch (error) {
      console.error('Error in save:', error);
      throw error;
    }
  }

  async comparePassword(password) {
    try {
      return await bcrypt.compare(password, this.password);
    } catch (error) {
      console.error('Error comparing password:', error);
      return false;
    }
  }
}

module.exports = User;

module.exports = User;
