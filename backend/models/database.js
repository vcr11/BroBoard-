
import Database from '@replit/database';

const db = new Database();

// Helper functions for user management
export const userDB = {
  async create(userData) {
    const userId = `user_${Date.now()}_${Math.random()}`;
    await db.set(`user:${userId}`, userData);
    await db.set(`email:${userData.email}`, userId);
    return { _id: userId, ...userData };
  },

  async findByEmail(email) {
    const userId = await db.get(`email:${email}`);
    if (!userId) return null;
    const userData = await db.get(`user:${userId}`);
    return userData ? { _id: userId, ...userData } : null;
  },

  async findById(userId) {
    const userData = await db.get(`user:${userId}`);
    return userData ? { _id: userId, ...userData } : null;
  },

  async update(userId, updateData) {
    const userData = await db.get(`user:${userId}`);
    if (!userData) return null;
    const updatedData = { ...userData, ...updateData };
    await db.set(`user:${userId}`, updatedData);
    return { _id: userId, ...updatedData };
  },

  async findByGroupCode(groupCode) {
    const allKeys = await db.list();
    const userKeys = allKeys.filter(key => key.startsWith('user:'));
    const users = [];
    
    for (const key of userKeys) {
      const userData = await db.get(key);
      if (userData && userData.groupCode === groupCode) {
        const userId = key.replace('user:', '');
        users.push({ _id: userId, ...userData });
      }
    }
    return users;
  }
};

// Helper functions for task management
export const taskDB = {
  async create(taskData) {
    const taskId = `task_${Date.now()}_${Math.random()}`;
    await db.set(`task:${taskId}`, taskData);
    return { _id: taskId, ...taskData };
  },

  async findByGroupCode(groupCode) {
    const allKeys = await db.list();
    const taskKeys = allKeys.filter(key => key.startsWith('task:'));
    const tasks = [];
    
    for (const key of taskKeys) {
      const taskData = await db.get(key);
      if (taskData && taskData.groupCode === groupCode) {
        const taskId = key.replace('task:', '');
        tasks.push({ _id: taskId, ...taskData });
      }
    }
    return tasks;
  },

  async findById(taskId) {
    const taskData = await db.get(`task:${taskId}`);
    return taskData ? { _id: taskId, ...taskData } : null;
  },

  async update(taskId, updateData) {
    const taskData = await db.get(`task:${taskId}`);
    if (!taskData) return null;
    const updatedData = { ...taskData, ...updateData };
    await db.set(`task:${taskId}`, updatedData);
    return { _id: taskId, ...updatedData };
  }
};

// Helper functions for availability management
export const availabilityDB = {
  async create(availabilityData) {
    const availId = `availability_${Date.now()}_${Math.random()}`;
    await db.set(`availability:${availId}`, availabilityData);
    return { _id: availId, ...availabilityData };
  },

  async findOne(query) {
    const allKeys = await db.list();
    const availKeys = allKeys.filter(key => key.startsWith('availability:'));
    
    for (const key of availKeys) {
      const availData = await db.get(key);
      if (availData) {
        // Check if this availability matches the query
        const matches = Object.keys(query).every(queryKey => {
          if (queryKey === 'user') {
            return availData.user === query[queryKey];
          }
          return availData[queryKey] === query[queryKey];
        });
        
        if (matches) {
          const availId = key.replace('availability:', '');
          return { _id: availId, ...availData };
        }
      }
    }
    return null;
  },

  async update(availId, updateData) {
    const availData = await db.get(`availability:${availId}`);
    if (!availData) return null;
    const updatedData = { ...availData, ...updateData };
    await db.set(`availability:${availId}`, updatedData);
    return { _id: availId, ...updatedData };
  }
};

export default db;
