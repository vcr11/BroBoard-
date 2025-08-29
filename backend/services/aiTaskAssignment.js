
const pool = require('../models/database');

class AITaskAssignment {
  static async assignTaskIntelligently(task, groupMembers, availabilityData) {
    try {
      const scores = await this.calculateAssignmentScores(task, groupMembers, availabilityData);
      
      // Find the best candidate
      const bestCandidate = scores.reduce((best, current) => 
        current.score > best.score ? current : best
      );

      return {
        assignedTo: bestCandidate.userId,
        reasoning: bestCandidate.reasoning,
        confidence: bestCandidate.score,
        allScores: scores
      };
    } catch (error) {
      console.error('Error in intelligent task assignment:', error);
      
      // Fallback to random assignment
      const randomMember = groupMembers[Math.floor(Math.random() * groupMembers.length)];
      return {
        assignedTo: randomMember.id,
        reasoning: 'Random assignment due to analysis error',
        confidence: 0.3,
        allScores: []
      };
    }
  }

  static async calculateAssignmentScores(task, groupMembers, availabilityData) {
    const scores = [];
    const taskComplexity = this.calculateTaskComplexity(task);
    
    for (const member of groupMembers) {
      let score = 0.3; // Lower base score for more selective assignment
      let reasoning = [];

      // Factor 1: Availability with time-based weighting (35% weight)
      const availabilityScore = this.calculateAvailabilityScore(member.id, availabilityData);
      const timeBasedMultiplier = this.getTimeBasedMultiplier(task.dueDate);
      score += availabilityScore * 0.35 * timeBasedMultiplier;
      if (availabilityScore > 0.7) {
        reasoning.push('Excellent availability');
      } else if (availabilityScore > 0.5) {
        reasoning.push('Good availability');
      }

      // Factor 2: Workload balance (30% weight)
      const workloadScore = await this.calculateWorkloadScore(member.id, task.groupCode);
      score += workloadScore * 0.3;
      if (workloadScore > 0.5) {
        reasoning.push('Lower current workload');
      }

      // Factor 3: Task history and expertise (20% weight)
      const expertiseScore = await this.calculateExpertiseScore(member.id, task);
      score += expertiseScore * 0.2;
      if (expertiseScore > 0.5) {
        reasoning.push('Previous experience with similar tasks');
      }

      // Factor 4: Recent completion rate (10% weight)
      const completionScore = await this.calculateCompletionScore(member.id);
      score += completionScore * 0.1;
      if (completionScore > 0.7) {
        reasoning.push('High task completion rate');
      }

      scores.push({
        userId: member.id,
        userName: member.name,
        score: Math.min(1.0, score), // Cap at 1.0
        reasoning: reasoning.length > 0 ? reasoning.join(', ') : 'Standard assignment criteria'
      });
    }

    return scores.sort((a, b) => b.score - a.score);
  }

  static calculateAvailabilityScore(userId, availabilityData) {
    if (!availabilityData[userId] || !availabilityData[userId].availability_data) {
      return 0.3; // Default score if no availability data
    }

    const availability = availabilityData[userId].availability_data;
    const currentDay = new Date().toLocaleLowerCase();
    const currentHour = new Date().getHours();

    let timeSlot = 'morning';
    if (currentHour >= 12 && currentHour < 18) {
      timeSlot = 'afternoon';
    } else if (currentHour >= 18) {
      timeSlot = 'evening';
    }

    // Check if user is available for current time
    if (availability[currentDay] && availability[currentDay][timeSlot]) {
      return 0.9;
    }

    // Check general availability
    let availableSlots = 0;
    let totalSlots = 0;

    Object.keys(availability).forEach(day => {
      Object.keys(availability[day]).forEach(slot => {
        totalSlots++;
        if (availability[day][slot]) {
          availableSlots++;
        }
      });
    });

    return totalSlots > 0 ? availableSlots / totalSlots : 0.3;
  }

