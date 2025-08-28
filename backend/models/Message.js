
class Message {
  static async create(messageData) {
    try {
      const { senderId, receiverId, groupCode, content, messageType, relatedId, relatedType } = messageData;

      const query = `
        INSERT INTO messages (sender_id, receiver_id, group_code, content, message_type, related_id, related_type, created_at, is_read)
        VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), false)
        RETURNING *
      `;

      const values = [senderId, receiverId, groupCode, content, messageType || 'direct', relatedId, relatedType];
      const result = await global.pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('Error in Message.create:', error);
      throw error;
    }
  }

  static async findByGroupCode(groupCode) {
    try {
      const query = `
        SELECT m.*, 
               u1.name as sender_name,
               u2.name as receiver_name
        FROM messages m
        LEFT JOIN users u1 ON m.sender_id = u1.id
        LEFT JOIN users u2 ON m.receiver_id = u2.id
        WHERE m.group_code = $1
        ORDER BY m.created_at DESC
        LIMIT 100
      `;
      const result = await global.pool.query(query, [groupCode]);
      return result.rows;
    } catch (error) {
      console.error('Error in Message.findByGroupCode:', error);
      throw error;
    }
  }

  static async findByRelated(relatedId, relatedType) {
    try {
      const query = `
        SELECT m.*, u.name as sender_name
        FROM messages m
        LEFT JOIN users u ON m.sender_id = u.id
        WHERE m.related_id = $1 AND m.related_type = $2
        ORDER BY m.created_at ASC
      `;
      const result = await global.pool.query(query, [relatedId, relatedType]);
      return result.rows;
    } catch (error) {
      console.error('Error in Message.findByRelated:', error);
      throw error;
    }
  }

  static async markAsRead(messageId, userId) {
    try {
      const query = `
        UPDATE messages 
        SET is_read = true 
        WHERE id = $1 AND receiver_id = $2
        RETURNING *
      `;
      const result = await global.pool.query(query, [messageId, userId]);
      return result.rows[0];
    } catch (error) {
      console.error('Error in Message.markAsRead:', error);
      throw error;
    }
  }
}

module.exports = Message;
