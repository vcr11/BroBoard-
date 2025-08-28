
const bcrypt = require('bcryptjs');

class User {
  constructor(userData) {
    this.id = userData.id;
    this.name = userData.name;
    this.email = userData.email;
    this.password = userData.password;
    this.groupCode = userData.group_code || userData.groupCode;
    this.createdAt = userData.created_at;
    this.updatedAt = userData.updated_at;
  }

  // Create users table if it doesn't exist
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        group_code VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    
    try {
      const client = await global.pool.connect();
      await client.query(query);
      client.release();
      console.log('✅ Users table created or already exists');
    } catch (error) {
      console.error('❌ Error creating users table:', error);
      throw error;
    }
  }

  // Create a new user
  static async create(userData) {
    await User.createTable(); // Ensure table exists
    
    const { name, email, password, groupCode } = userData;
    const query = `
      INSERT INTO users (name, email, password, group_code)
      VALUES ($1, $2, $3, $4)
      RETURNING *;
    `;
    
    try {
      const client = await global.pool.connect();
      const result = await client.query(query, [name, email, password, groupCode]);
      client.release();
      
      return new User(result.rows[0]);
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  }

  // Find user by email
  static async findOne(criteria) {
    await User.createTable(); // Ensure table exists
    
    try {
      const client = await global.pool.connect();
      let query, values;
      
      if (criteria.email) {
        query = 'SELECT * FROM users WHERE email = $1';
        values = [criteria.email];
      } else if (criteria.id) {
        query = 'SELECT * FROM users WHERE id = $1';
        values = [criteria.id];
      } else {
        throw new Error('Invalid criteria for findOne');
      }
      
      const result = await client.query(query, values);
      client.release();
      
      if (result.rows.length === 0) {
        return null;
      }
      
      return new User(result.rows[0]);
    } catch (error) {
      console.error('Error in findOne:', error);
      throw error;
    }
  }

  // Find user by ID
  static async findById(id) {
    return await User.findOne({ id });
  }

  // Find multiple users by criteria
  static async find(criteria) {
    await User.createTable(); // Ensure table exists
    
    try {
      const client = await global.pool.connect();
      let query, values;
      
      if (criteria.groupCode) {
        query = 'SELECT * FROM users WHERE group_code = $1';
        values = [criteria.groupCode];
      } else {
        query = 'SELECT * FROM users';
        values = [];
      }
      
      const result = await client.query(query, values);
      client.release();
      
      return result.rows.map(row => new User(row));
    } catch (error) {
      console.error('Error in find:', error);
      throw error;
    }
  }

  // Save/update user
  async save() {
    const query = `
      UPDATE users 
      SET name = $1, email = $2, password = $3, group_code = $4, updated_at = CURRENT_TIMESTAMP
      WHERE id = $5
      RETURNING *;
    `;
    
    try {
      const client = await global.pool.connect();
      const result = await client.query(query, [
        this.name, 
        this.email, 
        this.password, 
        this.groupCode, 
        this.id
      ]);
      client.release();
      
      if (result.rows.length > 0) {
        Object.assign(this, result.rows[0]);
      }
      
      return this;
    } catch (error) {
      console.error('Error saving user:', error);
      throw error;
    }
  }

  // Convert to JSON (excluding password)
  toJSON() {
    return {
      _id: this.id, // For compatibility with frontend
      id: this.id,
      name: this.name,
      email: this.email,
      groupCode: this.groupCode,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = User;
