const LedgerService = require('./ledgerService');
const SettlementService = require('./settlementService');

class BalanceSnapshotService {
  constructor(pool) {
    this.pool = pool;
    this.ledgerService = new LedgerService(pool);
    this.settlementService = new SettlementService(pool);
  }

  // Create balance snapshot for a group
  async createSnapshot(groupId, asOfDate = new Date()) {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const snapshotDate = asOfDate.toISOString().split('T')[0];
      
      // Calculate user balances
      const userBalances = await this.ledgerService.calculateBalances(client, groupId);
      
      // Calculate pairwise balances
      const pairwiseBalances = await this.settlementService.calculatePairwiseBalances(client, groupId);
      
      // Store snapshot
      await client.query(`
        INSERT INTO balance_snapshots (group_id, as_of_date, per_user_balances_json, per_pair_balances_json)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (group_id, as_of_date)
        DO UPDATE SET
          per_user_balances_json = EXCLUDED.per_user_balances_json,
          per_pair_balances_json = EXCLUDED.per_pair_balances_json,
          created_at = NOW()
      `, [
        groupId,
        snapshotDate,
        JSON.stringify(userBalances),
        JSON.stringify(pairwiseBalances)
      ]);
      
      await client.query('COMMIT');
      
      console.log(`✅ Created balance snapshot for group ${groupId} as of ${snapshotDate}`);
      return { groupId, asOfDate: snapshotDate, userBalances, pairwiseBalances };
      
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Get optimized balances (snapshot + incremental)
  async getOptimizedBalances(groupId) {
    const client = await this.pool.connect();
    
    try {
      // Get latest snapshot
      const snapshotResult = await client.query(`
        SELECT * FROM balance_snapshots
        WHERE group_id = $1
        ORDER BY as_of_date DESC
        LIMIT 1
      `, [groupId]);
      
      if (snapshotResult.rows.length === 0) {
        // No snapshot, calculate from scratch
        return await this.ledgerService.calculateBalances(client, groupId);
      }
      
      const snapshot = snapshotResult.rows[0];
      const snapshotDate = new Date(snapshot.as_of_date + 'T23:59:59Z');
      
      // Get ledger entries since snapshot
      const incrementalResult = await client.query(`
        SELECT 
          user_id,
          SUM(CASE WHEN direction = 'CREDIT' THEN amount_cents ELSE -amount_cents END) as net_cents_delta
        FROM ledger_entries
        WHERE group_id = $1 AND created_at > $2
        GROUP BY user_id
      `, [groupId, snapshotDate]);
      
      // Merge snapshot with incremental changes
      const snapshotBalances = JSON.parse(snapshot.per_user_balances_json);
      const balanceMap = new Map(snapshotBalances.map(b => [b.user_id, b.net_cents]));
      
      // Apply incremental changes
      for (const delta of incrementalResult.rows) {
        const currentBalance = balanceMap.get(delta.user_id) || 0;
        balanceMap.set(delta.user_id, currentBalance + parseInt(delta.net_cents_delta));
      }
      
      // Convert back to array format
      const finalBalances = Array.from(balanceMap.entries())
        .map(([user_id, net_cents]) => ({ user_id, net_cents }))
        .filter(b => b.net_cents !== 0)
        .sort((a, b) => b.net_cents - a.net_cents);
      
      return finalBalances;
      
    } finally {
      client.release();
    }
  }

  // Get optimized pairwise balances
  async getOptimizedPairwiseBalances(groupId) {
    const client = await this.pool.connect();
    
    try {
      // Get latest snapshot
      const snapshotResult = await client.query(`
        SELECT * FROM balance_snapshots
        WHERE group_id = $1
        ORDER BY as_of_date DESC
        LIMIT 1
      `, [groupId]);
      
      if (snapshotResult.rows.length === 0) {
        // No snapshot, calculate from scratch
        return await this.settlementService.calculatePairwiseBalances(client, groupId);
      }
      
      const snapshot = snapshotResult.rows[0];
      const snapshotDate = new Date(snapshot.as_of_date + 'T23:59:59Z');
      
      // Check if there are recent changes
      const recentChangesResult = await client.query(`
        SELECT COUNT(*) as count
        FROM ledger_entries
        WHERE group_id = $1 AND created_at > $2
      `, [groupId, snapshotDate]);
      
      const recentChanges = parseInt(recentChangesResult.rows[0].count);
      
      if (recentChanges === 0) {
        // No changes since snapshot, return cached data
        return JSON.parse(snapshot.per_pair_balances_json);
      }
      
      // Recalculate if there are recent changes
      return await this.settlementService.calculatePairwiseBalances(client, groupId);
      
    } finally {
      client.release();
    }
  }

  // Create snapshots for all active groups (cron job)
  async createAllSnapshots() {
    const client = await this.pool.connect();
    
    try {
      // Get all groups with recent activity
      const groupsResult = await client.query(`
        SELECT DISTINCT eg.id, eg.name
        FROM expense_groups eg
        JOIN ledger_entries le ON eg.id = le.group_id
        WHERE le.created_at > NOW() - INTERVAL '7 days'
      `);
      
      const results = [];
      
      for (const group of groupsResult.rows) {
        try {
          const snapshot = await this.createSnapshot(group.id);
          results.push({ groupId: group.id, status: 'success', snapshot });
        } catch (error) {
          console.error(`Failed to create snapshot for group ${group.id}:`, error);
          results.push({ groupId: group.id, status: 'error', error: error.message });
        }
      }
      
      return results;
      
    } finally {
      client.release();
    }
  }

  // Cleanup old snapshots (keep last 30 days)
  async cleanupOldSnapshots() {
    const client = await this.pool.connect();
    
    try {
      const result = await client.query(`
        DELETE FROM balance_snapshots
        WHERE as_of_date < CURRENT_DATE - INTERVAL '30 days'
      `);
      
      console.log(`🧹 Cleaned up ${result.rowCount} old balance snapshots`);
      return result.rowCount;
      
    } finally {
      client.release();
    }
  }
}

module.exports = BalanceSnapshotService;