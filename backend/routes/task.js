const express = require('express');
const Task = require('../models/Task');
const Notification = require('../models/Notification');
const Availability = require('../models/Availability');
const User = require('../models/User');
const getCurrentWeek = require('../utils/weekKey');
const protect = require('../middleware/auth'); // Assuming 'protect' is the correct middleware, but the change uses 'authenticateToken'
const { pool } = require('../utils/dbWrapper');
// Removed caching for minimal application

const router = express.Router();

// @desc    Create a new task
// @route   POST /api/tasks
router.post('/', protect, async (req, res) => { // Changed from protect to authenticateToken as per the change snippet.
  try {
    console.log('📝 Creating task for user:', req.user?.id || req.user?._id);
    console.log('📋 Task data:', req.body);

    const { title, description, priority, dueDate } = req.body;
    const userId = req.user.id;
    const userGroupCode = req.user.groupCode;

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        error: 'Title and description are required'
      });
    }

    const query = `
      INSERT INTO tasks (title, description, assigned_to, created_by, priority, due_date, group_code, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
      RETURNING *
    `;

    const values = [
      title,
      description,
      userId, // initially assigned to creator
      userId,
      priority || 'medium',
      dueDate || null,
      userGroupCode
    ];

    const result = await pool.query(query, values);

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      task: result.rows[0],
      data: {
        task: result.rows[0]
      }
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
router.get('/', protect, async (req, res) => {
  try {
    const user = req.user;
    // Removed cacheKey logic as caching is removed.

    // Try to get from cache first
    // Removed cache get logic as caching is removed.

    // if (!tasks) {
    //   console.log('🔍 Cache miss for group tasks, fetching from database');
    //   tasks = await Task.findByGroupCode(user.group_code);

    //   // Cache for 5 minutes
    //   await cacheService.set(cacheKey, tasks, 300);
    // } else {
    //   console.log('✅ Cache hit for group tasks');
    // }
    console.log('🔍 Fetching tasks from database for group:', user.group_code);
    const tasks = await Task.findByGroupCode(user.group_code);

    res.json({
      success: true,
      tasks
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
router.get('/my', protect, async (req, res) => {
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
router.put('/:id', protect, async (req, res) => {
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

// @desc    Update task status
// @route   PATCH /api/tasks/:id/status
router.patch('/:id/status', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.user._id || req.user.id;

    // Validate status
    const validStatuses = ['pending', 'in_progress', 'completed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status. Must be pending, in_progress, or completed'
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

    // Check if user has permission to update status (creator or assigned user)
    if (task.created_by !== userId && task.assigned_to !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this task status'
      });
    }

    const updatedTask = await Task.updateStatus(id, status);

    // Send notification if task status changes to 'completed' by someone other than the assignee
    if (status === 'completed' && task.assigned_to && task.assigned_to !== userId) {
      await Notification.create({
        userId: task.assigned_to,
        title: 'Task Completed',
        message: `Task "${task.title}" has been completed.`,
        type: 'task_completed',
        relatedId: task.id,
        relatedType: 'task'
      });
    }

    res.json({
      success: true,
      message: 'Task status updated successfully',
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
router.delete('/:id', protect, async (req, res) => {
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

module.exports = router;