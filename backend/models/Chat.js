
class Chat {
  static async createMessage(messageData) {
    try {
      const { text, sender, senderId, channel, groupCode, type, timestamp } = messageData;
      
      const query = `
        INSERT INTO chat_messages (text, sender, sender_id, channel, group_code, type, timestamp, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
        RETURNING *
      `;

      const result = await global.pool.query(query, [
        text, sender, senderId, channel || 'general', groupCode, type || 'text', timestamp
      ]);

      return result.rows[0];
    } catch (error) {
      console.error('Error creating chat message:', error);
      throw error;
    }
  }

  static async getChannelMessages(groupCode, channel, limit = 50) {
    try {
      const query = `
        SELECT * FROM chat_messages 
        WHERE group_code = $1 AND channel = $2 
        ORDER BY created_at DESC 
        LIMIT $3
      `;

      const result = await global.pool.query(query, [groupCode, channel, limit]);
      
      // Return in chronological order (oldest first)
      return result.rows.reverse();
    } catch (error) {
      console.error('Error getting channel messages:', error);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const query = 'SELECT * FROM chat_messages WHERE id = $1';
      const result = await global.pool.query(query, [id]);
      return result.rows[0];
    } catch (error) {
      console.error('Error finding chat message:', error);
      throw error;
    }
  }

  static async deleteById(id) {
    try {
      const query = 'DELETE FROM chat_messages WHERE id = $1 RETURNING *';
      const result = await global.pool.query(query, [id]);
      return result.rows[0];
    } catch (error) {
      console.error('Error deleting chat message:', error);
      throw error;
    }
  }

  static async getRecentActivity(groupCode, hours = 24) {
    try {
      const query = `
        SELECT channel, COUNT(*) as message_count 
        FROM chat_messages 
        WHERE group_code = $1 AND created_at > NOW() - INTERVAL '${hours} hours'
        GROUP BY channel
        ORDER BY message_count DESC
      `;

      const result = await global.pool.query(query, [groupCode]);
      return result.rows;
    } catch (error) {
      console.error('Error getting chat activity:', error);
      throw error;
    }
  }

  static async searchMessages(groupCode, searchTerm, limit = 20) {
    try {
      const query = `
        SELECT * FROM chat_messages 
        WHERE group_code = $1 AND text ILIKE $2 
        ORDER BY created_at DESC 
        LIMIT $3
      `;

      const result = await global.pool.query(query, [groupCode, `%${searchTerm}%`, limit]);
      return result.rows;
    } catch (error) {
      console.error('Error searching messages:', error);
      throw error;
    }
  }
}

module.exports = Chat;
