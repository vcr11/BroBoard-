
class ConflictResolutionService {
  constructor() {
    this.fairnessThresholds = {
      taskDistribution: 0.2, // 20% deviation acceptable
      expenseContribution: 0.15, // 15% deviation acceptable  
      completionRate: 0.3 // 30% deviation acceptable
    };
  }

  // Calculate fairness metrics
  async calculateFairnessMetrics(groupCode) {
    try {
      const [taskMetrics, expenseMetrics, performanceMetrics] = await Promise.all([
        this.calculateTaskFairness(groupCode),
        this.calculateExpenseFairness(groupCode),
        this.calculatePerformanceFairness(groupCode)
      ]);

      const overallFairness = this.calculateOverallFairness(taskMetrics, expenseMetrics, performanceMetrics);
      
      return {
        overall: overallFairness,
        tasks: taskMetrics,
        expenses: expenseMetrics,
        performance: performanceMetrics,
        recommendations: this.generateFairnessRecommendations(taskMetrics, expenseMetrics, performanceMetrics)
      };
      
    } catch (error) {
      console.error('Error calculating fairness metrics:', error);
      return { overall: { score: 50, issues: [] }, tasks: {}, expenses: {}, performance: {} };
    }
  }

  async calculateTaskFairness(groupCode) {
    try {
      const query = `
        SELECT 
          u.id,
          u.name,
          COUNT(t.id) as total_tasks,
          COUNT(CASE WHEN t.status = 'completed' THEN 1 END) as completed_tasks,
          COUNT(CASE WHEN t.priority = 'high' THEN 1 END) as high_priority_tasks,
          AVG(CASE WHEN t.status = 'completed' 
              THEN EXTRACT(EPOCH FROM (t.updated_at - t.created_at))/3600 
              ELSE NULL END) as avg_completion_hours
        FROM users u
        LEFT JOIN tasks t ON u.id = t.assigned_to 
        WHERE u.group_code = $1
        GROUP BY u.id, u.name
      `;
      
      const result = await global.pool.query(query, [groupCode]);
      const members = result.rows.map(row => ({
        userId: row.id,
        name: row.name,
        totalTasks: parseInt(row.total_tasks) || 0,
        completedTasks: parseInt(row.completed_tasks) || 0,
        highPriorityTasks: parseInt(row.high_priority_tasks) || 0,
        avgCompletionHours: parseFloat(row.avg_completion_hours) || 0,
        completionRate: row.total_tasks > 0 ? (parseInt(row.completed_tasks) / parseInt(row.total_tasks)) * 100 : 0
      }));

      if (members.length === 0) return { members: [], fairnessScore: 100, issues: [] };

      const avgTasksPerMember = members.reduce((sum, m) => sum + m.totalTasks, 0) / members.length;
      const avgCompletionRate = members.reduce((sum, m) => sum + m.completionRate, 0) / members.length;

      const issues = [];
      members.forEach(member => {
        const taskDeviation = Math.abs(member.totalTasks - avgTasksPerMember) / avgTasksPerMember;
        const completionDeviation = Math.abs(member.completionRate - avgCompletionRate) / 100;
        
        if (taskDeviation > this.fairnessThresholds.taskDistribution) {
          issues.push({
            type: 'task_distribution',
            member: member.name,
            issue: member.totalTasks > avgTasksPerMember ? 'overloaded' : 'underutilized',
            severity: taskDeviation > 0.4 ? 'high' : 'medium'
          });
        }
        
        if (completionDeviation > this.fairnessThresholds.completionRate) {
          issues.push({
            type: 'completion_rate',
            member: member.name,
            issue: member.completionRate < avgCompletionRate ? 'low_completion' : 'high_performer',
            severity: completionDeviation > 0.5 ? 'high' : 'medium'
          });
        }
      });

      const fairnessScore = Math.max(0, 100 - (issues.length * 15));
      
      return { members, fairnessScore, issues, avgTasksPerMember, avgCompletionRate };
      
    } catch (error) {
      console.error('Error calculating task fairness:', error);
      return { members: [], fairnessScore: 50, issues: [] };
    }
  }

