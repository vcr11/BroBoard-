const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

// Auto-assign unassigned tasks
router.post('/run', auth, async (req, res) => {
  const userId = req.user.id;
  
  try {
    // Get user's group
    const userResult = await global.queryWithRetry(
      'SELECT group_code FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const groupCode = userResult.rows[0].group_code;
    
    // Get unassigned tasks
    const unassignedTasks = await global.queryWithRetry(`
      SELECT t.*
      FROM tasks t
      JOIN users u ON t.created_by = u.id
      WHERE t.assigned_to IS NULL 
        AND (t.status = 'pending' OR t.status = 'todo' OR t.status IS NULL)
        AND u.group_code = $1
      ORDER BY 
        CASE t.priority 
          WHEN 'high' THEN 1
          WHEN 'medium' THEN 2
          WHEN 'low' THEN 3
          ELSE 2
        END,
        t.created_at ASC
    `, [groupCode]);
    
    // Get group members with current workload
    const members = await global.queryWithRetry(`
      SELECT u.id, u.name,
        COUNT(CASE WHEN t.status IN ('pending', 'in_progress', 'todo', 'inprogress') THEN 1 END) as current_workload
      FROM users u
      LEFT JOIN tasks t ON u.id = t.assigned_to
      WHERE u.group_code = $1
      GROUP BY u.id, u.name
      ORDER BY current_workload ASC, RANDOM()
    `, [groupCode]);
    
    const assignments = [];
    const unassignedRemaining = [];
    
    for (const task of unassignedTasks.rows) {
      let candidates = [...members.rows];
      
      // Simple availability check - get members who have availability today
      const today = new Date().getDay();
      const availableMembers = await global.queryWithRetry(`
        SELECT DISTINCT user_id FROM availability
        WHERE day_of_week = $1
      `, [today]);
      
      const availableIds = availableMembers.rows.map(a => a.user_id);
      
      // Prefer available members, but don't exclude others
      candidates.sort((a, b) => {
        const aAvailable = availableIds.includes(a.id) ? 0 : 1;
        const bAvailable = availableIds.includes(b.id) ? 0 : 1;
        if (aAvailable !== bAvailable) return aAvailable - bAvailable;
        return a.current_workload - b.current_workload;
      });
      
      if (candidates.length > 0) {
        // Assign to best candidate
        const assignee = candidates[0];
        
        await global.queryWithRetry(
          'UPDATE tasks SET assigned_to = $1 WHERE id = $2',
          [assignee.id, task.id]
        );
        
        // Log assignment activity if table exists
        try {
          await global.queryWithRetry(`
            INSERT INTO task_activity (task_id, actor_id, kind, payload, created_at)
            VALUES ($1, $2, 'auto_assign', $3, CURRENT_TIMESTAMP)
          `, [task.id, userId, JSON.stringify({ assignedTo: assignee.id, assignedName: assignee.name })]);
        } catch (activityError) {
          console.warn('Could not log task activity:', activityError.message);
        }
        
        assignments.push({
          taskId: task.id,
          taskTitle: task.title,
          assignedTo: assignee.name,
          workloadBefore: assignee.current_workload
        });
        
        // Update workload for next iteration
        assignee.current_workload += 1;
      } else {
        unassignedRemaining.push({
          taskId: task.id,
          taskTitle: task.title,
          reason: 'No available members'
        });
      }
    }
    
    res.json({
      success: true,
      summary: {
        totalTasks: unassignedTasks.rows.length,
        assigned: assignments.length,
        unassigned: unassignedRemaining.length
      },
      assignments,
      unassignedRemaining
    });
    
  } catch (error) {
    console.error('Auto-assign error:', error);
    res.status(500).json({ error: 'Failed to auto-assign tasks' });
  }
});

module.exports = router;