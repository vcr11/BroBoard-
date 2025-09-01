-- Update existing status values to match new constraint
UPDATE tasks SET status = 'todo' WHERE status = 'pending';
UPDATE tasks SET status = 'inprogress' WHERE status = 'in_progress';
UPDATE tasks SET status = 'done' WHERE status = 'completed';

-- Drop existing constraint if it exists
ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_status_check;

-- Add new constraint
ALTER TABLE tasks ADD CONSTRAINT tasks_status_check CHECK(status IN ('todo','inprogress','done'));

-- Create task activity table
CREATE TABLE IF NOT EXISTS task_activity (
  id SERIAL PRIMARY KEY,
  task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  actor_id INTEGER NOT NULL REFERENCES users(id),
  kind TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_task_activity_task_id ON task_activity(task_id);
CREATE INDEX IF NOT EXISTS idx_task_activity_created_at ON task_activity(created_at);