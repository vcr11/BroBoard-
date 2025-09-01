const express = require('express');
const router = express.Router();
const { pool } = require('../models/database');
const auth = require('../middleware/auth');
const rateLimit = require('express-rate-limit');

// Rate limiting for assignment operations
const assignmentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // limit each IP to 10 requests per windowMs
  message: 'Too many assignment requests, please try again later'
});

// Assignment Engine - Core Logic
class AssignmentEngine {
  constructor(groupId, periodStart, periodEnd) {
    this.groupId = groupId;
    this.periodStart = periodStart;
    this.periodEnd = periodEnd;
  }

  async generateAssignments(templateId, weights = {}) {
    const defaultWeights = {
      overQuota: 0.4,
      outsidePreference: 0.2,
      deadlineRisk: 0.2,
      rotation: 0.1,
      skillMismatch: 0.1
    };
    this.weights = { ...defaultWeights, ...weights };

    // 1. Get template rules and generate task instances
    const taskInstances = await this.generateTaskInstances(templateId);
    
    // 2. Get group members and their availability
    const members = await this.getGroupMembers();
    
    // 3. Calculate current fairness state
    await this.calculateCurrentState(members);
    
    // 4. Run assignment algorithm
    const assignments = await this.runAssignmentAlgorithm(taskInstances, members);
    
    // 5. Calculate fairness metrics
    const metrics = this.calculateFairnessMetrics(assignments, members);
    
    return {
      assignments,
      unassigned: taskInstances.filter(t => !assignments.find(a => a.taskInstanceId === t.id)),
      metrics,
      members: members.map(m => ({
        ...m,
        assignedHours: assignments.filter(a => a.userId === m.id).reduce((sum, a) => sum + a.effortHours, 0),
        utilizationPercent: Math.round((assignments.filter(a => a.userId === m.id).reduce((sum, a) => sum + a.effortHours, 0) / m.weeklyCapacity) * 100)
      }))
    };
  }

  async generateTaskInstances(templateId) {
    const result = await pool.query(`
      SELECT tr.*, s.name as skill_name 
      FROM template_rules tr
      LEFT JOIN skills s ON tr.requires_skill_id = s.id
      WHERE tr.template_id = $1
    `, [templateId]);
    const rules = result.rows;

    const instances = [];
    const startDate = new Date(this.periodStart);
    const endDate = new Date(this.periodEnd);

    for (const rule of rules) {
      if (rule.frequency === 'weekly') {
        // Generate weekly instances
        let current = new Date(startDate);
        while (current <= endDate) {
          instances.push({
            id: `${rule.id}_${current.toISOString().split('T')[0]}`,
            ruleId: rule.id,
            taskName: rule.task_name,
            effortHours: rule.effort_hours,
            priority: rule.priority,
            requiredSkill: rule.skill_name,
            assigneesRequired: rule.assignees_required,
            timeWindow: rule.time_window ? JSON.parse(rule.time_window) : null,
            suggestedDate: new Date(current)
          });
          current.setDate(current.getDate() + 7);
        }
      } else {
        // One-off task
        instances.push({
          id: `${rule.id}_oneoff`,
          ruleId: rule.id,
          taskName: rule.task_name,
          effortHours: rule.effort_hours,
          priority: rule.priority,
          requiredSkill: rule.skill_name,
          assigneesRequired: rule.assignees_required,
          timeWindow: rule.time_window ? JSON.parse(rule.time_window) : null,
          suggestedDate: startDate
        });
      }
    }

    return instances;
  }

  async getGroupMembers() {
    const result = await pool.query(`
      SELECT u.id, u.name, u.weekly_capacity_hours,
             STRING_AGG(s.name, ',') as skills
      FROM users u
      JOIN group_members gm ON u.id = gm.user_id
      LEFT JOIN user_skills us ON u.id = us.user_id
      LEFT JOIN skills s ON us.skill_id = s.id
      WHERE gm.group_id = $1
      GROUP BY u.id, u.name, u.weekly_capacity_hours
    `, [this.groupId]);
    
    return result.rows.map(row => ({
      ...row,
      skills: row.skills ? row.skills.split(',') : [],
      weeklyCapacity: row.weekly_capacity_hours || 20,
      currentEffort: 0,
      carryDelta: 0
    }));
  }

