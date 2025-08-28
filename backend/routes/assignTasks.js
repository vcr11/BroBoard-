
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

    // Get availability data for all group members
    const userAvailability = {};
    for (const user of groupUsers) {
      try {
        const availability = await Availability.findByUserId(user.id);
        if (availability && availability.length > 0) {
          const latestAvailability = availability[0]; // Get the most recent one
          if (latestAvailability.availability_data) {
            userAvailability[user.id] = {
              user: user,
              availability: latestAvailability.availability_data
            };
          } else {
            userAvailability[user.id] = {
              user: user,
              availability: null
            };
          }
        } else {
          userAvailability[user.id] = {
            user: user,
            availability: null
          };
        }
      } catch (error) {
        console.error(`Error fetching availability for user ${user.id}:`, error);
        userAvailability[user.id] = {
          user: user,
          availability: null
        };
      }
    }

    console.log('📅 User availability data:', Object.keys(userAvailability).length, 'users');

    // Calculate availability scores for each user
    const userScores = Object.entries(userAvailability).map(([userId, data]) => {
      let availableSlots = 0;
      
      if (data.availability) {
        // Count available time slots
        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
        const timeSlots = ['morning', 'afternoon', 'evening'];
        
        days.forEach(day => {
          if (data.availability[day]) {
            timeSlots.forEach(slot => {
              if (data.availability[day][slot]) {
                availableSlots++;
              }
            });
          }
        });
      } else {
        // If no availability data, give a lower priority score
        availableSlots = 5; // Lower than users with availability data
      }

      console.log(`👤 User ${data.user.name} has ${availableSlots} available slots`);

      return {
        userId: parseInt(userId),
        user: data.user,
        availableSlots,
        currentTaskCount: 0 // Will be updated as we assign tasks
      };
    });

    console.log('📊 User availability scores:', userScores.map(u => `${u.user.name}: ${u.availableSlots} slots`));

    // Sort users by availability (most available first) and current task count
    const sortUsersByAvailability = () => {
      return userScores.sort((a, b) => {
        // First, prioritize by current task count (fewer tasks = higher priority)
        if (a.currentTaskCount !== b.currentTaskCount) {
          return a.currentTaskCount - b.currentTaskCount;
        }
        // Then by availability (more availability = higher priority)
        return b.availableSlots - a.availableSlots;
      });
    };

    const assignedTasks = [];

    // Define task priorities and descriptions
    const taskDetails = taskPool.map(task => {
      const priorities = ['low', 'medium', 'high'];
      const priority = priorities[Math.floor(Math.random() * priorities.length)];
      
      return {
        title: task,
        description: `Weekly task: ${task}`,
        priority: priority,
        weight: priority === 'high' ? 3 : priority === 'medium' ? 2 : 1
      };
    });

    // Assign tasks based on availability, workload balance, and task priority
    for (const taskDetail of taskDetails) {
      const sortedUsers = sortUsersByAvailability();
      
      // Consider task weight in assignment - high priority tasks go to more available users
      let selectedUser;
      if (taskDetail.priority === 'high' && sortedUsers[0].availableSlots > 10) {
        selectedUser = sortedUsers[0]; // Most available user for high priority
      } else {
        // Distribute fairly among top available users
        const topUsers = sortedUsers.slice(0, Math.min(3, sortedUsers.length));
        selectedUser = topUsers[Math.floor(Math.random() * topUsers.length)];
      }

      console.log(`📝 Assigning "${taskDetail.title}" (${taskDetail.priority}) to user ${selectedUser.user.name} (${selectedUser.availableSlots} available slots, ${selectedUser.currentTaskCount} current tasks)`);

      const task = await Task.create({
        title: taskDetail.title,
        description: taskDetail.description,
        priority: taskDetail.priority,
        createdBy: currentUser.id,
        assignedTo: selectedUser.userId,
        groupCode: currentUser.group_code,
        status: 'pending'
      });

      assignedTasks.push(task);
      
      // Update the user's current task count for next assignment (weighted by priority)
      selectedUser.currentTaskCount += taskDetail.weight;
    }

    console.log('✅ Tasks assigned successfully based on availability:', assignedTasks.length);

    res.status(200).json({
      message: `Tasks assigned successfully for week ${week} based on availability`,
      assignedTasks,
      assignmentDetails: userScores.map(u => ({
        user: u.user.name,
        availableSlots: u.availableSlots,
        assignedTasks: u.currentTaskCount
      }))
    });

  } catch (err) {
    console.error('Error in assigning tasks:', err);
    res.status(500).json({ error: 'Server error during task assignment.' });
  }
});

