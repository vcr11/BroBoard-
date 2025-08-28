
const Database = require('@replit/database');

const db = new Database();

// User Database Operations
export const userDB = {
  async create(userData) {
    try {
      const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const userWithId = { ...userData, _id: userId };
      await db.set(`user:${userId}`, userWithId);
      return userWithId;
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  },

  async findByEmail(email) {
    try {
      const response = await db.list();
      console.log('🔍 db.list() returned:', typeof response, response);
      
      // Handle Replit Database response format { ok: true, value: [...] }
      let keyArray = [];
      if (response && response.ok && Array.isArray(response.value)) {
        keyArray = response.value;
      } else if (Array.isArray(response)) {
        keyArray = response;
      } else if (typeof response === 'string') {
        keyArray = response.split('\n').filter(k => k.trim());
      } else if (response && typeof response === 'object') {
        keyArray = Object.keys(response);
      } else {
        keyArray = [];
        console.log('⚠️ db.list() returned unexpected format, using empty array');
      }
      
      console.log('🔑 keyArray:', keyArray);
      
      if (!Array.isArray(keyArray)) {
        console.error('❌ keyArray is not an array:', typeof keyArray, keyArray);
        return null;
      }
      
      const userKeys = keyArray.filter(key => key.startsWith('user:'));
      
      for (const key of userKeys) {
        const user = await db.get(key);
        if (user && user.email === email) {
          return user;
        }
      }
      return null;
    } catch (error) {
      console.error('Error finding user by email:', error);
      throw error;
    }
  },

  async findById(userId) {
    try {
      const user = await db.get(`user:${userId}`);
      return user || null;
    } catch (error) {
      console.error('Error finding user by ID:', error);
      throw error;
    }
  },

  async update(userId, updateData) {
    try {
      const existingUser = await db.get(`user:${userId}`);
      if (!existingUser) {
        throw new Error('User not found');
      }
      
      const updatedUser = { ...existingUser, ...updateData };
      await db.set(`user:${userId}`, updatedUser);
      return updatedUser;
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  },

  async delete(userId) {
    try {
      await db.delete(`user:${userId}`);
      return true;
    } catch (error) {
      console.error('Error deleting user:', error);
      throw error;
    }
  },

  async findByGroupCode(groupCode) {
    try {
      const keys = await db.list();
      let keyArray = [];
      if (typeof keys === 'string') {
        keyArray = keys.split('\n').filter(k => k.trim());
      } else if (Array.isArray(keys)) {
        keyArray = keys;
      } else if (keys) {
        keyArray = Object.keys(keys);
      }
      const userKeys = keyArray.filter(key => key.startsWith('user:'));
      const users = [];
      
      for (const key of userKeys) {
        const user = await db.get(key);
        if (user && user.groupCode === groupCode) {
          users.push(user);
        }
      }
      return users;
    } catch (error) {
      console.error('Error finding users by group code:', error);
      throw error;
    }
  }
};

// Task Database Operations
export const taskDB = {
  async create(taskData) {
    try {
      const taskId = `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const taskWithId = { ...taskData, _id: taskId };
      await db.set(`task:${taskId}`, taskWithId);
      return taskWithId;
    } catch (error) {
      console.error('Error creating task:', error);
      throw error;
    }
  },

  async findByGroupCode(groupCode) {
    try {
      const keys = await db.list();
      let keyArray = [];
      if (typeof keys === 'string') {
        keyArray = keys.split('\n').filter(k => k.trim());
      } else if (Array.isArray(keys)) {
        keyArray = keys;
      } else if (keys) {
        keyArray = Object.keys(keys);
      }
      const taskKeys = keyArray.filter(key => key.startsWith('task:'));
      const tasks = [];
      
      for (const key of taskKeys) {
        const task = await db.get(key);
        if (task && task.groupCode === groupCode) {
          tasks.push(task);
        }
      }
      return tasks;
    } catch (error) {
      console.error('Error finding tasks by group code:', error);
      throw error;
    }
  },

  async update(taskId, updateData) {
    try {
      const existingTask = await db.get(`task:${taskId}`);
      if (!existingTask) {
        throw new Error('Task not found');
      }
      
      const updatedTask = { ...existingTask, ...updateData };
      await db.set(`task:${taskId}`, updatedTask);
      return updatedTask;
    } catch (error) {
      console.error('Error updating task:', error);
      throw error;
    }
  },

  async delete(taskId) {
    try {
      await db.delete(`task:${taskId}`);
      return true;
    } catch (error) {
      console.error('Error deleting task:', error);
      throw error;
    }
  }
};

// Availability Database Operations
export const availabilityDB = {
  async create(availabilityData) {
    try {
      const availId = `avail_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const availWithId = { ...availabilityData, _id: availId };
      await db.set(`availability:${availId}`, availWithId);
      return availWithId;
    } catch (error) {
      console.error('Error creating availability:', error);
      throw error;
    }
  },

  async findByUserAndWeek(userId, weekKey) {
    try {
      const keys = await db.list();
      let keyArray = [];
      if (typeof keys === 'string') {
        keyArray = keys.split('\n').filter(k => k.trim());
      } else if (Array.isArray(keys)) {
        keyArray = keys;
      } else if (keys) {
        keyArray = Object.keys(keys);
      }
      const availKeys = keyArray.filter(key => key.startsWith('availability:'));
      
      for (const key of availKeys) {
        const avail = await db.get(key);
        if (avail && avail.userId === userId && avail.weekKey === weekKey) {
          return avail;
        }
      }
      return null;
    } catch (error) {
      console.error('Error finding availability:', error);
      throw error;
    }
  },

  async update(availId, updateData) {
    try {
      const existing = await db.get(`availability:${availId}`);
      if (!existing) {
        throw new Error('Availability not found');
      }
      
      const updated = { ...existing, ...updateData };
      await db.set(`availability:${availId}`, updated);
      return updated;
    } catch (error) {
      console.error('Error updating availability:', error);
      throw error;
    }
  }
};

console.log('✅ Database models initialized');
