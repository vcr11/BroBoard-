// backend/routes/assignTasks.js

const express = require('express');
const Task = require('../models/Task');
const User = require('../models/User');
const Availability = require('../models/Availability');
const { createBroBot } = require('@broboard/brobot');
const authenticateToken = require('../middleware/auth');
const router = express.Router();

// Assign existing task to a user using AI
router.post('/existing', authenticateToken, async (req, res) => {
  try {
    const { taskId } = req.body;
    const user = req.user;

    if (!taskId) {
      return res.status(400).json({
        success: false,
        error: 'Task ID is required'
      });
    }

    // Get the task
    const taskResult = await global.queryWithRetry(`
      SELECT t.*, u.group_code 
      FROM tasks t 
      JOIN users u ON t.assigned_to = u.id 
      WHERE t.id = $1 AND u.group_code = $2
    `, [taskId, user.group_code]);

    if (taskResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Task not found'
      });
    }

    const task = taskResult.rows[0];

    // Get group members
    const membersResult = await global.queryWithRetry(`
      SELECT id, name, email 
      FROM users 
      WHERE group_code = $1
    `, [user.group_code]);

    const groupMembers = membersResult.rows;

    // Get availability data
    const availabilityResult = await global.queryWithRetry(`
      SELECT user_id, availability_data 
      FROM availability 
      WHERE user_id = ANY($1)
    `, [groupMembers.map(m => m.id)]);

    const availabilityData = {};
    availabilityResult.rows.forEach(row => {
      availabilityData[row.user_id] = row;
    });

    // Use AI to assign task
    const broBot = createBroBot();
    const assignment = await broBot.assignTaskIntelligently(
      task, 
      groupMembers, 
      availabilityData
    );

    // Update task assignment
    await global.queryWithRetry(`
      UPDATE tasks 
      SET assigned_to = $1, 
          updated_at = NOW() 
      WHERE id = $2
    `, [assignment.assignedTo, taskId]);

    res.json({
      success: true,
      data: {
        taskId,
        assignedTo: assignment.assignedTo,
        reasoning: assignment.reasoning,
        confidence: assignment.confidence
      }
    });

  } catch (error) {
    console.error('Error assigning existing task:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to assign task'
    });
  }
});

// Create and assign new task using AI
router.post('/new', authenticateToken, async (req, res) => {
  try {
    const { title, description, priority, dueDate } = req.body;
    const user = req.user;

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        error: 'Title and description are required'
      });
    }

    // Get group members
    const membersResult = await global.queryWithRetry(`
      SELECT id, name, email 
      FROM users 
      WHERE group_code = $1
    `, [user.group_code]);

    const groupMembers = membersResult.rows;

    // Get availability data
    const availabilityResult = await global.queryWithRetry(`
      SELECT user_id, availability_data 
      FROM availability 
      WHERE user_id = ANY($1)
    `, [groupMembers.map(m => m.id)]);

    const availabilityData = {};
    availabilityResult.rows.forEach(row => {
      availabilityData[row.user_id] = row;
    });

    const taskData = {
      title,
      description,
      priority: priority || 'medium',
      dueDate,
      groupCode: user.group_code
    };

    // Use AI to assign task
    const broBot = createBroBot();
    const assignment = await broBot.assignTaskIntelligently(
      taskData, 
      groupMembers, 
      availabilityData
    );

    // Create the task
    const taskResult = await global.queryWithRetry(`
      INSERT INTO tasks (title, description, priority, due_date, assigned_to, created_by, status, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, 'pending', NOW(), NOW())
      RETURNING id
    `, [title, description, priority || 'medium', dueDate, assignment.assignedTo, user.id]);

    const taskId = taskResult.rows[0].id;

    res.json({
      success: true,
      data: {
        taskId,
        assignedTo: assignment.assignedTo,
        reasoning: assignment.reasoning,
        confidence: assignment.confidence,
        message: 'Task created and assigned using AI'
      }
    });

  } catch (error) {
    console.error('Error creating and assigning new task:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create and assign task'
    });
  }
});

module.exports = router;

