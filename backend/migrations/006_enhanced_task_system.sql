-- Enhanced Task System with Custom Fields, Templates, and Recurrence
-- Custom Fields System
CREATE TABLE IF NOT EXISTS custom_fields (
    id SERIAL PRIMARY KEY,
    group_code VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    field_type VARCHAR(50) NOT NULL CHECK (field_type IN ('text', 'number', 'date', 'select', 'multi_select', 'people', 'checkbox', 'url', 'files', 'formula', 'rollup')),
    options TEXT, -- JSON array for select/multi-select options
    is_required BOOLEAN DEFAULT false,
    default_value TEXT,
    show_in_card BOOLEAN DEFAULT true,
    is_filterable BOOLEAN DEFAULT true,
    field_order INTEGER DEFAULT 0,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);

-- Task Custom Field Values
CREATE TABLE IF NOT EXISTS task_custom_field_values (
    id SERIAL PRIMARY KEY,
    task_id INTEGER NOT NULL,
    custom_field_id INTEGER NOT NULL,
    value TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    FOREIGN KEY (custom_field_id) REFERENCES custom_fields(id) ON DELETE CASCADE,
    UNIQUE(task_id, custom_field_id)
);

-- Enhanced Task Templates
CREATE TABLE IF NOT EXISTS task_templates (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    group_code VARCHAR(36) NOT NULL,
    scope VARCHAR(20) NOT NULL DEFAULT 'personal' CHECK (scope IN ('personal', 'group')),
    visibility VARCHAR(20) NOT NULL DEFAULT 'everyone' CHECK (visibility IN ('admins_only', 'everyone')),
    
    -- Task defaults
    default_title VARCHAR(255),
    default_description TEXT,
    default_priority VARCHAR(20) DEFAULT 'medium' CHECK (default_priority IN ('low', 'medium', 'high')),
    default_due_time TIME,
    default_due_window_start TIME,
    default_due_window_end TIME,
    
    -- Recurrence settings
    recurrence_type VARCHAR(20) DEFAULT 'one_time' CHECK (recurrence_type IN ('one_time', 'weekly', 'biweekly', 'monthly', 'advanced')),
    recurrence_config TEXT, -- JSON config for recurrence rules
    
    -- Auto-assignment
    auto_assign BOOLEAN DEFAULT true,
    
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);

-- Template Custom Fields (which fields to include in template)
CREATE TABLE IF NOT EXISTS template_custom_fields (
    id SERIAL PRIMARY KEY,
    template_id INTEGER NOT NULL,
    custom_field_id INTEGER NOT NULL,
    default_value TEXT,
    is_required BOOLEAN DEFAULT false,
    FOREIGN KEY (template_id) REFERENCES task_templates(id) ON DELETE CASCADE,
    FOREIGN KEY (custom_field_id) REFERENCES custom_fields(id) ON DELETE CASCADE,
    UNIQUE(template_id, custom_field_id)
);

-- Enhanced Tasks table (add new columns)
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS due_time TIME;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS due_window_start TIME;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS due_window_end TIME;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_type VARCHAR(20) DEFAULT 'one_time';
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_config TEXT;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS parent_template_id INTEGER;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_instance_date DATE;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS auto_assigned BOOLEAN DEFAULT false;

-- Add foreign key for template reference
ALTER TABLE tasks ADD CONSTRAINT fk_tasks_template 
    FOREIGN KEY (parent_template_id) REFERENCES task_templates(id) ON DELETE SET NULL;

-- Recurring Task Instances (for tracking generated instances)
CREATE TABLE IF NOT EXISTS recurring_task_instances (
    id SERIAL PRIMARY KEY,
    template_id INTEGER NOT NULL,
    task_id INTEGER NOT NULL,
    instance_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'generated' CHECK (status IN ('generated', 'skipped', 'completed')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (template_id) REFERENCES task_templates(id) ON DELETE CASCADE,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    UNIQUE(template_id, instance_date)
);

-- User Availability Preferences (enhanced)
CREATE TABLE IF NOT EXISTS user_availability_preferences (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    workload_preference VARCHAR(20) DEFAULT 'balanced' CHECK (workload_preference IN ('light', 'balanced', 'heavy')),
    skill_preferences TEXT, -- JSON array of preferred skill IDs
    time_preferences TEXT, -- JSON object with time preferences
    auto_accept_assignments BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(user_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_custom_fields_group_code ON custom_fields(group_code);
CREATE INDEX IF NOT EXISTS idx_task_custom_field_values_task_id ON task_custom_field_values(task_id);
CREATE INDEX IF NOT EXISTS idx_task_templates_group_code ON task_templates(group_code);
CREATE INDEX IF NOT EXISTS idx_tasks_recurrence_type ON tasks(recurrence_type);
CREATE INDEX IF NOT EXISTS idx_recurring_task_instances_template_id ON recurring_task_instances(template_id);
CREATE INDEX IF NOT EXISTS idx_recurring_task_instances_instance_date ON recurring_task_instances(instance_date);