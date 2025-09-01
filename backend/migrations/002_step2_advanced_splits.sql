-- Step 2: Advanced Splits + Settlements Migration

-- Add new columns to expenses table
ALTER TABLE expense_expenses 
ADD COLUMN IF NOT EXISTS split_mode VARCHAR(20) DEFAULT 'equal' CHECK (split_mode IN ('equal', 'exact', 'percent', 'weight')),
ADD COLUMN IF NOT EXISTS paid_by_multi BOOLEAN DEFAULT false;

-- Create expense_payers table for multi-payer support
CREATE TABLE IF NOT EXISTS expense_payers (
    id SERIAL PRIMARY KEY,
    expense_id INTEGER NOT NULL REFERENCES expense_expenses(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id),
    payer_amount_cents INTEGER NOT NULL CHECK (payer_amount_cents > 0),
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(expense_id, user_id)
);

-- Create settlements table
CREATE TABLE IF NOT EXISTS settlements (
    id SERIAL PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES expense_groups(id) ON DELETE CASCADE,
    from_user_id INTEGER NOT NULL REFERENCES users(id),
    to_user_id INTEGER NOT NULL REFERENCES users(id),
    amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
    currency CHAR(3) NOT NULL,
    method VARCHAR(20) DEFAULT 'cash' CHECK (method IN ('cash', 'online', 'other')),
    note TEXT,
    date DATE DEFAULT CURRENT_DATE,
    created_by INTEGER NOT NULL REFERENCES users(id),
    deleted_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    CHECK(from_user_id != to_user_id)
);

-- Add SETTLEMENT entry type to ledger_entries
ALTER TABLE ledger_entries 
DROP CONSTRAINT IF EXISTS ledger_entries_entry_type_check,
ADD CONSTRAINT ledger_entries_entry_type_check 
CHECK (entry_type IN ('EXPENSE', 'REVERSAL', 'SETTLEMENT'));

-- Add settlement_id reference to ledger_entries
ALTER TABLE ledger_entries 
ADD COLUMN IF NOT EXISTS settlement_id INTEGER REFERENCES settlements(id);

-- Update activity_events to support new verbs
ALTER TABLE activity_events 
DROP CONSTRAINT IF EXISTS activity_events_verb_check,
ADD CONSTRAINT activity_events_verb_check 
CHECK (verb IN ('expense_created', 'expense_deleted', 'member_added', 'settlement_created', 'settlement_deleted'));

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_expense_payers_expense ON expense_payers(expense_id);
CREATE INDEX IF NOT EXISTS idx_settlements_group_created ON settlements(group_id, created_at);
CREATE INDEX IF NOT EXISTS idx_settlements_group_users ON settlements(group_id, from_user_id, to_user_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_settlement ON ledger_entries(settlement_id) WHERE settlement_id IS NOT NULL;