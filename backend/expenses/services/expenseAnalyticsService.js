class ExpenseAnalyticsService {
  static async getCategoryBreakdown(groupCode, timeRange = 'all') {
    try {
      let dateFilter = '';
      const now = new Date();
      
      switch (timeRange) {
        case 'week':
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          dateFilter = `AND created_at >= '${weekAgo.toISOString()}'`;
          break;
        case 'month':
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          dateFilter = `AND created_at >= '${monthAgo.toISOString()}'`;
          break;
        case 'year':
          const yearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
          dateFilter = `AND created_at >= '${yearAgo.toISOString()}'`;
          break;
      }

      const query = `
        SELECT 
          category,
          COUNT(*) as expense_count,
          SUM(amount) as total_amount,
          AVG(amount) as avg_amount
        FROM expenses 
        WHERE group_code = $1 ${dateFilter}
        GROUP BY category
        ORDER BY total_amount DESC
      `;
      
      const result = await global.pool.query(query, [groupCode]);
      return result.rows;
    } catch (error) {
      console.error('Error in getCategoryBreakdown:', error);
      throw error;
    }
  }

  static async getSpendingTrends(groupCode, timeRange = 'month') {
    try {
      let dateFormat = 'YYYY-MM-DD';
      let dateInterval = '1 day';
      
      switch (timeRange) {
        case 'week':
          dateFormat = 'YYYY-MM-DD';
          dateInterval = '1 day';
          break;
        case 'month':
          dateFormat = 'YYYY-MM-DD';
          dateInterval = '1 day';
          break;
        case 'year':
          dateFormat = 'YYYY-MM';
          dateInterval = '1 month';
          break;
      }

      const query = `
        SELECT 
          TO_CHAR(created_at, '${dateFormat}') as date,
          COUNT(*) as expense_count,
          SUM(amount) as total_amount
        FROM expenses 
        WHERE group_code = $1 
        AND created_at >= NOW() - INTERVAL '1 ${timeRange}'
        GROUP BY TO_CHAR(created_at, '${dateFormat}')
        ORDER BY date
      `;
      
      const result = await global.pool.query(query, [groupCode]);
      return result.rows;
    } catch (error) {
      console.error('Error in getSpendingTrends:', error);
      throw error;
    }
  }

  static async getUserSpendingStats(groupCode) {
    try {
      const query = `
        SELECT 
          u.id,
          u.name,
          COUNT(e.id) as expenses_created,
          SUM(e.amount) as total_paid,
          AVG(e.amount) as avg_expense
        FROM users u
        LEFT JOIN expenses e ON u.id = e.paid_by AND e.group_code = $1
        WHERE u.group_code = $1
        GROUP BY u.id, u.name
        ORDER BY total_paid DESC NULLS LAST
      `;
      
      const result = await global.pool.query(query, [groupCode]);
      return result.rows.map(row => ({
        ...row,
        total_paid: parseFloat(row.total_paid || 0),
        avg_expense: parseFloat(row.avg_expense || 0),
        expenses_created: parseInt(row.expenses_created || 0)
      }));
    } catch (error) {
      console.error('Error in getUserSpendingStats:', error);
      throw error;
    }
  }
}

module.exports = ExpenseAnalyticsService;