-- Step 3: Production Features Migration

-- Collaboration tables
CREATE TABLE IF NOT EXISTS contacts (
    id SERIAL PRIMARY KEY,
    owner_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    display_name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS group_roles (
    group_id UUID NOT NULL REFERENCES expense_groups(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
    created_at TIMESTAMP DEFAULT NOW(),
    PRIMARY KEY (group_id, user_id)
);

CREATE TABLE IF NOT EXISTS group_invites (
    id SERIAL PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES expense_groups(id) ON DELETE CASCADE,
    inviter_user_id INTEGER NOT NULL REFERENCES users(id),
    email_or_phone VARCHAR(255) NOT NULL,
    token VARCHAR(255) UNIQUE NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    accepted_user_id INTEGER REFERENCES users(id)
);

-- Recurring expenses
CREATE TABLE IF NOT EXISTS recurring_rules (
    id SERIAL PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES expense_groups(id) ON DELETE CASCADE,
    created_by INTEGER NOT NULL REFERENCES users(id),
    title VARCHAR(255) NOT NULL,
    amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
    currency CHAR(3) NOT NULL,
    category VARCHAR(100) DEFAULT 'general',
    split_mode VARCHAR(20) DEFAULT 'equal' CHECK (split_mode IN ('equal', 'exact', 'percent', 'weight')),
    participants JSONB NOT NULL DEFAULT '[]',
    paid_by INTEGER REFERENCES users(id),
    payers JSONB,
    frequency VARCHAR(20) NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly', 'custom')),
    byweekday INTEGER[], -- 0=Monday, 6=Sunday
    bymonthday INTEGER[], -- 1-31
    start_date DATE NOT NULL,
    end_date DATE,
    next_fire_at TIMESTAMP NOT NULL,
    timezone VARCHAR(50) DEFAULT 'UTC',
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'paused')),
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Job queue
CREATE TABLE IF NOT EXISTS jobs (
    id SERIAL PRIMARY KEY,
    type VARCHAR(100) NOT NULL,
    payload_json JSONB NOT NULL,
    run_at TIMESTAMP NOT NULL,
    attempts INTEGER DEFAULT 0,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
    last_error TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Attachments
CREATE TABLE IF NOT EXISTS attachments (
    id SERIAL PRIMARY KEY,
    owner_user_id INTEGER NOT NULL REFERENCES users(id),
    group_id UUID REFERENCES expense_groups(id) ON DELETE CASCADE,
    expense_id INTEGER REFERENCES expense_expenses(id) ON DELETE CASCADE,
    file_key VARCHAR(500) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    size_bytes INTEGER NOT NULL,
    thumbnail_key VARCHAR(500),
    ocr_text TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    deleted_at TIMESTAMP
);

-- Notifications
CREATE TABLE IF NOT EXISTS notification_prefs (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    channel VARCHAR(20) NOT NULL CHECK (channel IN ('email', 'push', 'web')),
    event_key VARCHAR(100) NOT NULL,
    enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    PRIMARY KEY (user_id, channel, event_key)
);

CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_key VARCHAR(100) NOT NULL,
    payload_json JSONB NOT NULL,
    channel VARCHAR(20) NOT NULL,
    queued_at TIMESTAMP DEFAULT NOW(),
    sent_at TIMESTAMP,
    status VARCHAR(20) DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'failed'))
);

-- Webhooks
CREATE TABLE IF NOT EXISTS webhook_endpoints (
    id SERIAL PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES expense_groups(id) ON DELETE CASCADE,
    url VARCHAR(500) NOT NULL,
    secret VARCHAR(255) NOT NULL,
    event_filters JSONB DEFAULT '[]',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS webhook_deliveries (
    id SERIAL PRIMARY KEY,
    endpoint_id INTEGER NOT NULL REFERENCES webhook_endpoints(id) ON DELETE CASCADE,
    event_key VARCHAR(100) NOT NULL,
    payload_json JSONB NOT NULL,
    attempt INTEGER DEFAULT 1,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed')),
    response_code INTEGER,
    error TEXT,
    next_retry_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Performance: Balance snapshots
CREATE TABLE IF NOT EXISTS balance_snapshots (
    id SERIAL PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES expense_groups(id) ON DELETE CASCADE,
    as_of_date DATE NOT NULL,
    per_user_balances_json JSONB NOT NULL,
    per_pair_balances_json JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(group_id, as_of_date)
);

-- Settings
CREATE TABLE IF NOT EXISTS group_settings (
    group_id UUID PRIMARY KEY REFERENCES expense_groups(id) ON DELETE CASCADE,
    currency CHAR(3) DEFAULT 'USD',
    locale VARCHAR(10) DEFAULT 'en-US',
    timezone VARCHAR(50) DEFAULT 'UTC',
    rounding_policy VARCHAR(20) DEFAULT 'distribute' CHECK (rounding_policy IN ('distribute', 'banker')),
    default_split_mode VARCHAR(20) DEFAULT 'equal',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_settings (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    locale VARCHAR(10) DEFAULT 'en-US',
    timezone VARCHAR(50) DEFAULT 'UTC',
    reminder_threshold_cents INTEGER DEFAULT 1000,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_contacts_owner ON contacts(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_group_invites_token ON group_invites(token);
CREATE INDEX IF NOT EXISTS idx_group_invites_status ON group_invites(status, expires_at);
CREATE INDEX IF NOT EXISTS idx_recurring_rules_next_fire ON recurring_rules(next_fire_at, status);
CREATE INDEX IF NOT EXISTS idx_jobs_run_at_status ON jobs(run_at, status);
CREATE INDEX IF NOT EXISTS idx_attachments_expense ON attachments(expense_id) WHERE expense_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_notifications_user_queued ON notifications(user_id, queued_at) WHERE sent_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_retry ON webhook_deliveries(next_retry_at) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_balance_snapshots_group_date ON balance_snapshots(group_id, as_of_date DESC);

-- Migrate existing group members to group_roles
INSERT INTO group_roles (group_id, user_id, role)
SELECT 
    egm.group_id, 
    egm.user_id,
    CASE 
        WHEN egm.role = 'owner' THEN 'owner'
        WHEN egm.role = 'admin' THEN 'admin'
        ELSE 'member'
    END
FROM expense_group_members egm
ON CONFLICT (group_id, user_id) DO NOTHING;