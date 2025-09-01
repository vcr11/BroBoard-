-- Fix existing task data and constraints
-- First, update any invalid status values
UPDATE tasks SET status = 'todo' WHERE status NOT IN ('todo', 'inprogress', 'done');

-- Drop the existing constraint if it exists
ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_status_check;

-- Drop the foreign key constraint that's causing issues
ALTER TABLE tasks DROP CONSTRAINT IF EXISTS fk_tasks_template;

-- Re-add the status constraint
ALTER TABLE tasks ADD CONSTRAINT tasks_status_check CHECK(status IN ('todo','inprogress','done'));

-- Re-add the template foreign key constraint only if the column exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tasks' AND column_name = 'parent_template_id') THEN
        ALTER TABLE tasks ADD CONSTRAINT fk_tasks_template 
            FOREIGN KEY (parent_template_id) REFERENCES task_templates(id) ON DELETE SET NULL;
    END IF;
END $$;