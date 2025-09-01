-- Fix expense tables to match what the expense routes expect

-- Create the tables that expense.js route expects
CREATE TABLE IF NOT EXISTS expenses_new (
    id SERIAL PRIMARY KEY,
    group_id UUID NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100) DEFAULT 'general',
    currency CHAR(3) NOT NULL DEFAULT 'USD',
    amount_total DECIMAL(10,2) NOT NULL CHECK (amount_total > 0),
    created_by INTEGER NOT NULL REFERENCES users(id),
    notes TEXT,
    idempotency_key UUID UNIQUE,
    deleted_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS expense_payers (
    id SERIAL PRIMARY KEY,
    expense_id INTEGER NOT NULL REFERENCES expenses_new(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id),
    amount_paid DECIMAL(10,2) NOT NULL CHECK (amount_paid > 0),
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS expense_participants (
    id SERIAL PRIMARY KEY,
    expense_id INTEGER NOT NULL REFERENCES expenses_new(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id),
    share_type VARCHAR(20) NOT NULL DEFAULT 'equal',
    share_value DECIMAL(10,2) DEFAULT 1,
    final_share_amount DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ledger (
    id SERIAL PRIMARY KEY,
    group_id UUID NOT NULL,
    expense_id INTEGER NULL REFERENCES expenses_new(id),
    user_id INTEGER NOT NULL REFERENCES users(id),
    direction VARCHAR(10) NOT NULL CHECK (direction IN ('debit', 'credit')),
    amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
    kind VARCHAR(20) NOT NULL CHECK (kind IN ('expense', 'settlement')),
    meta JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_balances (
    id SERIAL PRIMARY KEY,
    group_id UUID NOT NULL,
    user_id INTEGER NOT NULL REFERENCES users(id),
    net_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(group_id, user_id)
);

CREATE TABLE IF NOT EXISTS pairwise_balances (
    id SERIAL PRIMARY KEY,
    group_id UUID NOT NULL,
    from_user_id INTEGER NOT NULL REFERENCES users(id),
    to_user_id INTEGER NOT NULL REFERENCES users(id),
    net_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(group_id, from_user_id, to_user_id)
);

CREATE TABLE IF NOT EXISTS settlements (
    id SERIAL PRIMARY KEY,
    group_id UUID NOT NULL,
    from_user_id INTEGER NOT NULL REFERENCES users(id),
    to_user_id INTEGER NOT NULL REFERENCES users(id),
    amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
    created_by INTEGER NOT NULL REFERENCES users(id),
    idempotency_key UUID UNIQUE,
    status VARCHAR(20) NOT NULL DEFAULT 'confirmed',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_expenses_new_group_id ON expenses_new(group_id);
CREATE INDEX IF NOT EXISTS idx_expense_payers_expense_id ON expense_payers(expense_id);
CREATE INDEX IF NOT EXISTS idx_expense_participants_expense_id ON expense_participants(expense_id);
CREATE INDEX IF NOT EXISTS idx_ledger_group_user ON ledger(group_id, user_id);
CREATE INDEX IF NOT EXISTS idx_user_balances_group_user ON user_balances(group_id, user_id);
CREATE INDEX IF NOT EXISTS idx_pairwise_balances_group ON pairwise_balances(group_id);
CREATE INDEX IF NOT EXISTS idx_settlements_group ON settlements(group_id);