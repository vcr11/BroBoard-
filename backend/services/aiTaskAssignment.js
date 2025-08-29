class AITaskAssignment {
  static async assignTaskIntelligently(task, groupMembers, availabilityData) {
    try {
      const scores = [];

      for (const member of groupMembers) {
        const score = await this.calculateAssignmentScore(member, task, availabilityData[member.id]);
        scores.push({
          userId: member.id,
          name: member.name,
          score: score,
          reasoning: this.generateReasoning(member, score)
        });
      }

      // Sort by score (highest first)
      scores.sort((a, b) => b.score - a.score);

      const bestCandidate = scores[0];

      return {
        assignedTo: bestCandidate,
        reasoning: `${bestCandidate.name} was selected with a score of ${bestCandidate.score.toFixed(1)}/100 based on availability and workload balance.`,
        allScores: scores
      };
    } catch (error) {
      console.error('Error in AI task assignment:', error);

      // Fallback to random assignment
      const randomMember = groupMembers[Math.floor(Math.random() * groupMembers.length)];
      return {
        assignedTo: {
          userId: randomMember.id,
          name: randomMember.name,
          score: 50
        },
        reasoning: 'Random assignment due to AI analysis error',
        allScores: []
      };
    }
  }

  static async calculateAssignmentScore(member, task, availability) {
    let score = 50; // Base score

    try {
      // Factor 1: Availability (0-25 points)
      if (availability && availability.availability_data) {
        const availabilityScore = this.calculateAvailabilityScore(availability.availability_data);
        score += availabilityScore * 0.25;
      }

      // Factor 2: Workload balance (0-25 points)
      const workloadScore = await this.calculateWorkloadScore(member.id);
      score += workloadScore * 0.25;

      // Factor 3: Past performance (0-25 points)
      const performanceScore = await this.calculatePerformanceScore(member.id);
      score += performanceScore * 0.25;

      // Factor 4: Task preference/skill match (0-25 points)
      const skillScore = this.calculateSkillScore(member, task);
      score += skillScore * 0.25;

      return Math.min(100, Math.max(0, score));
    } catch (error) {
      console.error('Error calculating assignment score:', error);
      return 50; // Default score on error
    }
  }

  static calculateAvailabilityScore(availabilityData) {
    try {
      if (!availabilityData || typeof availabilityData !== 'object') {
        return 50; // Default if no availability data
      }

      let availableSlots = 0;
      let totalSlots = 0;

      const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
      const timeSlots = ['morning', 'afternoon', 'evening'];

      days.forEach(day => {
        if (availabilityData[day]) {
          timeSlots.forEach(slot => {
            totalSlots++;
            if (availabilityData[day][slot] === true) {
              availableSlots++;
            }
          });
        }
      });

      return totalSlots > 0 ? (availableSlots / totalSlots) * 100 : 50;
    } catch (error) {
      console.error('Error calculating availability score:', error);
      return 50;
    }
  }

  static async calculateWorkloadScore(userId) {
    try {
      const pool = require('../models/database');

      // Get current pending tasks for this user
      const result = await pool.query(`
        SELECT COUNT(*) as pending_count
        FROM tasks 
        WHERE assigned_to = $1 AND status = 'pending'
      `, [userId]);

      const pendingTasks = parseInt(result.rows[0].pending_count) || 0;

      // Lower workload = higher score
      if (pendingTasks === 0) return 100;
      if (pendingTasks <= 2) return 80;
      if (pendingTasks <= 5) return 60;
      if (pendingTasks <= 8) return 40;
      return 20;
    } catch (error) {
      console.error('Error calculating workload score:', error);
      return 50;
    }
  }

  static async calculatePerformanceScore(userId) {
    try {
      const pool = require('../models/database');

      // Get completion rate for last 30 days
      const result = await pool.query(`
        SELECT 
          COUNT(*) as total_tasks,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tasks
        FROM tasks 
        WHERE assigned_to = $1 
        AND created_at >= NOW() - INTERVAL '30 days'
      `, [userId]);

      const row = result.rows[0];
      const totalTasks = parseInt(row.total_tasks) || 0;
      const completedTasks = parseInt(row.completed_tasks) || 0;

      if (totalTasks === 0) return 75; // Default for new users

      const completionRate = (completedTasks / totalTasks) * 100;
      return Math.min(100, completionRate);
    } catch (error) {
      console.error('Error calculating performance score:', error);
      return 50;
    }
  }

  static calculateSkillScore(member, task) {
    try {
      // Simple keyword matching for now
      // In a real implementation, this could be more sophisticated
      const taskTitle = (task.title || '').toLowerCase();
      const memberName = (member.name || '').toLowerCase();

      // Basic skill matching (placeholder logic)
      let score = 50; // Base score

      // Kitchen tasks
      if (taskTitle.includes('kitchen') || taskTitle.includes('cook') || taskTitle.includes('food')) {
        score += 20;
      }

      // Cleaning tasks
      if (taskTitle.includes('clean') || taskTitle.includes('tidy') || taskTitle.includes('organize')) {
        score += 15;
      }

      // Shopping tasks
      if (taskTitle.includes('shop') || taskTitle.includes('buy') || taskTitle.includes('grocery')) {
        score += 10;
      }

      return Math.min(100, score);
    } catch (error) {
      console.error('Error calculating skill score:', error);
      return 50;
    }
  }

  static generateReasoning(member, score) {
    if (score >= 80) {
      return `${member.name} is an excellent choice with high availability and good task completion history.`;
    } else if (score >= 60) {
      return `${member.name} is a good choice with decent availability and performance.`;
    } else if (score >= 40) {
      return `${member.name} is available but may have higher workload or lower recent performance.`;
    } else {
      return `${member.name} has limited availability or high current workload.`;
    }
  }
}

module.exports = AITaskAssignment;