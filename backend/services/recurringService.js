const SplitCalculator = require('./splitCalculator');
const LedgerService = require('./ledgerService');

class RecurringService {
  constructor(pool) {
    this.pool = pool;
    this.ledgerService = new LedgerService(pool);
  }

  // Calculate next fire date based on frequency
  calculateNextFireDate(rule, fromDate = new Date()) {
    const date = new Date(fromDate);
    
    switch (rule.frequency) {
      case 'daily':
        date.setDate(date.getDate() + 1);
        break;
        
      case 'weekly':
        if (rule.byweekday && rule.byweekday.length > 0) {
          // Find next occurrence of specified weekdays
          const currentDay = date.getDay(); // 0=Sunday, 1=Monday, etc.
          const targetDays = rule.byweekday.map(d => (d + 1) % 7); // Convert to JS format
          
          let daysToAdd = 1;
          while (daysToAdd <= 7) {
            const testDate = new Date(date);
            testDate.setDate(testDate.getDate() + daysToAdd);
            if (targetDays.includes(testDate.getDay())) {
              date.setDate(date.getDate() + daysToAdd);
              break;
            }
            daysToAdd++;
          }
        } else {
          date.setDate(date.getDate() + 7);
        }
        break;
        
      case 'monthly':
        if (rule.bymonthday && rule.bymonthday.length > 0) {
          // Find next occurrence of specified month days
          const currentDay = date.getDate();
          const targetDays = rule.bymonthday.sort((a, b) => a - b);
          
          let nextDay = targetDays.find(day => day > currentDay);
          if (nextDay) {
            date.setDate(nextDay);
          } else {
            // Next month, first target day
            date.setMonth(date.getMonth() + 1);
            date.setDate(targetDays[0]);
          }
        } else {
          date.setMonth(date.getMonth() + 1);
        }
        break;
        
      default:
        throw new Error(`Unsupported frequency: ${rule.frequency}`);
    }
    
    return date;
  }

  // Generate period key for idempotency
  generatePeriodKey(ruleId, fireDate) {
    const year = fireDate.getFullYear();
    const month = String(fireDate.getMonth() + 1).padStart(2, '0');
    const day = String(fireDate.getDate()).padStart(2, '0');
    return `${ruleId}:${year}-${month}-${day}`;
  }

