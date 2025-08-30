class Chat {
  static async createMessage(messageData) {
    try {
      const { text, sender, senderId, channel, groupCode, type, timestamp, replyToId } = messageData;

      const query = `
        INSERT INTO chat_messages (text, sender_name, sender_id, channel, group_code, type, reply_to, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
        RETURNING *
      `;

      const result = await global.pool.query(query, [
        text, sender, senderId, channel || 'general', groupCode, type || 'text', replyToId
      ]);

      return result.rows[0];
    } catch (error) {
      console.error('Error creating chat message:', error);
      throw error;
    }
  }

  // Get channel messages with pagination
  static async getChannelMessages(groupCode, channel, limit = 50) {
    try {
      // First ensure the table exists
      await global.pool.query(`
        CREATE TABLE IF NOT EXISTS chat_messages (
          id SERIAL PRIMARY KEY,
          text TEXT NOT NULL,
          sender_name VARCHAR(255) NOT NULL,
          sender_id INTEGER NOT NULL,
          channel VARCHAR(100) DEFAULT 'general',
          group_code VARCHAR(10) NOT NULL,
          type VARCHAR(50) DEFAULT 'text',
          reactions JSONB DEFAULT '{}',
          files JSONB DEFAULT '[]',
          reply_to INTEGER REFERENCES chat_messages(id),
          timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      const result = await global.pool.query(`
        SELECT 
          id,
          text,
          sender_name as sender,
          sender_id as "senderId",
          channel,
          type,
          COALESCE(reactions, '{}') as reactions,
          reply_to as "replyToId",
          created_at as timestamp
        FROM chat_messages 
        WHERE group_code = $1 AND channel = $2
        ORDER BY created_at DESC 
        LIMIT $3
      `, [groupCode, channel, limit]);

      return result.rows.reverse(); // Return in chronological order
    } catch (error) {
      console.error('❌ Error getting channel messages:', error);
      // Return empty array instead of throwing to prevent chat from breaking
      return [];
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

  // Add reaction to message
  static async addReaction(messageId, userId, emoji) {
    try {
      // Get current message
      const messageResult = await global.pool.query(
        'SELECT reactions FROM chat_messages WHERE id = $1',
        [messageId]
      );

      if (messageResult.rows.length === 0) {
        throw new Error('Message not found');
      }

      let reactions = messageResult.rows[0].reactions || {};

      // Toggle reaction
      if (reactions[emoji]) {
        if (reactions[emoji].includes(userId)) {
          reactions[emoji] = reactions[emoji].filter(id => id !== userId);
          if (reactions[emoji].length === 0) {
            delete reactions[emoji];
          }
        } else {
          reactions[emoji].push(userId);
        }
      } else {
        reactions[emoji] = [userId];
      }

      // Update message
      const result = await global.pool.query(`
        UPDATE chat_messages 
        SET reactions = $1
        WHERE id = $2
        RETURNING *
      `, [JSON.stringify(reactions), messageId]);

      return {
        ...result.rows[0],
        reactions
      };
    } catch (error) {
      console.error('❌ Error adding reaction:', error);
      throw error;
    }
  }

  // Search messages
  static async searchMessages(groupCode, channel, query, limit = 20) {
    try {
      const result = await global.pool.query(`
        SELECT 
          id,
          text,
          sender_name as sender,
          sender_id as "senderId",
          channel,
          type,
          reactions,
          created_at as timestamp
        FROM chat_messages 
        WHERE group_code = $1 
          AND channel = $2 
          AND LOWER(text) LIKE LOWER($3)
        ORDER BY created_at DESC 
        LIMIT $4
      `, [groupCode, channel, `%${query}%`, limit]);

      return result.rows;
    } catch (error) {
      console.error('❌ Error searching messages:', error);
      throw error;
    }
  }
}

module.exports = Chat;