// @desc    Auto assign tasks to group members
// @route   POST /api/assign-tasks
router.post('/', authenticateToken, async (req, res) => {
  try {
    console.log('🤖 Starting auto task assignment for user:', req.user?.id);

    const currentUser = req.user;
    const userGroupCode = currentUser.group_code;

    if (!userGroupCode) {
      return res.status(400).json({
        success: false,
        error: 'User must be part of a group to assign tasks'
      });
    }

    // Get all group members using the correct method
    const groupUsers = await User.find({ group_code: userGroupCode });
    console.log('👥 Found group members:', groupUsers.length);

    if (groupUsers.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No group members found'
      });
    }

    // Get availability data for all users
    const userAvailability = {};
    for (const user of groupUsers) {
      try {
        const availability = await Availability.findByUserId(user.id);
        userAvailability[user.id] = availability[0] || null; // findByUserId returns array
      } catch (error) {
        console.warn(`Could not fetch availability for user ${user.id}:`, error);
        userAvailability[user.id] = null;
      }
    }

    console.log('📅 Fetched availability for users:', Object.keys(userAvailability));

    const assignedTasks = [];

    // Define predefined task details for auto assignment
    const taskDetails = [
      { title: 'Clean Kitchen', description: 'Deep clean kitchen surfaces, appliances, and sink', priority: 'high', estimatedTime: 60, category: 'cleaning' },
      { title: 'Sweep Living Room', description: 'Vacuum/sweep living room and organize furniture', priority: 'medium', estimatedTime: 30, category: 'cleaning' },
      { title: 'Take Out Trash', description: 'Empty all trash bins and take to curb', priority: 'medium', estimatedTime: 15, category: 'maintenance' },
      { title: 'Mop Bathroom', description: 'Clean and mop bathroom floors and surfaces', priority: 'high', estimatedTime: 45, category: 'cleaning' },
      { title: 'Buy Groceries', description: 'Shop for household groceries and essentials', priority: 'medium', estimatedTime: 90, category: 'shopping' },
      { title: 'Do Laundry', description: 'Wash, dry, and fold communal laundry', priority: 'low', estimatedTime: 120, category: 'maintenance' }
    ];

    // Use AI-powered task assignment
    for (const taskDetail of taskDetails) {
      try {
        const taskForAssignment = {
          title: taskDetail.title,
          description: taskDetail.description,
          priority: taskDetail.priority,
          estimatedTime: taskDetail.estimatedTime,
          groupCode: userGroupCode
        };

        // Get AI assignment recommendation
        const broBot = createBroBot();
        const aiAssignment = await broBot.assignTaskIntelligently(
          taskForAssignment, 
          groupUsers, 
          userAvailability
        );

        const selectedUser = aiAssignment.assignedTo;

        if (!selectedUser || !selectedUser.userId) {
          console.error('Invalid assignment result:', aiAssignment);
          continue;
        }

        console.log(`🤖 AI Assignment: "${taskDetail.title}" to ${selectedUser.name}`);
        console.log(`📊 Reasoning: ${aiAssignment.reasoning}`);

        const task = await Task.create({
          title: taskDetail.title,
          description: taskDetail.description,
          priority: taskDetail.priority,
          createdBy: currentUser.id,
          assignedTo: selectedUser.userId,
          groupCode: userGroupCode,
          status: 'pending'
        });

        assignedTasks.push({
          ...task,
          aiAssignmentReasoning: aiAssignment.reasoning,
          assignmentScores: aiAssignment.allScores
        });

      } catch (taskError) {
        console.error(`Error creating task "${taskDetail.title}":`, taskError);
        // Continue with other tasks instead of failing completely
      }
    }

    console.log('✅ Tasks assigned successfully:', assignedTasks.length);

    if (assignedTasks.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Failed to assign any tasks. Please check group members and try again.'
      });
    }

    res.json({
      success: true,
      message: `Successfully assigned ${assignedTasks.length} tasks to group members`,
      assignedTasks: assignedTasks.map(task => ({
        id: task.id,
        title: task.title,
        assignedTo: task.assigned_to,
        reasoning: task.aiAssignmentReasoning
      })),
      taskCount: assignedTasks.length
    });

  } catch (err) {
    console.error('Error in assigning tasks:', err);
    console.error('Stack trace:', err.stack);
    res.status(500).json({ 
      success: false,
      error: 'Server error during task assignment. Please try again.'
    });
  }
});

module.exports = router;