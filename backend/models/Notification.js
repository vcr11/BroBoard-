
class Notification {
  static async create(notificationData) {
    try {
      const { userId, title, message, type, relatedId, relatedType } = notificationData;

      const query = `
        INSERT INTO notifications (user_id, title, message, type, related_id, related_type, is_read, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, false, NOW())
        RETURNING *
      `;

      const values = [userId, title, message, type, relatedId, relatedType];
      const result = await global.pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('Error in Notification.create:', error);
      throw error;
    }
  }

  static async findByUserId(userId, limit = 20) {
    try {
      const query = `
        SELECT * FROM notifications 
        WHERE user_id = $1 
        ORDER BY created_at DESC 
        LIMIT $2
      `;
      const result = await global.pool.query(query, [userId, limit]);
      return result.rows;
    } catch (error) {
      console.error('Error in Notification.findByUserId:', error);
      throw error;
    }
  }

  static async markAsRead(notificationId) {
    try {
      const query = `
        UPDATE notifications 
        SET is_read = true 
        WHERE id = $1
        RETURNING *
      `;
      const result = await global.pool.query(query, [notificationId]);
      return result.rows[0];
    } catch (error) {
      console.error('Error in Notification.markAsRead:', error);
      throw error;
    }
  }

  static async createForGroup(groupCode, title, message, type, relatedId, relatedType, excludeUserId = null) {
    try {
      // Get all users in the group
      const usersQuery = 'SELECT id FROM users WHERE group_code = $1';
      const usersResult = await global.pool.query(usersQuery, [groupCode]);
      
      const notifications = [];
      for (const user of usersResult.rows) {
        if (excludeUserId && user.id === excludeUserId) continue;
        
        const notification = await this.create({
          userId: user.id,
          title,
          message,
          type,
          relatedId,
          relatedType
        });
        notifications.push(notification);
      }
      
      return notifications;
    } catch (error) {
      console.error('Error in Notification.createForGroup:', error);
      throw error;
    }
  }
}

module.exports = Notification;