  async calculateExpenseFairness(groupCode) {
    try {
      const query = `
        SELECT 
          u.id,
          u.name,
          COALESCE(SUM(CASE WHEN e.paid_by = u.id THEN e.amount ELSE 0 END), 0) as total_paid,
          COUNT(CASE WHEN e.paid_by = u.id THEN 1 END) as expenses_paid,
          COALESCE(AVG(CASE WHEN e.paid_by = u.id THEN e.amount END), 0) as avg_expense_amount
        FROM users u
        LEFT JOIN expenses e ON e.group_code = u.group_code
        WHERE u.group_code = $1
        AND (e.created_at >= NOW() - INTERVAL '30 days' OR e.created_at IS NULL)
        GROUP BY u.id, u.name
      `;
      
      const result = await global.pool.query(query, [groupCode]);
      const members = result.rows.map(row => ({
        userId: row.id,
        name: row.name,
        totalPaid: parseFloat(row.total_paid) || 0,
        expensesPaid: parseInt(row.expenses_paid) || 0,
        avgExpenseAmount: parseFloat(row.avg_expense_amount) || 0
      }));

      if (members.length === 0) return { members: [], fairnessScore: 100, issues: [] };

      const totalGroupExpenses = members.reduce((sum, m) => sum + m.totalPaid, 0);
      const avgContribution = totalGroupExpenses / members.length;

      const issues = [];
      members.forEach(member => {
        if (totalGroupExpenses > 0) {
          const contributionDeviation = Math.abs(member.totalPaid - avgContribution) / avgContribution;
          
          if (contributionDeviation > this.fairnessThresholds.expenseContribution) {
            issues.push({
              type: 'expense_contribution',
              member: member.name,
              issue: member.totalPaid > avgContribution ? 'overpaying' : 'underpaying',
              severity: contributionDeviation > 0.3 ? 'high' : 'medium',
              amount: Math.abs(member.totalPaid - avgContribution)
            });
          }
        }
      });

      const fairnessScore = Math.max(0, 100 - (issues.length * 20));
      
      return { members, fairnessScore, issues, avgContribution, totalGroupExpenses };
      
    } catch (error) {
      console.error('Error calculating expense fairness:', error);
      return { members: [], fairnessScore: 50, issues: [] };
    }
  }

  async calculatePerformanceFairness(groupCode) {
    try {
      // Get performance metrics over last 30 days
      const query = `
        SELECT 
          u.id,
          u.name,
          COUNT(t.id) as total_assigned,
          COUNT(CASE WHEN t.status = 'completed' AND t.updated_at >= NOW() - INTERVAL '30 days' THEN 1 END) as completed_on_time,
          COUNT(CASE WHEN t.due_date < NOW() AND t.status != 'completed' THEN 1 END) as overdue_tasks,
          AVG(CASE WHEN t.status = 'completed' 
              THEN EXTRACT(EPOCH FROM (t.updated_at - t.created_at))/86400 
              ELSE NULL END) as avg_completion_days
        FROM users u
        LEFT JOIN tasks t ON u.id = t.assigned_to 
        WHERE u.group_code = $1
        AND (t.created_at >= NOW() - INTERVAL '30 days' OR t.created_at IS NULL)
        GROUP BY u.id, u.name
      `;
      
      const result = await global.pool.query(query, [groupCode]);
      const members = result.rows.map(row => ({
        userId: row.id,
        name: row.name,
        totalAssigned: parseInt(row.total_assigned) || 0,
        completedOnTime: parseInt(row.completed_on_time) || 0,
        overdueTasks: parseInt(row.overdue_tasks) || 0,
        avgCompletionDays: parseFloat(row.avg_completion_days) || 0,
        performanceScore: this.calculatePerformanceScore(row)
      }));

      const avgPerformanceScore = members.reduce((sum, m) => sum + m.performanceScore, 0) / members.length;
      
      const issues = [];
      members.forEach(member => {
        if (member.overdueTasks > 2) {
          issues.push({
            type: 'overdue_tasks',
            member: member.name,
            issue: 'multiple_overdue',
            severity: member.overdueTasks > 5 ? 'high' : 'medium',
            count: member.overdueTasks
          });
        }
        
        if (member.performanceScore < avgPerformanceScore * 0.7) {
          issues.push({
            type: 'low_performance',
            member: member.name,
            issue: 'below_average_performance',
            severity: member.performanceScore < avgPerformanceScore * 0.5 ? 'high' : 'medium'
          });
        }
      });

      const fairnessScore = Math.max(0, 100 - (issues.length * 12));
      
      return { members, fairnessScore, issues, avgPerformanceScore };
      
    } catch (error) {
      console.error('Error calculating performance fairness:', error);
      return { members: [], fairnessScore: 50, issues: [] };
    }
  }

