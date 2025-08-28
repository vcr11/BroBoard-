
class AITaskAssignmentService {
  constructor() {
    this.skillPreferences = {
      'cleaning': ['kitchen', 'bathroom', 'living room'],
      'maintenance': ['repair', 'fix', 'replace'],
      'shopping': ['groceries', 'household items'],
      'organization': ['declutter', 'organize', 'sort']
    };
  }

  // Analyze user performance history
  async analyzeUserPerformance(userId, timeRange = 30) {
    try {
      const query = `
        SELECT 
          COUNT(*) as total_tasks,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tasks,
          AVG(EXTRACT(EPOCH FROM (updated_at - created_at))/3600) as avg_completion_hours,
          array_agg(DISTINCT priority) as priority_levels,
          array_agg(DISTINCT LOWER(title)) as task_types
        FROM tasks 
        WHERE assigned_to = $1 
        AND created_at >= NOW() - INTERVAL '${timeRange} days'
        GROUP BY assigned_to
      `;
      
      const result = await global.pool.query(query, [userId]);
      
      if (result.rows.length === 0) {
        return {
          completionRate: 0,
          avgCompletionTime: 24,
          preferredTaskTypes: [],
          reliabilityScore: 50
        };
      }
      
      const data = result.rows[0];
      const completionRate = (data.completed_tasks / data.total_tasks) * 100;
      const reliabilityScore = Math.min(100, completionRate + (data.total_tasks * 2));
      
      return {
        completionRate: completionRate || 0,
        avgCompletionTime: data.avg_completion_hours || 24,
        preferredTaskTypes: this.extractTaskTypes(data.task_types || []),
        reliabilityScore: reliabilityScore
      };
    } catch (error) {
      console.error('Error analyzing user performance:', error);
      return { completionRate: 50, avgCompletionTime: 24, preferredTaskTypes: [], reliabilityScore: 50 };
    }
  }

  // Extract task categories from task titles using basic NLP
  extractTaskTypes(taskTitles) {
    const categories = {};
    const keywords = {
      'cleaning': ['clean', 'wash', 'scrub', 'mop', 'vacuum', 'dust'],
      'maintenance': ['fix', 'repair', 'replace', 'maintenance', 'check'],
      'shopping': ['buy', 'shop', 'groceries', 'purchase', 'get'],
      'organization': ['organize', 'sort', 'arrange', 'declutter', 'tidy']
    };

    taskTitles.forEach(title => {
      const lowerTitle = title.toLowerCase();
      Object.entries(keywords).forEach(([category, words]) => {
        if (words.some(word => lowerTitle.includes(word))) {
          categories[category] = (categories[category] || 0) + 1;
        }
      });
    });

    return Object.entries(categories)
      .sort(([,a], [,b]) => b - a)
      .map(([category]) => category)
      .slice(0, 3);
  }

  // Calculate workload balance
  async calculateWorkloadBalance(groupCode) {
    try {
      const query = `
        SELECT 
          u.id,
          u.name,
          COUNT(t.id) as active_tasks,
          COUNT(CASE WHEN t.status = 'pending' THEN 1 END) as pending_tasks,
          COUNT(CASE WHEN t.status = 'in_progress' THEN 1 END) as in_progress_tasks,
          COUNT(CASE WHEN t.priority = 'high' THEN 1 END) as high_priority_tasks
        FROM users u
        LEFT JOIN tasks t ON u.id = t.assigned_to AND t.status != 'completed'
        WHERE u.group_code = $1
        GROUP BY u.id, u.name
      `;
      
      const result = await global.pool.query(query, [groupCode]);
      
      return result.rows.map(row => ({
        userId: row.id,
        name: row.name,
        workloadScore: parseInt(row.active_tasks) + (parseInt(row.high_priority_tasks) * 1.5),
        activeTasks: parseInt(row.active_tasks),
        pendingTasks: parseInt(row.pending_tasks),
        inProgressTasks: parseInt(row.in_progress_tasks)
      }));
    } catch (error) {
      console.error('Error calculating workload balance:', error);
      return [];
    }
  }

