const crypto = require('crypto');

class LedgerService {
  constructor(pool) {
    this.pool = pool;
  }

  // Calculate equal split with deterministic rounding
  calculateEqualSplit(totalCents, participantIds) {
    const numParticipants = participantIds.length;
    const baseAmount = Math.floor(totalCents / numParticipants);
    const remainder = totalCents % numParticipants;
    
    // Sort participant IDs for deterministic rounding
    const sortedIds = [...participantIds].sort((a, b) => a - b);
    
    const shares = [];
    const roundingAdjustments = [];
    
    sortedIds.forEach((userId, index) => {
      const adjustment = index < remainder ? 1 : 0;
      const amount = baseAmount + adjustment;
      
      shares.push({
        user_id: userId,
        share_type: 'equal',
        amount_cents: amount
      });
      
      if (adjustment > 0) {
        roundingAdjustments.push({
          user_id: userId,
          adjustment_cents: adjustment
        });
      }
    });
    
    return { shares, roundingAdjustments };
  }

  // Post expense to ledger (double-entry)
  async postExpenseToLedger(client, groupId, expenseId, paidBy, shares, currency) {
    const totalPaid = shares.reduce((sum, share) => sum + share.amount_cents, 0);
    
    // CREDIT entry for payer
    await client.query(`
      INSERT INTO ledger_entries (group_id, expense_id, entry_type, user_id, direction, amount_cents, currency)
      VALUES ($1, $2, 'EXPENSE', $3, 'CREDIT', $4, $5)
    `, [groupId, expenseId, paidBy, totalPaid, currency]);
    
    // DEBIT entries for participants
    for (const share of shares) {
      await client.query(`
        INSERT INTO ledger_entries (group_id, expense_id, entry_type, user_id, direction, amount_cents, currency)
        VALUES ($1, $2, 'EXPENSE', $3, 'DEBIT', $4, $5)
      `, [groupId, expenseId, share.user_id, share.amount_cents, currency]);
    }
  }

  // Post reversal entries for deleted expense
  async postReversalEntries(client, groupId, expenseId) {
    // Get original entries
    const originalEntries = await client.query(`
      SELECT user_id, direction, amount_cents, currency
      FROM ledger_entries
      WHERE group_id = $1 AND expense_id = $2 AND entry_type = 'EXPENSE'
    `, [groupId, expenseId]);
    
    // Create reversal entries with flipped direction
    for (const entry of originalEntries.rows) {
      const reversedDirection = entry.direction === 'CREDIT' ? 'DEBIT' : 'CREDIT';
      
      await client.query(`
        INSERT INTO ledger_entries (group_id, expense_id, entry_type, user_id, direction, amount_cents, currency)
        VALUES ($1, $2, 'REVERSAL', $3, $4, $5, $6)
      `, [groupId, expenseId, entry.user_id, reversedDirection, entry.amount_cents, entry.currency]);
    }
  }

  // Calculate balances from ledger
  async calculateBalances(client, groupId, userId = null) {
    let query = `
      SELECT 
        user_id,
        SUM(CASE WHEN direction = 'CREDIT' THEN amount_cents ELSE -amount_cents END) as net_cents
      FROM ledger_entries
      WHERE group_id = $1
    `;
    
    const params = [groupId];
    
    if (userId) {
      query += ` AND user_id = $2`;
      params.push(userId);
    }
    
    query += ` GROUP BY user_id ORDER BY net_cents DESC`;
    
    const result = await client.query(query, params);
    return result.rows;
  }

  // Validate ledger invariant (sum should be zero)
  async validateLedgerInvariant(client, groupId, currency) {
    const result = await client.query(`
      SELECT SUM(CASE WHEN direction = 'CREDIT' THEN amount_cents ELSE -amount_cents END) as total
      FROM ledger_entries
      WHERE group_id = $1 AND currency = $2
    `, [groupId, currency]);
    
    const total = parseInt(result.rows[0].total) || 0;
    if (total !== 0) {
      throw new Error(`Ledger invariant violation: sum is ${total}, expected 0`);
    }
    
    return true;
  }

  // Generate request hash for idempotency
  generateRequestHash(data) {
    return crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
  }

  // Check idempotency
  async checkIdempotency(client, idempotencyKey, requestData) {
    if (!idempotencyKey) return null;
    
    const requestHash = this.generateRequestHash(requestData);
    
    const result = await client.query(`
      SELECT response_data FROM idempotency_keys
      WHERE key = $1 AND request_hash = $2 AND expires_at > NOW()
    `, [idempotencyKey, requestHash]);
    
    return result.rows[0]?.response_data || null;
  }

  // Store idempotency result
  async storeIdempotencyResult(client, idempotencyKey, requestData, responseData) {
    if (!idempotencyKey) return;
    
    const requestHash = this.generateRequestHash(requestData);
    
    await client.query(`
      INSERT INTO idempotency_keys (key, request_hash, response_data)
      VALUES ($1, $2, $3)
      ON CONFLICT (key) DO UPDATE SET
        request_hash = EXCLUDED.request_hash,
        response_data = EXCLUDED.response_data,
        created_at = NOW(),
        expires_at = NOW() + INTERVAL '24 hours'
    `, [idempotencyKey, requestHash, responseData]);
  }

  // Record activity event
  async recordActivity(client, groupId, actorUserId, verb, subjectId = null, metadata = {}) {
    await client.query(`
      INSERT INTO activity_events (group_id, actor_user_id, verb, subject_id, metadata)
      VALUES ($1, $2, $3, $4, $5)
    `, [groupId, actorUserId, verb, subjectId, metadata]);
  }
}

module.exports = LedgerService;