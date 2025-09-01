class RealExpenseService {
  constructor(pool) {
    this.pool = pool;
  }

  // Get real group expenses with aggregated data
  async getGroupExpenses(groupId, userId, timeRange = 'all', currency = 'USD') {
    const client = await this.pool.connect();
    try {
      let dateFilter = '';
      const params = [groupId];
      
      if (timeRange === 'thisMonth') {
        dateFilter = "AND e.created_at >= date_trunc('month', CURRENT_DATE)";
      } else if (timeRange === 'thisWeek') {
        dateFilter = "AND e.created_at >= date_trunc('week', CURRENT_DATE)";
      } else if (timeRange === 'last30Days') {
        dateFilter = "AND e.created_at >= CURRENT_DATE - INTERVAL '30 days'";
      }

      const query = `
        SELECT 
          e.*,
          u.name as payer_name,
          COALESCE(
            json_agg(
              json_build_object(
                'user_id', ep.user_id,
                'name', pu.name,
                'share_amount', ep.final_share_amount
              )
            ) FILTER (WHERE ep.user_id IS NOT NULL), 
            '[]'
          ) as participants,
          (SELECT COUNT(*) FROM expense_comments ec WHERE ec.expense_id = e.id) as comment_count,
          (SELECT COUNT(*) FROM expense_attachments ea WHERE ea.expense_id = e.id) as attachment_count
        FROM expenses_new e
        LEFT JOIN users u ON e.created_by = u.id
        LEFT JOIN expense_participants ep ON e.id = ep.expense_id
        LEFT JOIN users pu ON ep.user_id = pu.id
        WHERE e.group_id = $1 AND e.deleted_at IS NULL ${dateFilter}
        GROUP BY e.id, u.name
        ORDER BY e.created_at DESC
      `;

      const result = await client.query(query, params);
      return result.rows;
    } finally {
      client.release();
    }
  }

  // Get real user balances with detailed breakdown
  async getUserBalances(groupId) {
    const client = await this.pool.connect();
    try {
      const result = await client.query(`
        SELECT 
          ub.user_id,
          u.name,
          ub.net_amount,
          COALESCE(paid.total_paid, 0) as total_paid,
          COALESCE(owed.total_owed, 0) as total_owed,
          COALESCE(settlements_paid.settlement_paid, 0) as settlement_paid,
          COALESCE(settlements_received.settlement_received, 0) as settlement_received
        FROM user_balances ub
        JOIN users u ON ub.user_id = u.id
        LEFT JOIN (
          SELECT ep.user_id, SUM(ep.amount_paid) as total_paid
          FROM expense_payers ep
          JOIN expenses_new e ON ep.expense_id = e.id
          WHERE e.group_id = $1 AND e.deleted_at IS NULL
          GROUP BY ep.user_id
        ) paid ON ub.user_id = paid.user_id
        LEFT JOIN (
          SELECT ep.user_id, SUM(ep.final_share_amount) as total_owed
          FROM expense_participants ep
          JOIN expenses_new e ON ep.expense_id = e.id
          WHERE e.group_id = $1 AND e.deleted_at IS NULL
          GROUP BY ep.user_id
        ) owed ON ub.user_id = owed.user_id
        LEFT JOIN (
          SELECT from_user_id as user_id, SUM(amount) as settlement_paid
          FROM settlements
          WHERE group_id = $1 AND status = 'confirmed'
          GROUP BY from_user_id
        ) settlements_paid ON ub.user_id = settlements_paid.user_id
        LEFT JOIN (
          SELECT to_user_id as user_id, SUM(amount) as settlement_received
          FROM settlements
          WHERE group_id = $1 AND status = 'confirmed'
          GROUP BY to_user_id
        ) settlements_received ON ub.user_id = settlements_received.user_id
        WHERE ub.group_id = $1
        ORDER BY ub.net_amount DESC
      `, [groupId]);

      return result.rows;
    } finally {
      client.release();
    }
  }

  // Calculate real settlement suggestions using debt minimization
  async calculateSettlementSuggestions(groupId) {
    const client = await this.pool.connect();
    try {
      // First refresh the settlement suggestions
      await client.query('SELECT refresh_settlement_suggestions($1)', [groupId]);
      
      // Then fetch the calculated suggestions
      const result = await client.query(`
        SELECT 
          ss.from_user_id,
          ss.to_user_id,
          ss.amount,
          ss.description,
          u1.name as from_name,
          u2.name as to_name
        FROM settlement_suggestions ss
        JOIN users u1 ON ss.from_user_id = u1.id
        JOIN users u2 ON ss.to_user_id = u2.id
        WHERE ss.group_id = $1 AND ss.amount > 0.01
        ORDER BY ss.amount DESC
        LIMIT 10
      `, [groupId]);

      return result.rows;
    } finally {
      client.release();
    }
  }

  // Get real expense analytics
  async getExpenseAnalytics(groupId, timeRange = 'thisMonth') {
    const client = await this.pool.connect();
    try {
      let dateFilter = '';
      if (timeRange === 'thisMonth') {
        dateFilter = "AND e.created_at >= date_trunc('month', CURRENT_DATE)";
      } else if (timeRange === 'thisWeek') {
        dateFilter = "AND e.created_at >= date_trunc('week', CURRENT_DATE)";
      } else if (timeRange === 'last30Days') {
        dateFilter = "AND e.created_at >= CURRENT_DATE - INTERVAL '30 days'";
      }

      // Total spending
      const totalResult = await client.query(`
        SELECT 
          COALESCE(SUM(amount_total), 0) as total_spent,
          COUNT(*) as expense_count,
          COALESCE(AVG(amount_total), 0) as avg_expense
        FROM expenses_new e
        WHERE group_id = $1 AND deleted_at IS NULL ${dateFilter}
      `, [groupId]);

      // Category breakdown
      const categoryResult = await client.query(`
        SELECT 
          category,
          SUM(amount_total) as total,
          COUNT(*) as count
        FROM expenses_new e
        WHERE group_id = $1 AND deleted_at IS NULL ${dateFilter}
        GROUP BY category
        ORDER BY total DESC
      `, [groupId]);

      // Member spending
      const memberResult = await client.query(`
        SELECT 
          u.name,
          u.id as user_id,
          COALESCE(SUM(ep.amount_paid), 0) as total_paid,
          COUNT(DISTINCT e.id) as expenses_paid
        FROM users u
        LEFT JOIN expense_payers ep ON u.id = ep.user_id
        LEFT JOIN expenses_new e ON ep.expense_id = e.id AND e.group_id = $1 AND e.deleted_at IS NULL ${dateFilter}
        WHERE u.group_code = (SELECT join_code FROM groups WHERE group_id = $1)
        GROUP BY u.id, u.name
        ORDER BY total_paid DESC
      `, [groupId]);

      return {
        total: totalResult.rows[0],
        categories: categoryResult.rows,
        members: memberResult.rows,
        timeRange
      };
    } finally {
      client.release();
    }
  }

  // Get real activities
  async getActivities(groupId, limit = 50) {
    const client = await this.pool.connect();
    try {
      const result = await client.query(`
        SELECT 
          ea.id,
          ea.activity_type as type,
          ea.description,
          ea.created_at,
          u.name as user_name,
          ea.metadata
        FROM expense_activities ea
        JOIN users u ON ea.user_id = u.id
        WHERE ea.group_id = $1
        ORDER BY ea.created_at DESC
        LIMIT $2
      `, [groupId, limit]);

      return result.rows;
    } finally {
      client.release();
    }
  }

  // Create real expense with proper accounting
  async createExpense(groupId, userId, expenseData) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      const { description, amount, category, participants, notes, currency } = expenseData;

      // Create expense
      const expenseResult = await client.query(`
        INSERT INTO expenses_new (
          group_id, description, category, currency, amount_total, 
          created_by, notes
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *
      `, [groupId, description, category, currency, amount, userId, notes]);

      const expense = expenseResult.rows[0];

      // Add payer
      await client.query(`
        INSERT INTO expense_payers (expense_id, user_id, amount_paid)
        VALUES ($1, $2, $3)
      `, [expense.id, userId, amount]);

      // Calculate and add participants
      const shareAmount = parseFloat(amount) / participants.length;
      
      for (const participant of participants) {
        await client.query(`
          INSERT INTO expense_participants (
            expense_id, user_id, share_type, share_value, final_share_amount
          )
          VALUES ($1, $2, 'equal', 1, $3)
        `, [expense.id, participant.user_id, shareAmount]);
      }

      // Update ledger
      await this.updateLedgerAndBalances(client, groupId, expense.id, userId, amount, participants, shareAmount, currency);

      // Log activity
      await client.query(`
        INSERT INTO expense_activities (
          group_id, user_id, activity_type, entity_type, entity_id, description
        ) VALUES ($1, $2, 'expense_added', 'expense', $3, $4)
      `, [groupId, userId, expense.id, `Added expense: ${description} ($${amount})`]);

      await client.query('COMMIT');
      return expense;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Update ledger and balances with real data
  async updateLedgerAndBalances(client, groupId, expenseId, payerId, amount, participants, shareAmount, currency) {
    // Add ledger entries
    await client.query(`
      INSERT INTO ledger (group_id, expense_id, user_id, direction, amount, currency, kind)
      VALUES ($1, $2, $3, 'credit', $4, $5, 'expense')
    `, [groupId, expenseId, payerId, amount, currency]);

    for (const participant of participants) {
      await client.query(`
        INSERT INTO ledger (group_id, expense_id, user_id, direction, amount, currency, kind)
        VALUES ($1, $2, $3, 'debit', $4, $5, 'expense')
      `, [groupId, expenseId, participant.user_id, shareAmount, currency]);
    }

    // Update user balances
    const affectedUsers = [payerId, ...participants.map(p => p.user_id)];
    for (const userId of [...new Set(affectedUsers)]) {
      await client.query(`
        INSERT INTO user_balances (group_id, user_id, net_amount)
        SELECT 
          $1, $2,
          COALESCE(SUM(
            CASE 
              WHEN direction = 'credit' THEN amount
              WHEN direction = 'debit' THEN -amount
            END
          ), 0)
        FROM ledger
        WHERE group_id = $1 AND user_id = $2
        ON CONFLICT (group_id, user_id)
        DO UPDATE SET 
          net_amount = EXCLUDED.net_amount,
          updated_at = NOW()
      `, [groupId, userId]);
    }
  }

  // Record real settlement
  async recordSettlement(groupId, fromUserId, toUserId, amount) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // Create settlement record
      const settlementResult = await client.query(`
        INSERT INTO settlements (
          group_id, from_user_id, to_user_id, amount, created_by, status
        )
        VALUES ($1, $2, $3, $4, $5, 'confirmed')
        RETURNING *
      `, [groupId, fromUserId, toUserId, amount, fromUserId]);

      // Add ledger entries
      await client.query(`
        INSERT INTO ledger (group_id, user_id, direction, amount, currency, kind)
        VALUES 
          ($1, $2, 'debit', $3, 'USD', 'settlement'),
          ($1, $4, 'credit', $3, 'USD', 'settlement')
      `, [groupId, fromUserId, amount, toUserId]);

      // Update balances
      for (const userId of [fromUserId, toUserId]) {
        await client.query(`
          INSERT INTO user_balances (group_id, user_id, net_amount)
          SELECT 
            $1, $2,
            COALESCE(SUM(
              CASE 
                WHEN direction = 'credit' THEN amount
                WHEN direction = 'debit' THEN -amount
              END
            ), 0)
          FROM ledger
          WHERE group_id = $1 AND user_id = $2
          ON CONFLICT (group_id, user_id)
          DO UPDATE SET 
            net_amount = EXCLUDED.net_amount,
            updated_at = NOW()
        `, [groupId, userId]);
      }

      // Log activity
      const toUserResult = await client.query('SELECT name FROM users WHERE id = $1', [toUserId]);
      const toUserName = toUserResult.rows[0]?.name || 'Unknown';
      
      await client.query(`
        INSERT INTO expense_activities (
          group_id, user_id, activity_type, entity_type, entity_id, description
        ) VALUES ($1, $2, 'settlement', 'settlement', $3, $4)
      `, [groupId, fromUserId, settlementResult.rows[0].id, `Settled $${amount} with ${toUserName}`]);

      await client.query('COMMIT');
      return settlementResult.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

module.exports = RealExpenseService;