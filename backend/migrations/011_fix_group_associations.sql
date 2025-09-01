-- Migration 011: Fix Group Associations
-- Ensures all users with group_codes have corresponding groups

-- Create missing groups for existing users
INSERT INTO groups (group_id, group_name, join_code, group_type, created_by, created_at, updated_at)
SELECT 
  gen_random_uuid(),
  'Group ' || u.group_code,
  u.group_code,
  'general',
  u.id,
  NOW(),
  NOW()
FROM users u
WHERE u.group_code IS NOT NULL 
  AND NOT EXISTS (
    SELECT 1 FROM groups g WHERE g.join_code = u.group_code
  )
GROUP BY u.group_code, u.id;

-- Update settlement suggestions with user names for existing groups
UPDATE settlement_suggestions ss
SET 
  from_name = u1.name,
  to_name = u2.name
FROM users u1, users u2
WHERE ss.from_user_id = u1.id 
  AND ss.to_user_id = u2.id
  AND (ss.from_name IS NULL OR ss.to_name IS NULL);

-- Add missing columns to settlement_suggestions if they don't exist
ALTER TABLE settlement_suggestions ADD COLUMN IF NOT EXISTS from_name VARCHAR(255);
ALTER TABLE settlement_suggestions ADD COLUMN IF NOT EXISTS to_name VARCHAR(255);