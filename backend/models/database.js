
const { Pool } = require('pg');

// Initialize PostgreSQL connection pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Initialize database tables
async function initializeTables() {
  const client = await pool.connect();
  try {
    // Create users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        group_code VARCHAR(10),
        is_email_verified BOOLEAN DEFAULT false,
        otp VARCHAR(10),
        otp_expires_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create tasks table
    await client.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        task_id VARCHAR(100) UNIQUE NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        group_code VARCHAR(10) NOT NULL,
        assigned_to VARCHAR(100),
        status VARCHAR(50) DEFAULT 'pending',
        priority VARCHAR(20) DEFAULT 'medium',
        due_date TIMESTAMP,
        created_by VARCHAR(100) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create availability table
    await client.query(`
      CREATE TABLE IF NOT EXISTS availability (
        id SERIAL PRIMARY KEY,
        avail_id VARCHAR(100) UNIQUE NOT NULL,
        user_id VARCHAR(100) NOT NULL,
        week_key VARCHAR(20) NOT NULL,
        availability_data JSONB NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, week_key)
      )
    `);

    console.log('✅ Database tables initialized');
  } catch (error) {
    console.error('❌ Error initializing tables:', error);
    throw error;
  } finally {
    client.release();
  }
}

// User Database Operations
const userDB = {
  async create(userData) {
    const client = await pool.connect();
    try {
      const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const result = await client.query(
        `INSERT INTO users (user_id, name, email, password, group_code, is_email_verified, otp, otp_expires_at) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
        [userId, userData.name, userData.email, userData.password, userData.groupCode, 
         userData.isEmailVerified || false, userData.otp, userData.otpExpiresAt]
      );
      return { ...result.rows[0], _id: result.rows[0].user_id };
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    } finally {
      client.release();
    }
  },

  async findByEmail(email) {
    const client = await pool.connect();
    try {
      const result = await client.query('SELECT * FROM users WHERE email = $1', [email]);
      if (result.rows.length > 0) {
        return { ...result.rows[0], _id: result.rows[0].user_id };
      }
      return null;
    } catch (error) {
      console.error('Error finding user by email:', error);
      throw error;
    } finally {
      client.release();
    }
  },

  async findById(userId) {
    const client = await pool.connect();
    try {
      const result = await client.query('SELECT * FROM users WHERE user_id = $1', [userId]);
      if (result.rows.length > 0) {
        return { ...result.rows[0], _id: result.rows[0].user_id };
      }
      return null;
    } catch (error) {
      console.error('Error finding user by ID:', error);
      throw error;
    } finally {
      client.release();
    }
  },

  async update(userId, updateData) {
    const client = await pool.connect();
    try {
      const setClause = [];
      const values = [];
      let paramIndex = 1;

      Object.keys(updateData).forEach(key => {
        if (key === 'groupCode') {
          setClause.push(`group_code = $${paramIndex}`);
          values.push(updateData[key]);
        } else if (key === 'isEmailVerified') {
          setClause.push(`is_email_verified = $${paramIndex}`);
          values.push(updateData[key]);
        } else if (key === 'otpExpiresAt') {
          setClause.push(`otp_expires_at = $${paramIndex}`);
          values.push(updateData[key]);
        } else {
          setClause.push(`${key} = $${paramIndex}`);
          values.push(updateData[key]);
        }
        paramIndex++;
      });

      values.push(userId);
      const result = await client.query(
        `UPDATE users SET ${setClause.join(', ')}, updated_at = CURRENT_TIMESTAMP 
         WHERE user_id = $${paramIndex} RETURNING *`,
        values
      );
      
      if (result.rows.length > 0) {
        return { ...result.rows[0], _id: result.rows[0].user_id };
      }
      throw new Error('User not found');
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    } finally {
      client.release();
    }
  },

  async delete(userId) {
    const client = await pool.connect();
    try {
      await client.query('DELETE FROM users WHERE user_id = $1', [userId]);
      return true;
    } catch (error) {
      console.error('Error deleting user:', error);
      throw error;
    } finally {
      client.release();
    }
  },

  async findByGroupCode(groupCode) {
    const client = await pool.connect();
    try {
      const result = await client.query('SELECT * FROM users WHERE group_code = $1', [groupCode]);
      return result.rows.map(user => ({ ...user, _id: user.user_id }));
    } catch (error) {
      console.error('Error finding users by group code:', error);
      throw error;
    } finally {
      client.release();
    }
  }
};

// Task Database Operations
const taskDB = {
  async create(taskData) {
    const client = await pool.connect();
    try {
      const taskId = `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const result = await client.query(
        `INSERT INTO tasks (task_id, title, description, group_code, assigned_to, status, priority, due_date, created_by) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
        [taskId, taskData.title, taskData.description, taskData.groupCode, 
         taskData.assignedTo, taskData.status || 'pending', taskData.priority || 'medium', 
         taskData.dueDate, taskData.createdBy]
      );
      return { ...result.rows[0], _id: result.rows[0].task_id };
    } catch (error) {
      console.error('Error creating task:', error);
      throw error;
    } finally {
      client.release();
    }
  },

  async findByGroupCode(groupCode) {
    const client = await pool.connect();
    try {
      const result = await client.query('SELECT * FROM tasks WHERE group_code = $1 ORDER BY created_at DESC', [groupCode]);
      return result.rows.map(task => ({ ...task, _id: task.task_id }));
    } catch (error) {
      console.error('Error finding tasks by group code:', error);
      throw error;
    } finally {
      client.release();
    }
  },

  async update(taskId, updateData) {
    const client = await pool.connect();
    try {
      const setClause = [];
      const values = [];
      let paramIndex = 1;

      Object.keys(updateData).forEach(key => {
        if (key === 'assignedTo') {
          setClause.push(`assigned_to = $${paramIndex}`);
          values.push(updateData[key]);
        } else if (key === 'dueDate') {
          setClause.push(`due_date = $${paramIndex}`);
          values.push(updateData[key]);
        } else if (key === 'groupCode') {
          setClause.push(`group_code = $${paramIndex}`);
          values.push(updateData[key]);
        } else {
          setClause.push(`${key} = $${paramIndex}`);
          values.push(updateData[key]);
        }
        paramIndex++;
      });

      values.push(taskId);
      const result = await client.query(
        `UPDATE tasks SET ${setClause.join(', ')}, updated_at = CURRENT_TIMESTAMP 
         WHERE task_id = $${paramIndex} RETURNING *`,
        values
      );
      
      if (result.rows.length > 0) {
        return { ...result.rows[0], _id: result.rows[0].task_id };
      }
      throw new Error('Task not found');
    } catch (error) {
      console.error('Error updating task:', error);
      throw error;
    } finally {
      client.release();
    }
  },

  async delete(taskId) {
    const client = await pool.connect();
    try {
      await client.query('DELETE FROM tasks WHERE task_id = $1', [taskId]);
      return true;
    } catch (error) {
      console.error('Error deleting task:', error);
      throw error;
    } finally {
      client.release();
    }
  }
};

// Availability Database Operations
const availabilityDB = {
  async create(availabilityData) {
    const client = await pool.connect();
    try {
      const availId = `avail_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const result = await client.query(
        `INSERT INTO availability (avail_id, user_id, week_key, availability_data) 
         VALUES ($1, $2, $3, $4) 
         ON CONFLICT (user_id, week_key) 
         DO UPDATE SET availability_data = $4, updated_at = CURRENT_TIMESTAMP 
         RETURNING *`,
        [availId, availabilityData.userId, availabilityData.weekKey, JSON.stringify(availabilityData.availability)]
      );
      return { ...result.rows[0], _id: result.rows[0].avail_id };
    } catch (error) {
      console.error('Error creating availability:', error);
      throw error;
    } finally {
      client.release();
    }
  },

  async findByUserAndWeek(userId, weekKey) {
    const client = await pool.connect();
    try {
      const result = await client.query(
        'SELECT * FROM availability WHERE user_id = $1 AND week_key = $2',
        [userId, weekKey]
      );
      if (result.rows.length > 0) {
        return { ...result.rows[0], _id: result.rows[0].avail_id };
      }
      return null;
    } catch (error) {
      console.error('Error finding availability:', error);
      throw error;
    } finally {
      client.release();
    }
  },

  async update(availId, updateData) {
    const client = await pool.connect();
    try {
      const result = await client.query(
        `UPDATE availability SET availability_data = $1, updated_at = CURRENT_TIMESTAMP 
         WHERE avail_id = $2 RETURNING *`,
        [JSON.stringify(updateData.availability), availId]
      );
      
      if (result.rows.length > 0) {
        return { ...result.rows[0], _id: result.rows[0].avail_id };
      }
      throw new Error('Availability not found');
    } catch (error) {
      console.error('Error updating availability:', error);
      throw error;
    } finally {
      client.release();
    }
  }
};

// Initialize tables on startup
initializeTables().catch(console.error);

module.exports = {
  userDB,
  taskDB,
  availabilityDB,
  pool
};

console.log('✅ PostgreSQL database models initialized');