  calculatePerformanceScore(userData) {
    const totalTasks = parseInt(userData.total_assigned) || 0;
    const completed = parseInt(userData.completed_on_time) || 0;
    const overdue = parseInt(userData.overdue_tasks) || 0;
    const avgDays = parseFloat(userData.avg_completion_days) || 0;

    if (totalTasks === 0) return 50; // Neutral score for no tasks

    let score = 0;
    
    // Completion rate (40% of score)
    const completionRate = (completed / totalTasks) * 100;
    score += (completionRate / 100) * 40;
    
    // Timeliness (30% of score) - less overdue = better
    const timelinessScore = Math.max(0, 100 - (overdue * 20));
    score += (timelinessScore / 100) * 30;
    
    // Speed (30% of score) - faster completion = better (assuming reasonable time)
    if (avgDays > 0) {
      const speedScore = Math.max(0, 100 - (avgDays * 10));
      score += (speedScore / 100) * 30;
    } else {
      score += 15; // Half points if no completion data
    }
    
    return Math.round(Math.min(100, score));
  }

  calculateOverallFairness(taskMetrics, expenseMetrics, performanceMetrics) {
    const weights = { tasks: 0.4, expenses: 0.35, performance: 0.25 };
    
    const overallScore = 
      (taskMetrics.fairnessScore * weights.tasks) +
      (expenseMetrics.fairnessScore * weights.expenses) +
      (performanceMetrics.fairnessScore * weights.performance);
    
    const allIssues = [
      ...taskMetrics.issues,
      ...expenseMetrics.issues,
      ...performanceMetrics.issues
    ];
    
    return {
      score: Math.round(overallScore),
      level: this.getFairnessLevel(overallScore),
      totalIssues: allIssues.length,
      criticalIssues: allIssues.filter(issue => issue.severity === 'high').length
    };
  }

  getFairnessLevel(score) {
    if (score >= 90) return 'excellent';
    if (score >= 75) return 'good';
    if (score >= 60) return 'fair';
    if (score >= 40) return 'poor';
    return 'critical';
  }

  generateFairnessRecommendations(taskMetrics, expenseMetrics, performanceMetrics) {
    const recommendations = [];
    
    // Task-related recommendations
    if (taskMetrics.issues.length > 0) {
      const overloaded = taskMetrics.issues.filter(i => i.issue === 'overloaded');
      const underutilized = taskMetrics.issues.filter(i => i.issue === 'underutilized');
      
      if (overloaded.length > 0 && underutilized.length > 0) {
        recommendations.push({
          type: 'task_rebalancing',
          priority: 'high',
          action: 'redistribute_tasks',
          description: `Redistribute tasks from ${overloaded.map(i => i.member).join(', ')} to ${underutilized.map(i => i.member).join(', ')}`,
          impact: 'Improves task distribution fairness'
        });
      }
    }
    
    // Expense-related recommendations
    if (expenseMetrics.issues.length > 0) {
      const underpaying = expenseMetrics.issues.filter(i => i.issue === 'underpaying');
      
      if (underpaying.length > 0) {
        recommendations.push({
          type: 'expense_balancing',
          priority: 'medium',
          action: 'encourage_contribution',
          description: `Encourage ${underpaying.map(i => i.member).join(', ')} to contribute more to group expenses`,
          impact: 'Balances financial contributions'
        });
      }
    }
    
    // Performance-related recommendations
    if (performanceMetrics.issues.length > 0) {
      const lowPerformers = performanceMetrics.issues.filter(i => i.type === 'low_performance');
      const overdueMembers = performanceMetrics.issues.filter(i => i.type === 'overdue_tasks');
      
      if (lowPerformers.length > 0) {
        recommendations.push({
          type: 'performance_improvement',
          priority: 'medium',
          action: 'provide_support',
          description: `Offer assistance or training to ${lowPerformers.map(i => i.member).join(', ')} to improve task completion`,
          impact: 'Enhances overall group productivity'
        });
      }
      
      if (overdueMembers.length > 0) {
        recommendations.push({
          type: 'deadline_management',
          priority: 'high',
          action: 'implement_reminders',
          description: `Set up automatic reminders for ${overdueMembers.map(i => i.member).join(', ')} to reduce overdue tasks`,
          impact: 'Improves task completion timeliness'
        });
      }
    }
    
    return recommendations;
  }

  // Automated mediation suggestions
  async generateMediationSuggestions(groupCode, conflictType) {
    try {
      const fairnessMetrics = await this.calculateFairnessMetrics(groupCode);
      const suggestions = [];
      
      switch (conflictType) {
        case 'task_distribution':
          suggestions.push(...this.generateTaskMediationSuggestions(fairnessMetrics.tasks));
          break;
          
        case 'expense_sharing':
          suggestions.push(...this.generateExpenseMediationSuggestions(fairnessMetrics.expenses));
          break;
          
        case 'performance_issues':
          suggestions.push(...this.generatePerformanceMediationSuggestions(fairnessMetrics.performance));
          break;
          
        default:
          suggestions.push(...this.generateGeneralMediationSuggestions(fairnessMetrics));
      }
      
      return {
        suggestions,
        fairnessScore: fairnessMetrics.overall.score,
        recommendedApproach: this.getRecommendedApproach(fairnessMetrics.overall.score)
      };
      
    } catch (error) {
      console.error('Error generating mediation suggestions:', error);
      return { suggestions: [], fairnessScore: 50, recommendedApproach: 'collaborative' };
    }
  }

