-- Fix Real Expenses System - Minimal Working Migration

-- Run the splitwise expenses system first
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
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  deleted_at TIMESTAMP NULL
);

-- Expense payers
CREATE TABLE IF NOT EXISTS expense_payers (
  id SERIAL PRIMARY KEY,
  expense_id INTEGER NOT NULL REFERENCES expenses_new(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  amount_paid DECIMAL(10,2) NOT NULL,
  UNIQUE(expense_id, user_id)
);

-- Expense participants
CREATE TABLE IF NOT EXISTS expense_participants (
  id SERIAL PRIMARY KEY,
  expense_id INTEGER NOT NULL REFERENCES expenses_new(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  share_type VARCHAR(20) NOT NULL DEFAULT 'equal',
  share_value DECIMAL(10,4) DEFAULT 1,
  final_share_amount DECIMAL(10,2) NOT NULL,
  UNIQUE(expense_id, user_id)
);

-- Ledger for money movements
CREATE TABLE IF NOT EXISTS ledger (
  id SERIAL PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES groups(group_id) ON DELETE CASCADE,
  expense_id INTEGER REFERENCES expenses_new(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  direction VARCHAR(10) NOT NULL CHECK (direction IN ('credit', 'debit')),
  amount DECIMAL(10,2) NOT NULL,
  currency CHAR(3) DEFAULT 'USD',
  kind VARCHAR(20) NOT NULL DEFAULT 'expense',
  created_at TIMESTAMP DEFAULT NOW()
);

-- User balances
CREATE TABLE IF NOT EXISTS user_balances (
  id SERIAL PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES groups(group_id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  net_amount DECIMAL(10,2) DEFAULT 0,
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(group_id, user_id)
);

-- Settlements
CREATE TABLE IF NOT EXISTS settlements (
  id SERIAL PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES groups(group_id) ON DELETE CASCADE,
  from_user_id INTEGER NOT NULL REFERENCES users(id),
  to_user_id INTEGER NOT NULL REFERENCES users(id),
  amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(20) DEFAULT 'confirmed',
  created_by INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Activities
CREATE TABLE IF NOT EXISTS expense_activities (
  id SERIAL PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES groups(group_id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  activity_type VARCHAR(50) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id INTEGER,
  description TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Comments
CREATE TABLE IF NOT EXISTS expense_comments (
  id SERIAL PRIMARY KEY,
  expense_id INTEGER NOT NULL REFERENCES expenses_new(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Settlement suggestions view
CREATE OR REPLACE VIEW settlement_suggestions AS
WITH balances AS (
  SELECT 
    ub.group_id,
    ub.user_id,
    u.name,
    ub.net_amount
  FROM user_balances ub
  JOIN users u ON ub.user_id = u.id
  WHERE ub.net_amount != 0
),
debtors AS (
  SELECT group_id, user_id, name, ABS(net_amount) as debt
  FROM balances WHERE net_amount < 0
),
creditors AS (
  SELECT group_id, user_id, name, net_amount as credit
  FROM balances WHERE net_amount > 0
)
SELECT 
  d.group_id,
  d.user_id as from_user_id,
  c.user_id as to_user_id,
  LEAST(d.debt, c.credit) as amount,
  d.name as from_name,
  c.name as to_name,
  CONCAT(d.name, ' owes ', c.name) as description
FROM debtors d
CROSS JOIN creditors c
WHERE d.group_id = c.group_id
  AND LEAST(d.debt, c.credit) > 0.01;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_expenses_new_group_id ON expenses_new(group_id);
CREATE INDEX IF NOT EXISTS idx_user_balances_group_user ON user_balances(group_id, user_id);
CREATE INDEX IF NOT EXISTS idx_ledger_group_user ON ledger(group_id, user_id);
CREATE INDEX IF NOT EXISTS idx_expense_activities_group ON expense_activities(group_id);
CREATE INDEX IF NOT EXISTS idx_expense_comments_expense ON expense_comments(expense_id);