// Assign existing unassigned tasks based on availability
router.post('/existing', protect, async (req, res) => {
  try {
    const currentUser = req.user;

    // Get all unassigned tasks in the group
    const unassignedTasks = await Task.findByGroupCode(currentUser.group_code);
    const tasksToAssign = unassignedTasks.filter(task => !task.assigned_to);

    console.log('📋 Found', tasksToAssign.length, 'unassigned tasks');

    if (tasksToAssign.length === 0) {
      return res.status(200).json({ 
        message: 'No unassigned tasks found',
        assignedTasks: []
      });
    }

    // Fetch all users in the same group
    const groupUsers = await User.find({ group_code: currentUser.group_code });

    if (groupUsers.length === 0) {
      return res.status(400).json({ error: 'No group members found.' });
    }

    // Get availability data for all group members
    const userAvailability = {};
    for (const user of groupUsers) {
      try {
        const availability = await Availability.findByUserId(user.id);
        if (availability && availability.length > 0) {
          const latestAvailability = availability[0];
          userAvailability[user.id] = {
            user: user,
            availability: latestAvailability.availability_data || null
          };
        } else {
          userAvailability[user.id] = {
            user: user,
            availability: null
          };
        }
      } catch (error) {
        console.error(`Error fetching availability for user ${user.id}:`, error);
        userAvailability[user.id] = {
          user: user,
          availability: null
        };
      }
    }

    // Calculate availability scores
    const userScores = Object.entries(userAvailability).map(([userId, data]) => {
      let availableSlots = 0;
      
      if (data.availability) {
        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
        const timeSlots = ['morning', 'afternoon', 'evening'];
        
        days.forEach(day => {
          if (data.availability[day]) {
            timeSlots.forEach(slot => {
              if (data.availability[day][slot]) {
                availableSlots++;
              }
            });
          }
        });
      } else {
        availableSlots = 10; // Default availability
      }

      // Count current assigned tasks
      const currentTasks = unassignedTasks.filter(task => 
        task.assigned_to && task.assigned_to.toString() === userId.toString()
      ).length;

      return {
        userId: parseInt(userId),
        user: data.user,
        availableSlots,
        currentTaskCount: currentTasks
      };
    });

    const assignedTasks = [];

    // Assign each unassigned task
    for (const task of tasksToAssign) {
      // Sort users by current task count and availability
      const sortedUsers = userScores.sort((a, b) => {
        if (a.currentTaskCount !== b.currentTaskCount) {
          return a.currentTaskCount - b.currentTaskCount;
        }
        return b.availableSlots - a.availableSlots;
      });

      const selectedUser = sortedUsers[0];

      console.log(`📝 Assigning "${task.title}" to user ${selectedUser.user.name}`);

      const updatedTask = await Task.updateById(task.id, {
        assigned_to: selectedUser.userId
      });

      assignedTasks.push(updatedTask);
      selectedUser.currentTaskCount++;
    }

    console.log('✅ Existing tasks assigned successfully:', assignedTasks.length);

    res.status(200).json({
      message: `${assignedTasks.length} tasks assigned based on availability`,
      assignedTasks,
      assignmentDetails: userScores.map(u => ({
        user: u.user.name,
        availableSlots: u.availableSlots,
        assignedTasks: u.currentTaskCount
      }))
    });

  } catch (err) {
    console.error('Error in assigning existing tasks:', err);
    res.status(500).json({ error: 'Server error during task assignment.' });
  }
});

module.exports = router;