  generateTaskMediationSuggestions(taskMetrics) {
    const suggestions = [];
    
    if (taskMetrics.issues.length > 0) {
      suggestions.push({
        approach: 'collaborative',
        suggestion: 'Hold a group meeting to discuss current task assignments and workload',
        steps: [
          'Present current task distribution data',
          'Allow each member to express their perspective',
          'Collaboratively create a more balanced task schedule',
          'Set up regular check-ins to monitor progress'
        ],
        expectedOutcome: 'More equitable task distribution and improved group harmony'
      });
      
      suggestions.push({
        approach: 'systematic',
        suggestion: 'Implement a rotating task assignment system',
        steps: [
          'Create a master list of all recurring tasks',
          'Assign tasks on a weekly rotation basis',
          'Use the AI assignment system to account for availability',
          'Track completion rates and adjust as needed'
        ],
        expectedOutcome: 'Automated fairness in task distribution'
      });
    }
    
    return suggestions;
  }

  generateExpenseMediationSuggestions(expenseMetrics) {
    const suggestions = [];
    
    if (expenseMetrics.issues.length > 0) {
      suggestions.push({
        approach: 'transparent',
        suggestion: 'Create a transparent expense sharing agreement',
        steps: [
          'Review all group expenses from the past month',
          'Calculate each member\'s fair share',
          'Set up automatic expense splitting rules',
          'Implement monthly settlement processes'
        ],
        expectedOutcome: 'Clear financial expectations and reduced money-related conflicts'
      });
      
      suggestions.push({
        approach: 'preventive',
        suggestion: 'Establish spending guidelines and approval processes',
        steps: [
          'Set spending limits for different categories',
          'Require group approval for expenses over a certain amount',
          'Use expense tracking to monitor spending patterns',
          'Schedule monthly budget review meetings'
        ],
        expectedOutcome: 'Better financial planning and reduced surprise expenses'
      });
    }
    
    return suggestions;
  }

  generatePerformanceMediationSuggestions(performanceMetrics) {
    const suggestions = [];
    
    if (performanceMetrics.issues.length > 0) {
      suggestions.push({
        approach: 'supportive',
        suggestion: 'Implement a buddy system for task accountability',
        steps: [
          'Pair members with different performance levels',
          'Create accountability check-ins',
          'Share best practices for task completion',
          'Celebrate improvements and successes'
        ],
        expectedOutcome: 'Improved individual performance and stronger group bonds'
      });
      
      suggestions.push({
        approach: 'incentivized',
        suggestion: 'Create a performance-based reward system',
        steps: [
          'Set clear performance goals and expectations',
          'Track individual and group achievements',
          'Implement rewards for meeting targets',
          'Address performance issues promptly and fairly'
        ],
        expectedOutcome: 'Increased motivation and better task completion rates'
      });
    }
    
    return suggestions;
  }

  generateGeneralMediationSuggestions(fairnessMetrics) {
    const suggestions = [];
    
    suggestions.push({
      approach: 'data-driven',
      suggestion: 'Use objective data to guide discussions',
      steps: [
        'Present fairness metrics to all group members',
        'Discuss patterns and trends in group behavior',
        'Identify specific areas for improvement',
        'Set measurable goals for better cooperation'
      ],
      expectedOutcome: 'Evidence-based solutions and reduced emotional conflicts'
    });
    
    if (fairnessMetrics.overall.score < 60) {
      suggestions.push({
        approach: 'intervention',
        suggestion: 'Consider bringing in a neutral third party',
        steps: [
          'Acknowledge that the group needs external help',
          'Find a neutral mediator or counselor',
          'Participate in structured conflict resolution sessions',
          'Implement agreed-upon solutions with ongoing support'
        ],
        expectedOutcome: 'Professional guidance for serious conflicts'
      });
    }
    
    return suggestions;
  }

  getRecommendedApproach(fairnessScore) {
    if (fairnessScore >= 75) return 'collaborative';
    if (fairnessScore >= 50) return 'structured';
    return 'intervention';
  }
}

module.exports = new ConflictResolutionService();