  static async calculateWorkloadScore(userId, groupCode) {
    try {
      const result = await pool.query(`
        SELECT COUNT(*) as pending_tasks
        FROM tasks t
        WHERE t.assigned_to = $1 
        AND t.status IN ('pending', 'in_progress')
        AND EXISTS (
          SELECT 1 FROM users u 
          WHERE u.id = t.assigned_to 
          AND u.group_code = $2
        )
      `, [userId, groupCode]);

      const pendingTasks = parseInt(result.rows[0].pending_tasks) || 0;
      
      // Inverse score - fewer pending tasks = higher score
      if (pendingTasks === 0) return 1.0;
      if (pendingTasks <= 2) return 0.8;
      if (pendingTasks <= 4) return 0.6;
      if (pendingTasks <= 6) return 0.4;
      return 0.2;
    } catch (error) {
      console.error('Error calculating workload score:', error);
      return 0.5;
    }
  }

  static async calculateExpertiseScore(userId, task) {
    try {
      // Simple keyword matching for now
      const keywords = this.extractKeywords(task.title);
      
      const result = await pool.query(`
        SELECT t.title, t.status
        FROM tasks t
        WHERE t.assigned_to = $1 
        AND t.status = 'completed'
        ORDER BY t.created_at DESC
        LIMIT 20
      `, [userId]);

      let matchingTasks = 0;
      let totalCompletedTasks = result.rows.length;

      result.rows.forEach(row => {
        const taskKeywords = this.extractKeywords(row.title);
        const commonKeywords = keywords.filter(keyword => 
          taskKeywords.some(tk => tk.includes(keyword) || keyword.includes(tk))
        );
        
        if (commonKeywords.length > 0) {
          matchingTasks++;
        }
      });

      if (totalCompletedTasks === 0) return 0.3;
      return matchingTasks / totalCompletedTasks;
    } catch (error) {
      console.error('Error calculating expertise score:', error);
      return 0.3;
    }
  }

  static async calculateCompletionScore(userId) {
    try {
      const result = await pool.query(`
        SELECT 
          COUNT(*) as total_tasks,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tasks
        FROM tasks t
        WHERE t.assigned_to = $1 
        AND t.created_at >= NOW() - INTERVAL '30 days'
      `, [userId]);

      const row = result.rows[0];
      const totalTasks = parseInt(row.total_tasks) || 0;
      const completedTasks = parseInt(row.completed_tasks) || 0;

      if (totalTasks === 0) return 0.5; // Neutral score for new users
      return completedTasks / totalTasks;
    } catch (error) {
      console.error('Error calculating completion score:', error);
      return 0.5;
    }
  }

  static extractKeywords(text) {
    const commonWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
    return text.toLowerCase()
      .split(/\s+/)
      .filter(word => word.length > 2 && !commonWords.includes(word));
  }

  static calculateTaskComplexity(task) {
    let complexity = 1;
    
    // Complexity based on description length
    const descLength = (task.description || '').length;
    if (descLength > 200) complexity += 0.5;
    if (descLength > 500) complexity += 0.5;
    
    // Complexity based on priority
    if (task.priority === 'high') complexity += 0.7;
    if (task.priority === 'medium') complexity += 0.3;
    
    // Complexity based on due date urgency
    if (task.dueDate) {
      const daysUntilDue = (new Date(task.dueDate) - new Date()) / (1000 * 60 * 60 * 24);
      if (daysUntilDue < 1) complexity += 0.8;
      else if (daysUntilDue < 3) complexity += 0.4;
    }
    
    return Math.min(complexity, 3); // Cap at 3
  }

  static getTimeBasedMultiplier(dueDate) {
    if (!dueDate) return 1;
    
    const daysUntilDue = (new Date(dueDate) - new Date()) / (1000 * 60 * 60 * 24);
    if (daysUntilDue < 1) return 1.5; // Urgent tasks get priority
    if (daysUntilDue < 3) return 1.2;
    return 1;
  }
}

module.exports = AITaskAssignment;
