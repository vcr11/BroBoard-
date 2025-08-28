
const express = require('express');
const RecurringTask = require('../models/RecurringTask');
const Task = require('../models/Task');
const protect = require('../middleware/auth');

const router = express.Router();

// Create recurring task
router.post('/', protect, async (req, res) => {
  try {
    const { title, description, priority, recurrenceType, recurrenceInterval } = req.body;
    
    const recurringTask = await RecurringTask.create({
      title,
      description,
      priority: priority || 'medium',
      recurrenceType, // daily, weekly, monthly
      recurrenceInterval: recurrenceInterval || 1,
      createdBy: req.user.id,
      groupCode: req.user.group_code
    });

    res.status(201).json({
      success: true,
      recurringTask
    });
  } catch (error) {
    console.error('Error creating recurring task:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create recurring task'
    });
  }
});

// Get group recurring tasks
router.get('/', protect, async (req, res) => {
  try {
    const recurringTasks = await RecurringTask.findByGroupCode(req.user.group_code);
    res.json({
      success: true,
      recurringTasks
    });
  } catch (error) {
    console.error('Error fetching recurring tasks:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch recurring tasks'
    });
  }
});

// Generate tasks for next period
router.post('/:id/generate', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.body;
    
    const recurringTaskQuery = `
      SELECT * FROM recurring_tasks 
      WHERE id = $1 AND group_code = $2 AND is_active = true
    `;
    const recurringTaskResult = await global.pool.query(recurringTaskQuery, [id, req.user.group_code]);
    
    if (recurringTaskResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Recurring task not found'
      });
    }

    const recurringTask = recurringTaskResult.rows[0];
    const tasks = await RecurringTask.generateTasksForPeriod(
      recurringTask, 
      startDate || new Date(), 
      endDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // Next 7 days
    );

    res.json({
      success: true,
      tasks,
      generated: tasks.length
    });
  } catch (error) {
    console.error('Error generating recurring tasks:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate recurring tasks'
    });
  }
});

// Toggle recurring task active status
router.patch('/:id/toggle', protect, async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = `
      UPDATE recurring_tasks 
      SET is_active = NOT is_active, updated_at = NOW()
      WHERE id = $1 AND group_code = $2
      RETURNING *
    `;
    const result = await global.pool.query(query, [id, req.user.group_code]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Recurring task not found'
      });
    }

    res.json({
      success: true,
      recurringTask: result.rows[0]
    });
  } catch (error) {
    console.error('Error toggling recurring task:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to toggle recurring task'
    });
  }
});

// Auto-generate weekly tasks (called by cron job or scheduled task)
router.post('/auto-generate-weekly', async (req, res) => {
  try {
    console.log('🔄 Auto-generating weekly recurring tasks...');
    
    const weeklyTasksQuery = `
      SELECT * FROM recurring_tasks 
      WHERE recurrence_type = 'weekly' AND is_active = true
    `;
    const weeklyTasks = await global.pool.query(weeklyTasksQuery);
    
    let totalGenerated = 0;
    
    for (const recurringTask of weeklyTasks.rows) {
      try {
        const startDate = new Date();
        const endDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // Next 7 days
        
        const tasks = await RecurringTask.generateTasksForPeriod(recurringTask, startDate, endDate);
        totalGenerated += tasks.length;
        
        console.log(`✅ Generated ${tasks.length} tasks for "${recurringTask.title}"`);
      } catch (error) {
        console.error(`❌ Failed to generate tasks for "${recurringTask.title}":`, error);
      }
    }
    
    res.json({
      success: true,
      message: `Auto-generated ${totalGenerated} tasks from ${weeklyTasks.rows.length} recurring templates`,
      totalGenerated
    });
  } catch (error) {
    console.error('Error in auto-generate weekly tasks:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to auto-generate weekly tasks'
    });
  }
});

module.exports = router;
