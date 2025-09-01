-- Fair Assignment System Schema
-- Skills system
CREATE TABLE IF NOT EXISTS skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_skills (
    user_id INTEGER NOT NULL,
    skill_id INTEGER NOT NULL,
    proficiency INTEGER DEFAULT 1 CHECK (proficiency BETWEEN 1 AND 5),
    PRIMARY KEY (user_id, skill_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
);

-- Availability system
CREATE TABLE IF NOT EXISTS availability (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    type VARCHAR(20) DEFAULT 'hard' CHECK (type IN ('hard', 'prefer')),
    recurrence TEXT DEFAULT 'weekly',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS availability_exceptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    date DATE NOT NULL,
    start_time TIME,
    end_time TIME,
    kind VARCHAR(20) NOT NULL CHECK (kind IN ('block', 'add')),
    reason VARCHAR(255),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Templates system
CREATE TABLE IF NOT EXISTS templates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    group_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    scope VARCHAR(20) NOT NULL CHECK (scope IN ('day', 'week', 'month')),
    config TEXT,
    is_active BOOLEAN DEFAULT true,
    created_by INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS template_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    template_id INTEGER NOT NULL,
    task_name VARCHAR(255) NOT NULL,
    effort_hours DECIMAL(4,2) NOT NULL,
    frequency VARCHAR(20) DEFAULT 'oneoff' CHECK (frequency IN ('oneoff', 'weekly', 'monthly')),
    rotation_group_id INTEGER,
    time_window TEXT,
    priority INTEGER DEFAULT 2 CHECK (priority BETWEEN 0 AND 3),
    requires_skill_id INTEGER,
    assignees_required INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (template_id) REFERENCES templates(id) ON DELETE CASCADE,
    FOREIGN KEY (requires_skill_id) REFERENCES skills(id)
);

-- Assignment system
CREATE TABLE IF NOT EXISTS assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_id INTEGER,
    user_id INTEGER NOT NULL,
    group_id VARCHAR(36) NOT NULL,
    task_name VARCHAR(255) NOT NULL,
    start_at DATETIME,
    end_at DATETIME,
    status VARCHAR(20) DEFAULT 'planned' CHECK (status IN ('planned', 'accepted', 'done', 'skipped')),
    planned_effort DECIMAL(4,2) NOT NULL,
    actual_effort DECIMAL(4,2),
    assignment_reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Fairness tracking
CREATE TABLE IF NOT EXISTS fairness_ledger (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    group_id VARCHAR(36) NOT NULL,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    planned_effort DECIMAL(6,2) DEFAULT 0,
    actual_effort DECIMAL(6,2) DEFAULT 0,
    carry_delta DECIMAL(6,2) DEFAULT 0,
    fairness_score DECIMAL(4,3),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Insert default skills
INSERT OR IGNORE INTO skills (name) VALUES 
('cleaning'), ('cooking'), ('maintenance'), ('finance'), ('driving'), 
('shopping'), ('organization'), ('communication'), ('technical');