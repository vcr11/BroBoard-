class SettlementService {
  constructor(pool) {
    this.pool = pool;
  }

  // Calculate pairwise balances from ledger
  async calculatePairwiseBalances(client, groupId) {
    // Get all ledger entries for the group
    const ledgerResult = await client.query(`
      SELECT 
        le.user_id,
        le.direction,
        le.amount_cents,
        le.expense_id,
        le.settlement_id,
        COALESCE(ee.paid_by, s.from_user_id) as payer_id
      FROM ledger_entries le
      LEFT JOIN expense_expenses ee ON le.expense_id = ee.id
      LEFT JOIN settlements s ON le.settlement_id = s.id
      WHERE le.group_id = $1
      ORDER BY le.created_at
    `, [groupId]);

    const pairwiseMap = new Map();
    
    // Process each ledger entry to build pairwise relationships
    for (const entry of ledgerResult.rows) {
      if (entry.expense_id) {
        // For expenses: participants owe the payer
        if (entry.direction === 'DEBIT' && entry.user_id !== entry.payer_id) {
          const key = `${entry.user_id}->${entry.payer_id}`;
          pairwiseMap.set(key, (pairwiseMap.get(key) || 0) + entry.amount_cents);
        }
      } else if (entry.settlement_id) {
        // For settlements: reduce the owed amount
        if (entry.direction === 'DEBIT') {
          const key = `${entry.user_id}->${entry.payer_id}`;
          pairwiseMap.set(key, (pairwiseMap.get(key) || 0) - entry.amount_cents);
        }
      }
    }

    // Convert to netted pairs (only one direction per pair)
    const pairs = [];
    const processed = new Set();

    for (const [key, amount] of pairwiseMap.entries()) {
      if (amount === 0) continue;
      
      const [fromId, toId] = key.split('->').map(id => parseInt(id));
      const reverseKey = `${toId}->${fromId}`;
      
      if (processed.has(key) || processed.has(reverseKey)) continue;
      
      const reverseAmount = pairwiseMap.get(reverseKey) || 0;
      const netAmount = amount - reverseAmount;
      
      if (netAmount > 0) {
        pairs.push({
          from_user_id: fromId,
          to_user_id: toId,
          amount_cents: netAmount
        });
      } else if (netAmount < 0) {
        pairs.push({
          from_user_id: toId,
          to_user_id: fromId,
          amount_cents: Math.abs(netAmount)
        });
      }
      
      processed.add(key);
      processed.add(reverseKey);
    }

    return pairs;
  }

  // Generate settlement suggestions using greedy algorithm
  async generateSettlementSuggestions(client, groupId, options = {}) {
    const { minAmountCents = 1, maxTransfers = 50 } = options;
    
    // Get net balances for all users
    const balancesResult = await client.query(`
      SELECT 
        user_id,
        SUM(CASE WHEN direction = 'CREDIT' THEN amount_cents ELSE -amount_cents END) as net_cents
      FROM ledger_entries
      WHERE group_id = $1
      GROUP BY user_id
      HAVING SUM(CASE WHEN direction = 'CREDIT' THEN amount_cents ELSE -amount_cents END) != 0
      ORDER BY net_cents DESC
    `, [groupId]);

    const balances = balancesResult.rows;
    if (balances.length === 0) {
      return []; // All settled up
    }

    // Separate creditors (positive) and debtors (negative)
    const creditors = balances.filter(b => b.net_cents > 0)
      .sort((a, b) => b.net_cents - a.net_cents); // Desc by amount
    
    const debtors = balances.filter(b => b.net_cents < 0)
      .map(b => ({ ...b, net_cents: Math.abs(b.net_cents) }))
      .sort((a, b) => b.net_cents - a.net_cents); // Desc by amount owed

    const suggestions = [];
    let transferCount = 0;

    // Greedy matching algorithm
    while (creditors.length > 0 && debtors.length > 0 && transferCount < maxTransfers) {
      const creditor = creditors[0];
      const debtor = debtors[0];
      
      const transferAmount = Math.min(creditor.net_cents, debtor.net_cents);
      
      if (transferAmount >= minAmountCents) {
        suggestions.push({
          from_user_id: debtor.user_id,
          to_user_id: creditor.user_id,
          amount_cents: transferAmount
        });
        
        transferCount++;
      }
      
      // Update balances
      creditor.net_cents -= transferAmount;
      debtor.net_cents -= transferAmount;
      
      // Remove if settled
      if (creditor.net_cents === 0) {
        creditors.shift();
      }
      if (debtor.net_cents === 0) {
        debtors.shift();
      }
    }

    return suggestions;
  }

  // Post settlement to ledger
  async postSettlementToLedger(client, groupId, settlementId, fromUserId, toUserId, amountCents, currency) {
    // DEBIT the payer (from_user_id)
    await client.query(`
      INSERT INTO ledger_entries (group_id, settlement_id, entry_type, user_id, direction, amount_cents, currency)
      VALUES ($1, $2, 'SETTLEMENT', $3, 'DEBIT', $4, $5)
    `, [groupId, settlementId, fromUserId, amountCents, currency]);
    
    // CREDIT the payee (to_user_id)
    await client.query(`
      INSERT INTO ledger_entries (group_id, settlement_id, entry_type, user_id, direction, amount_cents, currency)
      VALUES ($1, $2, 'SETTLEMENT', $3, 'CREDIT', $4, $5)
    `, [groupId, settlementId, toUserId, amountCents, currency]);
  }

  // Post reversal entries for deleted settlement
  async postSettlementReversalEntries(client, groupId, settlementId) {
    // Get original settlement entries
    const originalEntries = await client.query(`
      SELECT user_id, direction, amount_cents, currency
      FROM ledger_entries
      WHERE group_id = $1 AND settlement_id = $2 AND entry_type = 'SETTLEMENT'
    `, [groupId, settlementId]);
    
    // Create reversal entries with flipped direction
    for (const entry of originalEntries.rows) {
      const reversedDirection = entry.direction === 'CREDIT' ? 'DEBIT' : 'CREDIT';
      
      await client.query(`
        INSERT INTO ledger_entries (group_id, settlement_id, entry_type, user_id, direction, amount_cents, currency)
        VALUES ($1, $2, 'REVERSAL', $3, $4, $5, $6)
      `, [groupId, settlementId, entry.user_id, reversedDirection, entry.amount_cents, entry.currency]);
    }
  }

  // Apply multiple settlement suggestions atomically
  async applySettlementSuggestions(client, groupId, suggestions, createdBy, currency) {
    const createdSettlements = [];
    
    for (const suggestion of suggestions) {
      // Create settlement record
      const settlementResult = await client.query(`
        INSERT INTO settlements (
          group_id, from_user_id, to_user_id, amount_cents, 
          currency, method, created_by
        )
        VALUES ($1, $2, $3, $4, $5, 'suggested', $6)
        RETURNING *
      `, [
        groupId, 
        suggestion.from_user_id, 
        suggestion.to_user_id, 
        suggestion.amount_cents,
        currency,
        createdBy
      ]);
      
      const settlement = settlementResult.rows[0];
      createdSettlements.push(settlement);
      
      // Post to ledger
      await this.postSettlementToLedger(
        client, 
        groupId, 
        settlement.id, 
        suggestion.from_user_id, 
        suggestion.to_user_id, 
        suggestion.amount_cents, 
        currency
      );
    }
    
    return createdSettlements;
  }
}

module.exports = SettlementService;