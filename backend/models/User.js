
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
        const userId = await global.db.get(`user:email:${query.email}`);
        if (!userId) return null;
        
        const userData = await global.db.get(`user:${userId}`);
        return userData ? new User(userData) : null;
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
}

export default User;
