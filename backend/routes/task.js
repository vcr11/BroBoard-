const express = require('express');
const Task = require('../models/Task');
const Notification = require('../models/Notification');
const Availability = require('../models/Availability');
const User = require('../models/User');
const getCurrentWeek = require('../utils/weekKey');
const authenticateToken = require('../middleware/auth');
// Removed caching for minimal application

const router = express.Router();

// @desc    Create a new task
// @route   POST /api/tasks
router.post('/', authenticateToken, async (req, res) => {
  try {
    console.log('📝 Creating task for user:', req.user?.id || req.user?._id);
    console.log('📋 Task data:', req.body);

    const { title, description, priority, dueDate } = req.body;
    const userId = req.user.id;
    const userGroupCode = req.user.group_code;

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        error: 'Title and description are required'
      });
    }

    const taskData = {
      title,
      description,
      assignedTo: null, // leave unassigned initially
      createdBy: userId,
      priority: priority || 'medium',
      dueDate: dueDate || null,
      groupCode: userGroupCode
    };

    const createdTask = await Task.create(taskData);

    // Trigger real-time analytics update
    const websocketService = require('../services/websocketService');
    websocketService.triggerAnalyticsRefresh(userGroupCode);

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      task: createdTask
    });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create task'
    });
  }
});

// @desc    Get all tasks for the user's group
// @route   GET /api/tasks
router.get('/', authenticateToken, async (req, res) => {
  try {
    const user = req.user;
    console.log('🔍 Fetching tasks for user:', user.id, 'group:', user.group_code);
    
    // Get tasks by group_code if user has one, otherwise get user's tasks
    let tasks = [];
    if (user.group_code) {
      tasks = await Task.findByGroupCode(user.group_code);
    } else {
      // If no group_code, try to get from selected group
      const userId = user.id || user._id;
      const groupQuery = await global.queryWithRetry(
        'SELECT g.join_code FROM group_members gm JOIN groups g ON gm.group_id = g.group_id WHERE gm.user_id = $1 LIMIT 1',
        [userId]
      );
      
      if (groupQuery.rows.length > 0) {
        tasks = await Task.findByGroupCode(groupQuery.rows[0].join_code);
      } else {
        tasks = await Task.findByAssignedTo(userId);
      }
    }

    console.log('✅ Found', tasks.length, 'tasks');
    res.json({
      success: true,
      tasks: tasks || []
    });

  } catch (error) {
    console.error('❌ Get tasks error:', error);
    res.status(500).json({
      success: false,
      error: 'Could not retrieve tasks.'
    });
  }
});

// @desc    Get user's tasks
// @route   GET /api/tasks/my
router.get('/my', authenticateToken, async (req, res) => {
  try {
    console.log('📋 Fetching tasks for user:', req.user?.id || req.user?._id);
    const userId = req.user._id || req.user.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'User not authenticated'
      });
    }

    // Removed cacheKey logic as caching is removed.

    // Try to get from cache first
    // Removed cache get logic as caching is removed.

    // if (!tasks) {
    //   console.log('🔍 Cache miss for user tasks, fetching from database');
    //   tasks = await Task.findByAssignedTo(userId);

    //   // Cache for 2 minutes (shorter time for user-specific data)
    //   await cacheService.set(cacheKey, tasks, 120);
    // } else {
    //   console.log('✅ Cache hit for user tasks');
    // }
    console.log('🔍 Fetching tasks from database for user:', userId);
    const tasks = await Task.findByAssignedTo(userId);

    console.log('✅ Found', tasks.length, 'tasks for user:', userId);

    res.json({
      success: true,
      tasks: tasks || []
    });
  } catch (error) {
    console.error('❌ Error fetching tasks:', error);
    res.status(500).json({
      success: false,
      error: 'Could not retrieve tasks.'
    });
  }
});

// @desc    Update a task
// @route   PUT /api/tasks/:id
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const userId = req.user._id || req.user.id;

    // Find the task first
    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'Task not found'
      });
    }

    // Check if user has permission to update (creator or assigned user)
    if (task.created_by !== userId && task.assigned_to !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this task'
      });
    }

    const updatedTask = await Task.updateById(id, updates);

    // Trigger real-time analytics update if the task details or status are changed
    if (Object.keys(updates).length > 0) {
      const websocketService = require('../services/websocketService');
      websocketService.triggerAnalyticsRefresh(task.groupCode);
    }


    // Send notification if task is assigned to someone else
    if (updates.assigned_to && updates.assigned_to !== task.assigned_to && updates.assigned_to !== userId) {
      await Notification.create({
        userId: updates.assigned_to,
        title: 'New Task Assigned',
        message: `You have been assigned: "${task.title}"`,
        type: 'task_assigned',
        relatedId: task.id,
        relatedType: 'task'
      });
    }

    res.json({
      success: true,
      message: 'Task updated successfully',
      task: updatedTask
    });

  } catch (error) {
    console.error('❌ Update task error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update task'
    });
  }
});

