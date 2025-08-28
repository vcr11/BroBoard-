
class User {
  constructor(data) {
    this._id = data._id || this.generateId();
    this.name = data.name;
    this.email = data.email;
    this.password = data.password;
    this.groupCode = data.groupCode;
    this.createdAt = data.createdAt || new Date();
  }

  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // Save user to database
  async save() {
    try {
      const userData = {
        _id: this._id,
        name: this.name,
        email: this.email,
        password: this.password,
        groupCode: this.groupCode,
        createdAt: this.createdAt
      };

      await global.db.set(`user:${this._id}`, userData);
      await global.db.set(`user:email:${this.email}`, this._id);
      
      console.log('User saved to database:', this.email);
      return this;
    } catch (error) {
      console.error('Error saving user:', error);
      throw error;
    }
  }

  // Static methods
  static async create(userData) {
    const user = new User(userData);
    return await user.save();
  }

  static async findOne(query) {
    try {
      if (query.email) {
        // First check if there's an email index
        const userId = await global.db.get(`user:email:${query.email}`);
        if (userId) {
          const userData = await global.db.get(`user:${userId}`);
          return userData ? new User(userData) : null;
        }
        
        // Fallback: scan all users to find by email
        const keys = await global.db.list('user:');
        for (const key of keys) {
          if (key.startsWith('user:') && !key.includes('email:')) {
            const userData = await global.db.get(key);
            if (userData && userData.email === query.email) {
              // Fix the email index if it was missing
              await global.db.set(`user:email:${query.email}`, userData._id);
              return new User(userData);
            }
          }
        }
        
        return null;
      }
      
      if (query._id) {
        const userData = await global.db.get(`user:${query._id}`);
        return userData ? new User(userData) : null;
      }
      
      return null;
    } catch (error) {
      console.error('Error finding user:', error);
      return null;
    }
  }

  static async findById(id) {
    try {
      const userData = await global.db.get(`user:${id}`);
      return userData ? new User(userData) : null;
    } catch (error) {
      console.error('Error finding user by ID:', error);
      return null;
    }
  }

  static async find(query = {}) {
    try {
      const keys = await global.db.list('user:');
      const users = [];
      
      for (const key of keys) {
        if (key.startsWith('user:') && !key.includes('email:')) {
          const userData = await global.db.get(key);
          if (userData) {
            const user = new User(userData);
            
            // Apply query filters
            let matches = true;
            if (query.groupCode && user.groupCode !== query.groupCode) {
              matches = false;
            }
            
            if (matches) {
              users.push(user);
            }
          }
        }
      }
      
      return users;
    } catch (error) {
      console.error('Error finding users:', error);
      return [];
    }
  }

  // Clean up duplicate users and fix email indexes
  static async cleanupDatabase() {
    try {
      const keys = await global.db.list('user:');
      const emailMap = new Map();
      const duplicateKeys = [];
      
      // Find duplicates
      for (const key of keys) {
        if (key.startsWith('user:') && !key.includes('email:')) {
          const userData = await global.db.get(key);
          if (userData && userData.email) {
            if (emailMap.has(userData.email)) {
              // Duplicate found - mark older one for deletion
              duplicateKeys.push(key);
            } else {
              emailMap.set(userData.email, { key, userData });
            }
          }
        }
      }
      
      // Remove duplicates
      for (const key of duplicateKeys) {
        await global.db.delete(key);
        console.log('Removed duplicate user:', key);
      }
      
      // Fix email indexes
      for (const [email, { userData }] of emailMap) {
        await global.db.set(`user:email:${email}`, userData._id);
      }
      
      console.log('Database cleanup completed');
      return duplicateKeys.length;
    } catch (error) {
      console.error('Error cleaning up database:', error);
      return 0;
    }
  }

export default User;