  // Create recurring rule
  async createRecurringRule(groupId, userId, ruleData) {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const {
        title,
        amount_cents,
        category = 'general',
        split_mode = 'equal',
        participants,
        paid_by,
        payers,
        frequency,
        byweekday,
        bymonthday,
        start_date,
        end_date,
        timezone = 'UTC',
        notes
      } = ruleData;
      
      // Validation
      if (!title || !amount_cents || !participants || !frequency) {
        throw new Error('Missing required fields');
      }
      
      // Get group currency
      const groupResult = await client.query(`
        SELECT base_currency FROM expense_groups WHERE id = $1
      `, [groupId]);
      
      const currency = groupResult.rows[0].base_currency;
      
      // Calculate next fire date
      const startDate = new Date(start_date);
      const nextFireAt = this.calculateNextFireDate({
        frequency,
        byweekday,
        bymonthday
      }, startDate);
      
      // Create rule
      const ruleResult = await client.query(`
        INSERT INTO recurring_rules (
          group_id, created_by, title, amount_cents, currency, category,
          split_mode, participants, paid_by, payers, frequency, byweekday,
          bymonthday, start_date, end_date, next_fire_at, timezone, notes
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
        RETURNING *
      `, [
        groupId, userId, title, amount_cents, currency, category,
        split_mode, JSON.stringify(participants), paid_by, 
        payers ? JSON.stringify(payers) : null, frequency,
        byweekday, bymonthday, start_date, end_date, nextFireAt, timezone, notes
      ]);
      
      await client.query('COMMIT');
      return ruleResult.rows[0];
      
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Fire recurring rule (create expense)
  async fireRecurringRule(ruleId) {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Get rule
      const ruleResult = await client.query(`
        SELECT * FROM recurring_rules
        WHERE id = $1 AND status = 'active' AND next_fire_at <= NOW()
      `, [ruleId]);
      
      if (ruleResult.rows.length === 0) {
        throw new Error('Rule not found or not ready to fire');
      }
      
      const rule = ruleResult.rows[0];
      
      // Check if already fired for this period (idempotency)
      const periodKey = this.generatePeriodKey(ruleId, rule.next_fire_at);
      const existingExpenseResult = await client.query(`
        SELECT id FROM expense_expenses
        WHERE group_id = $1 AND notes LIKE $2
      `, [rule.group_id, `%recurring:${periodKey}%`]);
      
      if (existingExpenseResult.rows.length > 0) {
        console.log(`Recurring rule ${ruleId} already fired for period ${periodKey}`);
        return null;
      }
      
      // Parse participants and payers
      const participants = JSON.parse(rule.participants);
      const payers = rule.payers ? JSON.parse(rule.payers) : null;
      
      // Calculate shares
      const { shares, roundingAdjustments } = SplitCalculator.calculate(
        rule.split_mode,
        rule.amount_cents,
        participants
      );
      
      // Create expense
      const expenseResult = await client.query(`
        INSERT INTO expense_expenses (
          group_id, description, category, currency, total_amount_cents,
          paid_by, date, notes, created_by, split_mode, paid_by_multi
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING *
      `, [
        rule.group_id,
        `${rule.title} (Recurring)`,
        rule.category,
        rule.currency,
        rule.amount_cents,
        payers ? null : rule.paid_by,
        rule.next_fire_at.toISOString().split('T')[0],
        `Auto-generated from recurring rule. recurring:${periodKey}`,
        rule.created_by,
        rule.split_mode,
        !!payers
      ]);
      
      const expense = expenseResult.rows[0];
      
      // Create expense shares
      for (const share of shares) {
        await client.query(`
          INSERT INTO expense_shares (expense_id, user_id, share_type, value, amount_cents)
          VALUES ($1, $2, $3, $4, $5)
        `, [expense.id, share.user_id, share.share_type, share.value, share.amount_cents]);
      }
      
      // Create expense payers if multi-payer
      const actualPayers = payers || [{ user_id: rule.paid_by, payer_amount_cents: rule.amount_cents }];
      
      if (payers) {
        for (const payer of payers) {
          await client.query(`
            INSERT INTO expense_payers (expense_id, user_id, payer_amount_cents)
            VALUES ($1, $2, $3)
          `, [expense.id, payer.user_id, payer.payer_amount_cents]);
        }
      }
      
      // Post to ledger
      await this.postExpenseToLedger(client, rule.group_id, expense.id, actualPayers, shares, rule.currency);
      
      // Update rule's next fire date
      const nextFireAt = this.calculateNextFireDate(rule, rule.next_fire_at);
      
      // Check if rule should end
      let shouldPause = false;
      if (rule.end_date && nextFireAt > new Date(rule.end_date)) {
        shouldPause = true;
      }
      
      await client.query(`
        UPDATE recurring_rules
        SET 
          next_fire_at = $1,
          status = $2,
          updated_at = NOW()
        WHERE id = $3
      `, [shouldPause ? null : nextFireAt, shouldPause ? 'paused' : 'active', ruleId]);
      
      // Record activity
      await this.ledgerService.recordActivity(
        client,
        rule.group_id,
        rule.created_by,
        'expense_created',
        expense.id,
        {
          recurring_rule_id: ruleId,
          period_key: periodKey,
          auto_generated: true
        }
      );
      
      await client.query('COMMIT');
      
      return {
        expense,
        shares,
        rounding_adjustments: roundingAdjustments,
        recurring_rule_id: ruleId,
        period_key: periodKey
      };
      
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Helper function for ledger posting
  async postExpenseToLedger(client, groupId, expenseId, payers, shares, currency) {
    // CREDIT entries for payers
    for (const payer of payers) {
      await client.query(`
        INSERT INTO ledger_entries (group_id, expense_id, entry_type, user_id, direction, amount_cents, currency)
        VALUES ($1, $2, 'EXPENSE', $3, 'CREDIT', $4, $5)
      `, [groupId, expenseId, payer.user_id, payer.payer_amount_cents, currency]);
    }
    
    // DEBIT entries for participants
    for (const share of shares) {
      await client.query(`
        INSERT INTO ledger_entries (group_id, expense_id, entry_type, user_id, direction, amount_cents, currency)
        VALUES ($1, $2, 'EXPENSE', $3, 'DEBIT', $4, $5)
      `, [groupId, expenseId, share.user_id, share.amount_cents, currency]);
    }
  }

  // Preview upcoming occurrences
  async previewRecurringRule(ruleId, count = 6) {
    const client = await this.pool.connect();
    
    try {
      const ruleResult = await client.query(`
        SELECT * FROM recurring_rules WHERE id = $1
      `, [ruleId]);
      
      if (ruleResult.rows.length === 0) {
        throw new Error('Rule not found');
      }
      
      const rule = ruleResult.rows[0];
      const participants = JSON.parse(rule.participants);
      
      // Calculate shares for preview
      const { shares } = SplitCalculator.calculate(
        rule.split_mode,
        rule.amount_cents,
        participants
      );
      
      // Generate next N occurrences
      const occurrences = [];
      let currentDate = new Date(rule.next_fire_at);
      
      for (let i = 0; i < count; i++) {
        if (rule.end_date && currentDate > new Date(rule.end_date)) {
          break;
        }
        
        occurrences.push({
          date: currentDate.toISOString().split('T')[0],
          amount_cents: rule.amount_cents,
          shares: shares.map(share => ({
            user_id: share.user_id,
            amount_cents: share.amount_cents
          }))
        });
        
        currentDate = this.calculateNextFireDate(rule, currentDate);
      }
      
      return {
        rule: {
          id: rule.id,
          title: rule.title,
          amount_cents: rule.amount_cents,
          frequency: rule.frequency,
          status: rule.status
        },
        occurrences
      };
      
    } finally {
      client.release();
    }
  }

  // Process all due recurring rules (cron job)
  async processDueRules() {
    const client = await this.pool.connect();
    
    try {
      const rulesResult = await client.query(`
        SELECT id FROM recurring_rules
        WHERE status = 'active' AND next_fire_at <= NOW()
        ORDER BY next_fire_at
      `);
      
      const results = [];
      
      for (const rule of rulesResult.rows) {
        try {
          const result = await this.fireRecurringRule(rule.id);
          results.push({ ruleId: rule.id, status: 'success', result });
        } catch (error) {
          console.error(`Failed to fire recurring rule ${rule.id}:`, error);
          results.push({ ruleId: rule.id, status: 'error', error: error.message });
        }
      }
      
      return results;
      
    } finally {
      client.release();
    }
  }
}

module.exports = RecurringService;