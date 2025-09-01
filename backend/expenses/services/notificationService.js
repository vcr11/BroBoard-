class NotificationService {
  static async createExpenseNotification(expenseData, groupCode) {
    try {
      const { description, amount, paidBy, splitWith } = expenseData;
      
      // Get payer name
      const payerQuery = 'SELECT name FROM users WHERE id = $1';
      const payerResult = await global.pool.query(payerQuery, [paidBy]);
      const payerName = payerResult.rows[0]?.name || 'Someone';
      
      // Create notifications for all participants except the payer
      const participants = [...new Set(splitWith.filter(id => id !== paidBy))];
      
      for (const participantId of participants) {
        const notificationQuery = `
          INSERT INTO notifications (
            user_id, type, title, message, data, created_at
          ) VALUES ($1, $2, $3, $4, $5, NOW())
        `;
        
        const title = 'New Expense Added';
        const message = `${payerName} added "${description}" for $${amount}`;
        const data = JSON.stringify({
          expense_id: expenseData.id,
          payer_id: paidBy,
          amount: amount
        });
        
        await global.pool.query(notificationQuery, [
          participantId, 'expense_added', title, message, data
        ]);
      }
    } catch (error) {
      console.error('Error creating expense notification:', error);
      // Don't throw - notifications are not critical
    }
  }

  static async createSettlementNotification(settlementData) {
    try {
      const { from_user_id, to_user_id, amount } = settlementData;
      
      // Get user names
      const usersQuery = 'SELECT id, name FROM users WHERE id IN ($1, $2)';
      const usersResult = await global.pool.query(usersQuery, [from_user_id, to_user_id]);
      const users = usersResult.rows;
      
      const fromUser = users.find(u => u.id == from_user_id);
      const toUser = users.find(u => u.id == to_user_id);
      
      if (!fromUser || !toUser) return;
      
      // Notify the recipient
      const notificationQuery = `
        INSERT INTO notifications (
          user_id, type, title, message, data, created_at
        ) VALUES ($1, $2, $3, $4, $5, NOW())
      `;
      
      const title = 'Payment Received';
      const message = `${fromUser.name} paid you $${amount}`;
      const data = JSON.stringify({
        from_user_id,
        to_user_id,
        amount
      });
      
      await global.pool.query(notificationQuery, [
        to_user_id, 'settlement_received', title, message, data
      ]);
    } catch (error) {
      console.error('Error creating settlement notification:', error);
    }
  }

  static async getUserNotifications(userId, limit = 20) {
    try {
      const query = `
        SELECT * FROM notifications 
        WHERE user_id = $1 
        ORDER BY created_at DESC 
        LIMIT $2
      `;
      
      const result = await global.pool.query(query, [userId, limit]);
      return result.rows.map(notification => ({
        ...notification,
        data: JSON.parse(notification.data || '{}')
      }));
    } catch (error) {
      console.error('Error fetching user notifications:', error);
      throw error;
    }
  }

  static async markAsRead(notificationId, userId) {
    try {
      const query = `
        UPDATE notifications 
        SET read_at = NOW() 
        WHERE id = $1 AND user_id = $2 AND read_at IS NULL
        RETURNING *
      `;
      
      const result = await global.pool.query(query, [notificationId, userId]);
      return result.rows[0];
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  }
}

module.exports = NotificationService;