// @desc    Update task status (new format)
// @route   PATCH /api/tasks/:id/status
router.patch('/:id/status', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.user._id || req.user.id;

    // Validate status (new format)
    const validStatuses = ['todo', 'inprogress', 'done'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status. Must be todo, inprogress, or done'
      });
    }

    // Find the task first
    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'Task not found'
      });
    }

    // Get current status for activity log
    const currentStatus = task.status || 'todo';

    const updatedTask = await Task.updateStatus(id, status);

    // Log activity in task_activity table
    try {
      await global.queryWithRetry(`
        INSERT INTO task_activity (task_id, actor_id, kind, payload, created_at)
        VALUES ($1, $2, 'status_change', $3, CURRENT_TIMESTAMP)
      `, [id, userId, JSON.stringify({ from: currentStatus, to: status })]);
    } catch (activityError) {
      console.warn('Failed to log task activity:', activityError);
    }

    // Trigger real-time analytics update
    const websocketService = require('../services/websocketService');
    websocketService.triggerAnalyticsRefresh(task.groupCode);

    res.json({
      success: true,
      status: status,
      task: updatedTask
    });

  } catch (error) {
    console.error('❌ Update task status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update task status'
    });
  }
});

// @desc    Delete a task
// @route   DELETE /api/tasks/:id
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;

    // Find the task first
    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'Task not found'
      });
    }

    // Check if user has permission to delete (only creator)
    if (task.created_by !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to delete this task'
      });
    }

    await Task.deleteById(id);

    // Trigger real-time analytics update after task deletion
    const websocketService = require('../services/websocketService');
    websocketService.triggerAnalyticsRefresh(task.groupCode);


    // Optionally, create a notification for users assigned to the deleted task
    if (task.assigned_to) {
      await Notification.create({
        userId: task.assigned_to,
        title: 'Task Deleted',
        message: `Task "${task.title}" has been deleted.`,
        type: 'task_deleted',
        relatedId: task.id,
        relatedType: 'task'
      });
    }

    res.json({
      success: true,
      message: 'Task deleted successfully'
    });

  } catch (error) {
    console.error('❌ Delete task error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete task'
    });
  }
});

// Task analytics endpoint
router.get('/analytics/:timeRange', authenticateToken, async (req, res) => {
  try {
    const { timeRange } = req.params;
    const user = req.user;

    const timeRangeMap = {
      'week': 7,
      'month': 30,
      'quarter': 90,
      'year': 365,
      '7days': 7
    };

    const days = timeRangeMap[timeRange] || 30;
    const dateLimit = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Ensure completed_at column exists
    await global.queryWithRetry(`
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP;
    `);

    // Get task completion statistics
    const taskStats = await global.queryWithRetry(`
      SELECT 
        COUNT(*) as total_tasks,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tasks,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_tasks,
        COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress_tasks,
        AVG(CASE WHEN status = 'completed' AND completed_at IS NOT NULL 
            THEN EXTRACT(epoch FROM (completed_at - created_at))/86400 
            ELSE NULL END) as avg_completion_days
      FROM tasks t
      JOIN users u ON t.assigned_to = u.id
      WHERE u.group_code = $1 AND t.created_at >= $2
    `, [user.group_code, dateLimit.toISOString()]);

    // Get user performance
    const userPerformance = await global.queryWithRetry(`
      SELECT 
        u.name,
        u.id,
        COUNT(t.id) as assigned_tasks,
        COUNT(CASE WHEN t.status = 'completed' THEN 1 END) as completed_tasks,
        COUNT(CASE WHEN t.status = 'pending' THEN 1 END) as pending_tasks
      FROM users u
      LEFT JOIN tasks t ON u.id = t.assigned_to AND t.created_at >= $2
      WHERE u.group_code = $1
      GROUP BY u.id, u.name
      ORDER BY completed_tasks DESC
    `, [user.group_code, dateLimit.toISOString()]);

    // Get priority distribution
    const priorityStats = await global.queryWithRetry(`
      SELECT 
        priority,
        COUNT(*) as count,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_count
      FROM tasks t
      JOIN users u ON t.assigned_to = u.id
      WHERE u.group_code = $1 AND t.created_at >= $2
      GROUP BY priority
    `, [user.group_code, dateLimit.toISOString()]);

    // Get recent task trends
    const trendData = await global.queryWithRetry(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as tasks_created,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as tasks_completed
      FROM tasks t
      JOIN users u ON t.assigned_to = u.id
      WHERE u.group_code = $1 AND t.created_at >= $2
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `, [user.group_code, dateLimit.toISOString()]);

    const analytics = {
      overview: taskStats.rows[0],
      userPerformance: userPerformance.rows,
      priorityDistribution: priorityStats.rows,
      trends: trendData.rows,
      timeRange,
      generatedAt: new Date().toISOString()
    };

    res.json({
      success: true,
      data: analytics
    });

  } catch (error) {
    console.error('Error fetching task analytics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch task analytics'
    });
  }
});

// @desc    Get task activity
// @route   GET /api/tasks/:id/activity
router.get('/:id/activity', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await global.queryWithRetry(`
      SELECT ta.*, u.name as actor_name
      FROM task_activity ta
      JOIN users u ON ta.actor_id = u.id
      WHERE ta.task_id = $1
      ORDER BY ta.created_at DESC
    `, [id]);
    
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('Error fetching task activity:', err);
    res.status(500).json({ error: 'Failed to fetch task activity' });
  }
});

module.exports = router;