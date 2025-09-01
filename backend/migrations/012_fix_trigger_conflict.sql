-- Fix trigger conflict by dropping and recreating with proper checks

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS update_expenses_new_updated_at ON expenses_new;
DROP TRIGGER IF EXISTS update_user_balances_updated_at ON user_balances;
DROP TRIGGER IF EXISTS update_pairwise_balances_updated_at ON pairwise_balances;
DROP TRIGGER IF EXISTS update_expense_templates_updated_at ON expense_templates;

-- Recreate the function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Recreate triggers
CREATE TRIGGER update_expenses_new_updated_at 
  BEFORE UPDATE ON expenses_new 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_balances_updated_at 
  BEFORE UPDATE ON user_balances 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pairwise_balances_updated_at 
  BEFORE UPDATE ON pairwise_balances 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_expense_templates_updated_at 
  BEFORE UPDATE ON expense_templates 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();