  // AI-powered task assignment
  async assignTaskIntelligently(task, groupMembers, availabilityData) {
    try {
      const scores = [];
      
      for (const member of groupMembers) {
        const performance = await this.analyzeUserPerformance(member.id);
        const workload = await this.calculateWorkloadBalance(task.groupCode);
        const memberWorkload = workload.find(w => w.userId === member.id) || { workloadScore: 0 };
        
        // Calculate availability score
        const availability = availabilityData[member.id];
        const availabilityScore = this.calculateAvailabilityScore(availability);
        
        // Calculate skill match score
        const skillScore = this.calculateSkillMatch(task.title, performance.preferredTaskTypes);
        
        // Calculate final score
        const finalScore = 
          (performance.reliabilityScore * 0.3) +
          (availabilityScore * 0.25) +
          (skillScore * 0.25) +
          ((100 - memberWorkload.workloadScore) * 0.2); // Less workload = higher score
        
        scores.push({
          userId: member.id,
          name: member.name,
          score: finalScore,
          breakdown: {
            reliability: performance.reliabilityScore,
            availability: availabilityScore,
            skillMatch: skillScore,
            workloadBalance: 100 - memberWorkload.workloadScore
          }
        });
      }
      
      // Sort by score and return best match
      scores.sort((a, b) => b.score - a.score);
      
      return {
        assignedTo: scores[0],
        allScores: scores,
        reasoning: this.generateAssignmentReasoning(scores[0])
      };
      
    } catch (error) {
      console.error('Error in AI task assignment:', error);
      return { assignedTo: groupMembers[0], allScores: [], reasoning: 'Random assignment due to error' };
    }
  }

  calculateAvailabilityScore(availability) {
    if (!availability) return 30; // Default low score
    
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const timeSlots = ['morning', 'afternoon', 'evening'];
    
    let availableSlots = 0;
    days.forEach(day => {
      if (availability[day]) {
        timeSlots.forEach(slot => {
          if (availability[day][slot]) availableSlots++;
        });
      }
    });
    
    return Math.min(100, (availableSlots / 21) * 100); // 21 total possible slots
  }

  calculateSkillMatch(taskTitle, preferredTypes) {
    const lowerTitle = taskTitle.toLowerCase();
    let matchScore = 0;
    
    preferredTypes.forEach((type, index) => {
      const keywords = this.skillPreferences[type] || [];
      if (keywords.some(keyword => lowerTitle.includes(keyword))) {
        matchScore += (3 - index) * 20; // Higher score for preferred types
      }
    });
    
    return Math.min(100, matchScore || 20); // Minimum 20 for no clear match
  }

  generateAssignmentReasoning(assignment) {
    const reasons = [];
    
    if (assignment.breakdown.reliability > 80) {
      reasons.push("high reliability score");
    }
    if (assignment.breakdown.availability > 70) {
      reasons.push("good availability");
    }
    if (assignment.breakdown.skillMatch > 60) {
      reasons.push("skill match for this task type");
    }
    if (assignment.breakdown.workloadBalance > 60) {
      reasons.push("balanced workload distribution");
    }
    
    return reasons.length > 0 
      ? `Assigned to ${assignment.name} based on: ${reasons.join(', ')}`
      : `Assigned to ${assignment.name}`;
  }

  // Predict optimal task timing
  async predictOptimalTiming(userId, taskType) {
    try {
      const query = `
        SELECT 
          EXTRACT(HOUR FROM created_at) as hour,
          EXTRACT(DOW FROM created_at) as day_of_week,
          COUNT(*) as task_count,
          AVG(EXTRACT(EPOCH FROM (updated_at - created_at))/3600) as avg_completion_time
        FROM tasks 
        WHERE assigned_to = $1 
        AND status = 'completed'
        AND created_at >= NOW() - INTERVAL '60 days'
        GROUP BY EXTRACT(HOUR FROM created_at), EXTRACT(DOW FROM created_at)
        ORDER BY avg_completion_time ASC
        LIMIT 3
      `;
      
      const result = await global.pool.query(query, [userId]);
      
      if (result.rows.length > 0) {
        const bestTimes = result.rows.map(row => ({
          hour: parseInt(row.hour),
          dayOfWeek: parseInt(row.day_of_week),
          avgCompletionTime: parseFloat(row.avg_completion_time)
        }));
        
        return {
          recommendedTimes: bestTimes,
          suggestion: `Best performance typically between ${bestTimes[0].hour}:00 - ${bestTimes[0].hour + 2}:00`
        };
      }
      
      return {
        recommendedTimes: [],
        suggestion: "No historical data available for timing prediction"
      };
      
    } catch (error) {
      console.error('Error predicting optimal timing:', error);
      return { recommendedTimes: [], suggestion: "Unable to predict optimal timing" };
    }
  }
}

module.exports = new AITaskAssignmentService();