  async calculateCurrentState(members) {
    // Get current period assignments and carryover
    for (const member of members) {
      const currentResult = await pool.query(`
        SELECT SUM(planned_effort) as total_effort
        FROM assignments 
        WHERE user_id = $1 AND group_id = $2 
        AND start_at >= $3 AND start_at <= $4
      `, [member.id, this.groupId, this.periodStart, this.periodEnd]);
      const currentAssignments = currentResult.rows[0]?.total_effort || 0;

      const carryResult = await pool.query(`
        SELECT carry_delta 
        FROM fairness_ledger 
        WHERE user_id = $1 AND group_id = $2
        ORDER BY period_end DESC LIMIT 1
      `, [member.id, this.groupId]);
      const carryover = carryResult.rows[0]?.carry_delta || 0;

      member.currentEffort = currentAssignments;
      member.carryDelta = carryover;
    }
  }

  async runAssignmentAlgorithm(taskInstances, members) {
    const assignments = [];
    const memberWorkload = new Map(members.map(m => [m.id, m.currentEffort]));
    
    // Calculate target effort per member
    const totalEffort = taskInstances.reduce((sum, t) => sum + t.effortHours, 0);
    const totalCapacity = members.reduce((sum, m) => sum + m.weeklyCapacity, 0);
    const targetEffortPerMember = totalEffort / members.length;

    // Sort tasks by priority and effort
    const sortedTasks = taskInstances.sort((a, b) => {
      if (a.priority !== b.priority) return b.priority - a.priority;
      return b.effortHours - a.effortHours;
    });

    for (const task of sortedTasks) {
      const candidates = this.findBestCandidates(task, members, memberWorkload, targetEffortPerMember);
      
      if (candidates.length > 0) {
        const bestCandidate = candidates[0];
        assignments.push({
          taskInstanceId: task.id,
          userId: bestCandidate.id,
          taskName: task.taskName,
          effortHours: task.effortHours,
          priority: task.priority,
          assignmentReason: bestCandidate.reason,
          suggestedStartTime: task.suggestedDate,
          status: 'planned'
        });
        
        memberWorkload.set(bestCandidate.id, memberWorkload.get(bestCandidate.id) + task.effortHours);
      }
    }

    return assignments;
  }

  findBestCandidates(task, members, memberWorkload, targetEffort) {
    const candidates = [];

    for (const member of members) {
      // Check skill requirement
      if (task.requiredSkill && !member.skills.includes(task.requiredSkill)) {
        continue;
      }

      const currentWorkload = memberWorkload.get(member.id);
      const afterAssignment = currentWorkload + task.effortHours;
      
      // Check capacity constraint
      if (afterAssignment > member.weeklyCapacity * 1.2) { // Allow 20% overflow
        continue;
      }

      // Calculate cost components
      const overQuotaCost = Math.max(0, (afterAssignment - targetEffort) / targetEffort);
      const capacityUtilization = afterAssignment / member.weeklyCapacity;
      
      const totalCost = 
        this.weights.overQuota * overQuotaCost +
        this.weights.deadlineRisk * (capacityUtilization > 0.8 ? 0.5 : 0);

      let reason = `Best match: `;
      if (overQuotaCost < 0.1) reason += `balanced workload, `;
      if (task.requiredSkill && member.skills.includes(task.requiredSkill)) reason += `has required skill, `;
      reason += `${Math.round(capacityUtilization * 100)}% capacity`;

      candidates.push({
        id: member.id,
        name: member.name,
        cost: totalCost,
        reason: reason.replace(/, $/, ''),
        utilizationAfter: Math.round(capacityUtilization * 100)
      });
    }

    return candidates.sort((a, b) => a.cost - b.cost);
  }

