-- Step 1: Foundation (Ledger + Expenses + Balances)
-- Migration for proper double-entry ledger system

-- Drop existing conflicting tables if they exist
DROP TABLE IF EXISTS expense_participants CASCADE;
DROP TABLE IF EXISTS expense_payers CASCADE;
DROP TABLE IF EXISTS expenses_new CASCADE;
DROP TABLE IF EXISTS ledger CASCADE;
DROP TABLE IF EXISTS user_balances CASCADE;
DROP TABLE IF EXISTS pairwise_balances CASCADE;
DROP TABLE IF EXISTS settlements CASCADE;

-- 1. Groups table (enhance existing or create)
CREATE TABLE IF NOT EXISTS expense_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    icon VARCHAR(100),
    base_currency CHAR(3) NOT NULL DEFAULT 'USD',
    created_by INTEGER NOT NULL REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 2. Group members table
CREATE TABLE expense_group_members (
    id SERIAL PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES expense_groups(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    joined_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(group_id, user_id)
);

-- 3. Expenses table (proper structure)
CREATE TABLE expense_expenses (
    id SERIAL PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES expense_groups(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    category VARCHAR(100) DEFAULT 'general',
    currency CHAR(3) NOT NULL,
    total_amount_cents INTEGER NOT NULL CHECK (total_amount_cents > 0),
    paid_by INTEGER NOT NULL REFERENCES users(id),
    date DATE DEFAULT CURRENT_DATE,
    notes TEXT,
    created_by INTEGER NOT NULL REFERENCES users(id),
    deleted_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 4. Expense shares table
CREATE TABLE expense_shares (
    id SERIAL PRIMARY KEY,
    expense_id INTEGER NOT NULL REFERENCES expense_expenses(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id),
    share_type VARCHAR(20) NOT NULL DEFAULT 'equal' CHECK (share_type IN ('equal')),
    value INTEGER NULL,
    amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
    created_at TIMESTAMP DEFAULT NOW()
);

-- 5. Ledger entries table (immutable)
CREATE TABLE ledger_entries (
    id SERIAL PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES expense_groups(id) ON DELETE CASCADE,
    expense_id INTEGER NULL REFERENCES expense_expenses(id),
    entry_type VARCHAR(20) NOT NULL CHECK (entry_type IN ('EXPENSE', 'REVERSAL')),
    user_id INTEGER NOT NULL REFERENCES users(id),
    direction VARCHAR(10) NOT NULL CHECK (direction IN ('DEBIT', 'CREDIT')),
    amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
    currency CHAR(3) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 6. Activity events table
CREATE TABLE activity_events (
    id SERIAL PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES expense_groups(id) ON DELETE CASCADE,
    actor_user_id INTEGER NOT NULL REFERENCES users(id),
    verb VARCHAR(50) NOT NULL CHECK (verb IN ('expense_created', 'expense_deleted', 'member_added')),
    subject_id INTEGER NULL,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW()
);

-- 7. Idempotency table
CREATE TABLE idempotency_keys (
    id SERIAL PRIMARY KEY,
    key VARCHAR(255) NOT NULL UNIQUE,
    request_hash VARCHAR(64) NOT NULL,
    response_data JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    expires_at TIMESTAMP DEFAULT (NOW() + INTERVAL '24 hours')
);

-- Indexes for performance
CREATE INDEX idx_ledger_entries_group_user_created ON ledger_entries(group_id, user_id, created_at);
CREATE INDEX idx_ledger_entries_group_expense ON ledger_entries(group_id, expense_id);
CREATE INDEX idx_expense_expenses_group_created ON expense_expenses(group_id, created_at);
CREATE INDEX idx_expense_group_members_group_user ON expense_group_members(group_id, user_id);
CREATE INDEX idx_activity_events_group_created ON activity_events(group_id, created_at);
CREATE INDEX idx_idempotency_keys_expires ON idempotency_keys(expires_at);

-- Cleanup expired idempotency keys function
CREATE OR REPLACE FUNCTION cleanup_expired_idempotency_keys()
RETURNS void AS $$
BEGIN
    DELETE FROM idempotency_keys WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql;