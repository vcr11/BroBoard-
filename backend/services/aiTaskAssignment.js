
class AITaskAssignmentService {
  constructor() {
    this.skillPreferences = {
      'cleaning': ['kitchen', 'bathroom', 'living room', 'clean', 'wash', 'scrub', 'mop', 'vacuum', 'dust'],
      'maintenance': ['repair', 'fix', 'replace', 'maintenance', 'check', 'install', 'setup'],
      'shopping': ['groceries', 'household items', 'buy', 'shop', 'purchase', 'store', 'market'],
      'organization': ['declutter', 'organize', 'sort', 'arrange', 'tidy', 'filing', 'storage'],
      'cooking': ['cook', 'meal', 'dinner', 'lunch', 'breakfast', 'food', 'kitchen'],
      'outdoor': ['garden', 'lawn', 'yard', 'outdoor', 'trash', 'recycling']
    };
  }

  async analyzeUserPerformance(userId, timeRange = 30) {
    try {
      const pool = require('../models/database');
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
      
      const result = await pool.query(query, [userId]);
      
      if (result.rows.length === 0) {
        return {
          completionRate: 0,
          avgCompletionTime: 24,
          preferredTaskTypes: [],
          reliabilityScore: 70
        };
      }
      
      const data = result.rows[0];
      const completionRate = (data.completed_tasks / data.total_tasks) * 100;
      const reliabilityScore = Math.min(100, Math.max(50, completionRate + (data.total_tasks * 2)));
      
      return {
        completionRate: completionRate || 0,
        avgCompletionTime: data.avg_completion_hours || 24,
        preferredTaskTypes: this.extractTaskTypes(data.task_types || []),
        reliabilityScore: reliabilityScore
      };
    } catch (error) {
      console.error('Error analyzing user performance:', error);
      return { 
        completionRate: 70, 
        avgCompletionTime: 24, 
        preferredTaskTypes: [], 
        reliabilityScore: 70 
      };
    }
  }

  extractTaskTypes(taskTitles) {
    const categories = {};
    
    taskTitles.forEach(title => {
      if (!title) return;
      const lowerTitle = title.toLowerCase();
      Object.entries(this.skillPreferences).forEach(([category, words]) => {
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

  async calculateWorkloadBalance(groupCode) {
    try {
      const pool = require('../models/database');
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
      
      const result = await pool.query(query, [groupCode]);
      
      return result.rows.map(row => ({
        userId: row.id,
        name: row.name,
        workloadScore: parseInt(row.active_tasks || 0) + (parseInt(row.high_priority_tasks || 0) * 1.5),
        activeTasks: parseInt(row.active_tasks || 0),
        pendingTasks: parseInt(row.pending_tasks || 0),
        inProgressTasks: parseInt(row.in_progress_tasks || 0)
      }));
    } catch (error) {
      console.error('Error calculating workload balance:', error);
      return [];
    }
  }

  async assignTaskIntelligently(task, groupMembers, availabilityData) {
    try {
      console.log('🤖 Starting intelligent task assignment for:', task.title);
      
      const scores = [];
      const workloadData = await this.calculateWorkloadBalance(task.groupCode);
      
      for (const member of groupMembers) {
        const performance = await this.analyzeUserPerformance(member.id);
        const memberWorkload = workloadData.find(w => w.userId === member.id) || { workloadScore: 0 };
        
        const availability = availabilityData[member.id];
        const availabilityScore = this.calculateAvailabilityScore(availability);
        const skillScore = this.calculateSkillMatch(task.title, performance.preferredTaskTypes);
        
        const finalScore = 
          (performance.reliabilityScore * 0.25) +
          (availabilityScore * 0.30) +
          (skillScore * 0.25) +
          ((100 - Math.min(100, memberWorkload.workloadScore * 10)) * 0.20);
        
        scores.push({
          userId: member.id,
          name: member.name,
          score: finalScore,
          breakdown: {
            reliability: performance.reliabilityScore,
            availability: availabilityScore,
            skillMatch: skillScore,
            workloadBalance: 100 - Math.min(100, memberWorkload.workloadScore * 10)
          }
        });
      }
      
      scores.sort((a, b) => b.score - a.score);
      
      return {
        assignedTo: scores[0],
        allScores: scores,
        reasoning: this.generateAssignmentReasoning(scores[0])
      };
      
    } catch (error) {
      console.error('Error in AI task assignment:', error);
      return { 
        assignedTo: {
          userId: groupMembers[0]?.id,
          name: groupMembers[0]?.name,
          score: 50
        }, 
        allScores: [], 
        reasoning: 'Fallback assignment due to error' 
      };
    }
  }

  calculateAvailabilityScore(availability) {
    if (!availability || !availability.availability_data) {
      return 60;
    }
    
    let availabilityData = availability.availability_data;
    if (typeof availabilityData === 'string') {
      try {
        availabilityData = JSON.parse(availabilityData);
      } catch (e) {
        return 60;
      }
    }
    
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const timeSlots = ['morning', 'afternoon', 'evening'];
    
    let availableSlots = 0;
    days.forEach(day => {
      if (availabilityData[day]) {
        timeSlots.forEach(slot => {
          if (availabilityData[day][slot]) availableSlots++;
        });
      }
    });
    
    const maxSlots = 21;
    const baseScore = availableSlots > 0 ? 30 : 20;
    const additionalScore = (availableSlots / maxSlots) * 70;
    
    return Math.min(100, baseScore + additionalScore);
  }

  calculateSkillMatch(taskTitle, preferredTypes) {
    if (!taskTitle) return 50;
    
    const lowerTitle = taskTitle.toLowerCase();
    let matchScore = 30;
    
    Object.entries(this.skillPreferences).forEach(([category, keywords]) => {
      const hasMatch = keywords.some(keyword => lowerTitle.includes(keyword));
      if (hasMatch) {
        matchScore += 25;
        if (preferredTypes.includes(category)) {
          matchScore += 15;
        }
      }
    });
    
    return Math.min(100, matchScore);
  }

  generateAssignmentReasoning(assignment) {
    if (!assignment || !assignment.breakdown) {
      return `Assigned to ${assignment?.name || 'user'}`;
    }
    
    const reasons = [];
    
    if (assignment.breakdown.reliability > 75) {
      reasons.push("high reliability");
    }
    if (assignment.breakdown.availability > 70) {
      reasons.push("good availability");
    }
    if (assignment.breakdown.skillMatch > 60) {
      reasons.push("skill match");
    }
    if (assignment.breakdown.workloadBalance > 70) {
      reasons.push("balanced workload");
    }
    
    if (reasons.length === 0) {
      reasons.push("general suitability");
    }
    
    return `Assigned to ${assignment.name} based on: ${reasons.join(', ')}`;
  }

  async predictOptimalTiming(userId, taskType) {
    try {
      const pool = require('../models/database');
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
      
      const result = await pool.query(query, [userId]);
      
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

  // New method: Generate smart task recommendations
  async generateTaskRecommendations(groupCode, userId) {
    try {
      const pool = require('../models/database');
      
      // Get user's task history and preferences
      const userHistory = await this.analyzeUserPerformance(userId, 60);
      
      // Get group's common tasks
      const commonTasksQuery = `
        SELECT title, COUNT(*) as frequency
        FROM tasks t
        JOIN users u ON t.assigned_to = u.id
        WHERE u.group_code = $1
        AND t.created_at >= NOW() - INTERVAL '90 days'
        GROUP BY title
        ORDER BY frequency DESC
        LIMIT 10
      `;
      
      const commonTasks = await pool.query(commonTasksQuery, [groupCode]);
      
      // Generate personalized recommendations
      const recommendations = [];
      
      userHistory.preferredTaskTypes.forEach(category => {
        const taskSuggestions = this.generateTaskSuggestionsForCategory(category);
        recommendations.push(...taskSuggestions);
      });
      
      return {
        personalizedTasks: recommendations.slice(0, 5),
        commonTasks: commonTasks.rows,
        userPreferences: userHistory.preferredTaskTypes
      };
      
    } catch (error) {
      console.error('Error generating task recommendations:', error);
      return {
        personalizedTasks: [],
        commonTasks: [],
        userPreferences: []
      };
    }
  }

  generateTaskSuggestionsForCategory(category) {
    const suggestions = {
      'cleaning': [
        { title: 'Clean Kitchen', description: 'Deep clean kitchen surfaces and appliances', priority: 'high' },
        { title: 'Vacuum Living Room', description: 'Vacuum carpets and clean furniture', priority: 'medium' },
        { title: 'Clean Bathroom', description: 'Scrub bathroom surfaces and restock supplies', priority: 'high' }
      ],
      'maintenance': [
        { title: 'Check Smoke Detectors', description: 'Test and replace batteries if needed', priority: 'high' },
        { title: 'Inspect HVAC Filter', description: 'Check and replace air filter', priority: 'medium' },
        { title: 'Check Plumbing', description: 'Look for leaks and issues', priority: 'low' }
      ],
      'shopping': [
        { title: 'Grocery Shopping', description: 'Buy weekly groceries and household items', priority: 'high' },
        { title: 'Pharmacy Run', description: 'Pick up medications and health supplies', priority: 'medium' },
        { title: 'Hardware Store', description: 'Get maintenance and repair supplies', priority: 'low' }
      ],
      'organization': [
        { title: 'Organize Closet', description: 'Sort and organize bedroom closets', priority: 'low' },
        { title: 'File Documents', description: 'Organize important papers and documents', priority: 'medium' },
        { title: 'Declutter Living Space', description: 'Remove unnecessary items and organize', priority: 'medium' }
      ]
    };
    
    return suggestions[category] || [];
  }
}

module.exports = new AITaskAssignmentService();