  calculateFairnessMetrics(assignments, members) {
    const memberEfforts = new Map();
    members.forEach(m => memberEfforts.set(m.id, 0));
    
    assignments.forEach(a => {
      memberEfforts.set(a.userId, memberEfforts.get(a.userId) + a.effortHours);
    });

    const efforts = Array.from(memberEfforts.values());
    const mean = efforts.reduce((sum, e) => sum + e, 0) / efforts.length;
    const variance = efforts.reduce((sum, e) => sum + Math.pow(e - mean, 2), 0) / efforts.length;
    const giniCoeff = this.calculateGini(efforts);

    return {
      fairnessIndex: Math.round(giniCoeff * 1000) / 1000,
      averageEffort: Math.round(mean * 10) / 10,
      effortVariance: Math.round(variance * 10) / 10,
      utilizationRange: {
        min: Math.min(...members.map(m => Math.round((memberEfforts.get(m.id) / m.weeklyCapacity) * 100))),
        max: Math.max(...members.map(m => Math.round((memberEfforts.get(m.id) / m.weeklyCapacity) * 100)))
      }
    };
  }

  calculateGini(values) {
    const sorted = values.slice().sort((a, b) => a - b);
    const n = sorted.length;
    const sum = sorted.reduce((acc, val) => acc + val, 0);
    
    if (sum === 0) return 0;
    
    let gini = 0;
    for (let i = 0; i < n; i++) {
      gini += (2 * (i + 1) - n - 1) * sorted[i];
    }
    
    return gini / (n * sum);
  }
}

// API Routes
router.post('/preview', assignmentLimiter, auth, async (req, res) => {
  try {
    const { templateId, periodStart, periodEnd, weights } = req.body;
    const groupId = req.user.selectedGroupId;

    if (!templateId || !periodStart || !periodEnd) {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    const engine = new AssignmentEngine(groupId, periodStart, periodEnd);
    const result = await engine.generateAssignments(templateId, weights);

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Assignment preview error:', error);
    res.status(500).json({ error: 'Failed to generate assignment preview' });
  }
});

router.post('/confirm', assignmentLimiter, auth, async (req, res) => {
  try {
    const { assignments, periodStart, periodEnd } = req.body;
    const groupId = req.user.selectedGroupId;

    // Save assignments to database
    const insertPromises = assignments.map(assignment => 
      pool.query(`
        INSERT INTO assignments (user_id, group_id, task_name, planned_effort, assignment_reason, start_at, end_at, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7, 'planned')
      `, [
        assignment.userId,
        groupId,
        assignment.taskName,
        assignment.effortHours,
        assignment.assignmentReason,
        assignment.suggestedStartTime,
        assignment.suggestedStartTime
      ])
    );
    
    await Promise.all(insertPromises);

    res.json({
      success: true,
      message: 'Assignments confirmed and saved'
    });
  } catch (error) {
    console.error('Assignment confirmation error:', error);
    res.status(500).json({ error: 'Failed to confirm assignments' });
  }
});

router.get('/fairness/:groupId', auth, async (req, res) => {
  try {
    const { groupId } = req.params;
    const { period } = req.query;

    const result = await pool.query(`
      SELECT u.name, fl.planned_effort, fl.actual_effort, fl.carry_delta, fl.fairness_score
      FROM fairness_ledger fl
      JOIN users u ON fl.user_id = u.id
      WHERE fl.group_id = $1 AND fl.period_start >= $2
      ORDER BY fl.period_start DESC
    `, [groupId, period || new Date().toISOString().split('T')[0]]);

    res.json({
      success: true,
      data: {
        members: result.rows,
        overallFairness: result.rows.length > 0 ? 
          result.rows.reduce((sum, r) => sum + (r.fairness_score || 0), 0) / result.rows.length : 0
      }
    });
  } catch (error) {
    console.error('Fairness report error:', error);
    res.status(500).json({ error: 'Failed to generate fairness report' });
  }
});

module.exports = router;