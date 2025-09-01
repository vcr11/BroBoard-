-- Splitwise-class Expenses System Migration

-- Create new expenses table with proper structure
CREATE TABLE IF NOT EXISTS expenses_new (
  id SERIAL PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES groups(group_id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  category VARCHAR(50) DEFAULT 'general',
  currency CHAR(3) DEFAULT 'USD',
  amount_total DECIMAL(10,2) NOT NULL,
  paid_at TIMESTAMP DEFAULT NOW(),
  created_by INTEGER NOT NULL REFERENCES users(id),
  notes TEXT,
  external_ref VARCHAR(255),
  idempotency_key VARCHAR(255) UNIQUE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  deleted_at TIMESTAMP NULL
);

-- Expense payers (who paid what amount)
CREATE TABLE IF NOT EXISTS expense_payers (
  id SERIAL PRIMARY KEY,
  expense_id INTEGER NOT NULL REFERENCES expenses_new(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  amount_paid DECIMAL(10,2) NOT NULL,
  UNIQUE(expense_id, user_id)
);

-- Expense participants (who owes what share)
CREATE TABLE IF NOT EXISTS expense_participants (
  id SERIAL PRIMARY KEY,
  expense_id INTEGER NOT NULL REFERENCES expenses_new(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  share_type VARCHAR(20) NOT NULL CHECK (share_type IN ('equal', 'percentage', 'weight', 'fixed')),
  share_value DECIMAL(10,4) NOT NULL,
  final_share_amount DECIMAL(10,2) NOT NULL,
  UNIQUE(expense_id, user_id)
);

-- Immutable ledger for all money movements
CREATE TABLE IF NOT EXISTS ledger (
  id SERIAL PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES groups(group_id) ON DELETE CASCADE,
  expense_id INTEGER REFERENCES expenses_new(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  direction VARCHAR(10) NOT NULL CHECK (direction IN ('credit', 'debit')),
  amount DECIMAL(10,2) NOT NULL,
  currency CHAR(3) DEFAULT 'USD',
  kind VARCHAR(20) NOT NULL CHECK (kind IN ('expense', 'edit_delta', 'delete_reversal', 'settlement', 'settlement_reversal')),
  meta JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Materialized user balances per group
CREATE TABLE IF NOT EXISTS user_balances (
  id SERIAL PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES groups(group_id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  net_amount DECIMAL(10,2) DEFAULT 0,
  currency CHAR(3) DEFAULT 'USD',
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(group_id, user_id)
);

-- Materialized pairwise balances (minimized debt graph)
CREATE TABLE IF NOT EXISTS pairwise_balances (
  id SERIAL PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES groups(group_id) ON DELETE CASCADE,
  from_user_id INTEGER NOT NULL REFERENCES users(id),
  to_user_id INTEGER NOT NULL REFERENCES users(id),
  net_amount DECIMAL(10,2) NOT NULL,
  currency CHAR(3) DEFAULT 'USD',
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(group_id, from_user_id, to_user_id),
  CHECK(from_user_id != to_user_id)
);

-- Settlements between users
CREATE TABLE IF NOT EXISTS settlements (
  id SERIAL PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES groups(group_id) ON DELETE CASCADE,
  from_user_id INTEGER NOT NULL REFERENCES users(id),
  to_user_id INTEGER NOT NULL REFERENCES users(id),
  amount DECIMAL(10,2) NOT NULL,
  currency CHAR(3) DEFAULT 'USD',
  method VARCHAR(50) DEFAULT 'manual',
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'failed')),
  created_by INTEGER NOT NULL REFERENCES users(id),
  confirmed_by INTEGER REFERENCES users(id),
  confirmed_at TIMESTAMP NULL,
  idempotency_key VARCHAR(255) UNIQUE,
  meta JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  CHECK(from_user_id != to_user_id)
);

-- Activity feed for audit trail
CREATE TABLE IF NOT EXISTS activity (
  id SERIAL PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES groups(group_id) ON DELETE CASCADE,
  actor_user_id INTEGER NOT NULL REFERENCES users(id),
  type VARCHAR(50) NOT NULL,
  subject_id INTEGER,
  snapshot JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Expense templates
CREATE TABLE IF NOT EXISTS expense_templates (
  id SERIAL PRIMARY KEY,
  owner_user_id INTEGER NOT NULL REFERENCES users(id),
  group_id UUID REFERENCES groups(group_id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  default_category VARCHAR(50),
  default_splits JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_expenses_new_group_id ON expenses_new(group_id);
CREATE INDEX IF NOT EXISTS idx_expenses_new_created_at ON expenses_new(created_at);
CREATE INDEX IF NOT EXISTS idx_expenses_new_deleted_at ON expenses_new(deleted_at);

CREATE INDEX IF NOT EXISTS idx_expense_payers_expense_id ON expense_payers(expense_id);
CREATE INDEX IF NOT EXISTS idx_expense_payers_user_id ON expense_payers(user_id);

CREATE INDEX IF NOT EXISTS idx_expense_participants_expense_id ON expense_participants(expense_id);
CREATE INDEX IF NOT EXISTS idx_expense_participants_user_id ON expense_participants(user_id);

CREATE INDEX IF NOT EXISTS idx_ledger_group_id ON ledger(group_id);
CREATE INDEX IF NOT EXISTS idx_ledger_expense_id ON ledger(expense_id);
CREATE INDEX IF NOT EXISTS idx_ledger_user_id ON ledger(user_id);
CREATE INDEX IF NOT EXISTS idx_ledger_created_at ON ledger(created_at);

CREATE INDEX IF NOT EXISTS idx_user_balances_group_id ON user_balances(group_id);
CREATE INDEX IF NOT EXISTS idx_user_balances_user_id ON user_balances(user_id);

CREATE INDEX IF NOT EXISTS idx_pairwise_balances_group_id ON pairwise_balances(group_id);
CREATE INDEX IF NOT EXISTS idx_pairwise_balances_from_user ON pairwise_balances(from_user_id);
CREATE INDEX IF NOT EXISTS idx_pairwise_balances_to_user ON pairwise_balances(to_user_id);

CREATE INDEX IF NOT EXISTS idx_settlements_group_id ON settlements(group_id);
CREATE INDEX IF NOT EXISTS idx_settlements_status ON settlements(status);
CREATE INDEX IF NOT EXISTS idx_settlements_created_at ON settlements(created_at);

CREATE INDEX IF NOT EXISTS idx_activity_group_id ON activity(group_id);
CREATE INDEX IF NOT EXISTS idx_activity_created_at ON activity(created_at);

-- Migrate existing data if needed (optional)
-- INSERT INTO expenses_new (group_id, description, category, amount_total, created_by, notes, created_at, updated_at)
-- SELECT 
--   (SELECT group_id FROM groups WHERE join_code = e.group_code LIMIT 1),
--   e.description,
--   e.category,
--   e.amount,
--   e.paid_by,
--   e.notes,
--   e.created_at,
--   e.updated_at
-- FROM expenses e
-- WHERE e.group_code IS NOT NULL;

-- Add constraints and triggers for data integrity
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_expenses_new_updated_at BEFORE UPDATE ON expenses_new FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_balances_updated_at BEFORE UPDATE ON user_balances FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_pairwise_balances_updated_at BEFORE UPDATE ON pairwise_balances FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_expense_templates_updated_at BEFORE UPDATE ON expense_templates FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();