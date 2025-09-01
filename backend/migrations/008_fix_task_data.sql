-- Fix task data issues
-- Update any invalid status values to valid ones
UPDATE tasks SET status = 'todo' WHERE status NOT IN ('todo', 'inprogress', 'done');

-- Remove any rows that still violate the constraint
DELETE FROM tasks WHERE status IS NULL OR status = '';