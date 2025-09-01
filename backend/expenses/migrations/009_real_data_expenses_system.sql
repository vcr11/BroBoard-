-- Migration 009: Real Data Expenses System
-- Eliminates all mock data dependencies and ensures proper aggregation support

-- Ensure groups table has proper structure for expense aggregation
ALTER TABLE groups ADD COLUMN IF NOT EXISTS base_currency CHAR(3) DEFAULT 'USD';
ALTER TABLE groups ADD COLUMN IF NOT EXISTS group_type VARCHAR(50) DEFAULT 'general';

-- Ensure expenses_new table has all required fields for real aggregation
ALTER TABLE expenses_new ADD COLUMN IF NOT EXISTS currency CHAR(3) DEFAULT 'USD';
ALTER TABLE expenses_new ADD COLUMN IF NOT EXISTS exchange_rate DECIMAL(10,6) DEFAULT 1.0;

-- Add expense comments table for real comment data
CREATE TABLE IF NOT EXISTS expense_comments (
  id SERIAL PRIMARY KEY,
  expense_id INTEGER NOT NULL REFERENCES expenses_new(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Add expense attachments table for real file data
CREATE TABLE IF NOT EXISTS expense_attachments (
  id SERIAL PRIMARY KEY,
  expense_id INTEGER NOT NULL REFERENCES expenses_new(id) ON DELETE CASCADE,
  filename VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_size INTEGER NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  uploaded_by INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Add settlement suggestions materialized view for real-time calculations
CREATE TABLE IF NOT EXISTS settlement_suggestions (
  id SERIAL PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES groups(group_id) ON DELETE CASCADE,
  from_user_id INTEGER NOT NULL REFERENCES users(id),
  to_user_id INTEGER NOT NULL REFERENCES users(id),
  amount DECIMAL(10,2) NOT NULL,
  currency CHAR(3) DEFAULT 'USD',
  description TEXT,
  priority INTEGER DEFAULT 1,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(group_id, from_user_id, to_user_id)
);

-- Add real activity tracking table
CREATE TABLE IF NOT EXISTS expense_activities (
  id SERIAL PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES groups(group_id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  activity_type VARCHAR(50) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id INTEGER,
  description TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW()
);

-- Add expense analytics cache table for performance
CREATE TABLE IF NOT EXISTS expense_analytics_cache (
  id SERIAL PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES groups(group_id) ON DELETE CASCADE,
  time_range VARCHAR(20) NOT NULL,
  currency CHAR(3) NOT NULL,
  analytics_data JSONB NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(group_id, time_range, currency)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_expense_comments_expense_id ON expense_comments(expense_id);
CREATE INDEX IF NOT EXISTS idx_expense_attachments_expense_id ON expense_attachments(expense_id);
CREATE INDEX IF NOT EXISTS idx_settlement_suggestions_group_id ON settlement_suggestions(group_id);
CREATE INDEX IF NOT EXISTS idx_expense_activities_group_id ON expense_activities(group_id);
CREATE INDEX IF NOT EXISTS idx_expense_activities_created_at ON expense_activities(created_at);
CREATE INDEX IF NOT EXISTS idx_expense_analytics_cache_group_time ON expense_analytics_cache(group_id, time_range);

-- Function to calculate real settlement suggestions
CREATE OR REPLACE FUNCTION calculate_settlement_suggestions(p_group_id UUID)
RETURNS TABLE(
  from_user_id INTEGER,
  to_user_id INTEGER,
  amount DECIMAL(10,2),
  from_name TEXT,
  to_name TEXT,
  description TEXT
) AS $$
BEGIN
  RETURN QUERY
  WITH user_balances AS (
    SELECT 
      ub.user_id,
      u.name,
      ub.net_amount
    FROM user_balances ub
    JOIN users u ON ub.user_id = u.id
    WHERE ub.group_id = p_group_id
      AND ub.net_amount != 0
  ),
  debtors AS (
    SELECT user_id, name, ABS(net_amount) as debt
    FROM user_balances 
    WHERE net_amount < 0
    ORDER BY net_amount ASC
  ),
  creditors AS (
    SELECT user_id, name, net_amount as credit
    FROM user_balances 
    WHERE net_amount > 0
    ORDER BY net_amount DESC
  )
  SELECT 
    d.user_id as from_user_id,
    c.user_id as to_user_id,
    LEAST(d.debt, c.credit) as amount,
    d.name as from_name,
    c.name as to_name,
    CONCAT(d.name, ' owes ', c.name, ' $', LEAST(d.debt, c.credit)) as description
  FROM debtors d
  CROSS JOIN creditors c
  WHERE LEAST(d.debt, c.credit) > 0.01
  ORDER BY LEAST(d.debt, c.credit) DESC
  LIMIT 10;
END;
$$ LANGUAGE plpgsql;

-- Function to update settlement suggestions
CREATE OR REPLACE FUNCTION refresh_settlement_suggestions(p_group_id UUID)
RETURNS VOID AS $$
BEGIN
  DELETE FROM settlement_suggestions WHERE group_id = p_group_id;
  
  INSERT INTO settlement_suggestions (group_id, from_user_id, to_user_id, amount, description)
  SELECT 
    p_group_id,
    from_user_id,
    to_user_id,
    amount,
    description
  FROM calculate_settlement_suggestions(p_group_id);
END;
$$ LANGUAGE plpgsql;

-- Function to log expense activities
CREATE OR REPLACE FUNCTION log_expense_activity(
  p_group_id UUID,
  p_user_id INTEGER,
  p_activity_type VARCHAR(50),
  p_entity_type VARCHAR(50),
  p_entity_id INTEGER,
  p_description TEXT,
  p_metadata JSONB DEFAULT '{}'
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO expense_activities (
    group_id, user_id, activity_type, entity_type, entity_id, description, metadata
  ) VALUES (
    p_group_id, p_user_id, p_activity_type, p_entity_type, p_entity_id, p_description, p_metadata
  );
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically refresh settlement suggestions when balances change
CREATE OR REPLACE FUNCTION trigger_refresh_settlement_suggestions()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM refresh_settlement_suggestions(COALESCE(NEW.group_id, OLD.group_id));
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER refresh_settlements_on_balance_change
  AFTER INSERT OR UPDATE OR DELETE ON user_balances
  FOR EACH ROW EXECUTE FUNCTION trigger_refresh_settlement_suggestions();

-- Clean up any existing mock data
DELETE FROM expense_analytics_cache WHERE analytics_data::text LIKE '%mock%';

-- Add updated_at triggers
CREATE TRIGGER update_expense_comments_updated_at 
  BEFORE UPDATE ON expense_comments 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_settlement_suggestions_updated_at 
  BEFORE UPDATE ON settlement_suggestions 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();