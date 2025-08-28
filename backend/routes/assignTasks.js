// backend/routes/assignTasks.js

const express = require('express');
const User = require('../models/User');
const Availability = require('../models/Availability');
const Task = require('../models/Task');
const protect = require('../middleware/auth');
const getCurrentWeek = require('../utils/weekKey');

const router = express.Router();

// Sample tasks to rotate weekly
const taskPool = [
  'Clean Kitchen',
  'Sweep Living Room',
  'Take Out Trash',
  'Mop Bathroom',
  'Buy Groceries',
  'Do Laundry'
];

// Assign tasks to roommates based on availability
router.post('/', protect, async (req, res) => {
  try {
    const currentUser = req.user;
    const week = getCurrentWeek();

    // Fetch all users in the same group
    const groupUsers = await User.find({ group_code: currentUser.group_code });

    console.log('📋 Group users found:', groupUsers.length);

    if (groupUsers.length === 0) {
      return res.status(400).json({ error: 'No group members found.' });
    }

    // For now, assign tasks to all group members (can be enhanced with availability later)
    const assignedTasks = [];
    let taskIndex = 0;
    let userIndex = 0;

    // Round-robin assignment of tasks to users
    while (taskIndex < taskPool.length) {
      const currentUserId = groupUsers[userIndex].id;
      
      console.log(`📝 Assigning "${taskPool[taskIndex]}" to user ${currentUserId}`);

      const task = await Task.create({
        title: taskPool[taskIndex],
        description: `Weekly task: ${taskPool[taskIndex]}`,
        priority: 'medium',
        createdBy: currentUser.id,
        assignedTo: currentUserId,
        groupCode: currentUser.group_code,
        status: 'pending'
      });

      assignedTasks.push(task);
      taskIndex++;
      userIndex = (userIndex + 1) % groupUsers.length; // Round-robin through users
    }

    console.log('✅ Tasks assigned successfully:', assignedTasks.length);

    res.status(200).json({
      message: `Tasks assigned successfully for week ${week}`,
      assignedTasks,
    });

  } catch (err) {
    console.error('Error in assigning tasks:', err);
    res.status(500).json({ error: 'Server error during task assignment.' });
  }
});

module.exports = router;
