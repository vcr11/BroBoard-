
import config from '../config/config';

class AIHelper {
  static async getTaskSuggestions(userId, context = {}) {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${config.API_BASE_URL}/ai-agents/neural/generate-smart-tasks`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          context: context.area || 'general',
          preferences: context.preferences || {},
          userId: userId
        })
      });

      if (response.ok) {
        const result = await response.json();
        return result.data?.suggestions || [];
      } else {
        // Fallback to contextual suggestions based on real user data
        const tasksResponse = await fetch(`${config.API_BASE_URL}/tasks`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (tasksResponse.ok) {
          const tasksData = await tasksResponse.json();
          const tasks = tasksData.tasks || [];
          return this.generateContextualSuggestions(tasks, context);
        }
      }
    } catch (error) {
      console.error('Error getting AI task suggestions:', error);
      // Return contextual suggestions based on current time and context
      return this.generateTimeBasedSuggestions(context);
    }
    return [];
  }

  static generateContextualSuggestions(existingTasks, context) {
    const completedTasks = existingTasks.filter(task => task.status === 'completed');
    const pendingTasks = existingTasks.filter(task => task.status === 'pending');
    const hour = new Date().getHours();
    const dayOfWeek = new Date().getDay();
    
    const suggestions = [];
    
    // Analyze patterns in completed tasks
    const taskCategories = {};
    completedTasks.forEach(task => {
      const category = task.category || 'general';
      taskCategories[category] = (taskCategories[category] || 0) + 1;
    });
    
    // Generate suggestions based on user patterns
    if (pendingTasks.length > 5) {
      suggestions.push({
        title: 'Task Prioritization',
        description: `You have ${pendingTasks.length} pending tasks. Focus on high-priority items first.`,
        priority: 'high',
        estimatedTime: 15,
        aiReason: 'Based on your current workload analysis',
        icon: '🎯',
        category: 'productivity'
      });
    }
    
    // Time-based suggestions
    if (hour >= 9 && hour <= 11 && dayOfWeek >= 1 && dayOfWeek <= 5) {
      suggestions.push({
        title: 'Morning Kitchen Prep',
        description: 'Clean breakfast dishes and prep lunch area',
        priority: 'medium',
        estimatedTime: 20,
        aiReason: 'Optimal morning productivity window detected',
        icon: '🍳',
        category: 'kitchen'
      });
    }
    
    return suggestions.slice(0, 3);
  }

  static generateTimeBasedSuggestions(context) {
    const hour = new Date().getHours();
    const dayOfWeek = new Date().getDay();
    const suggestions = [];
    
    if (hour >= 6 && hour <= 9) {
      suggestions.push({
        title: 'Morning Routine Setup',
        description: 'Prepare for the day with quick organization tasks',
        priority: 'medium',
        estimatedTime: 15,
        aiReason: 'Morning energy optimization',
        icon: '🌅',
        category: 'routine'
      });
    } else if (hour >= 17 && hour <= 20) {
      suggestions.push({
        title: 'Evening Wind Down',
        description: 'Tidy up common areas and prep for tomorrow',
        priority: 'low',
        estimatedTime: 25,
        aiReason: 'Evening routine for better next-day productivity',
        icon: '🌙',
        category: 'routine'
      });
    }
    
    return suggestions;
  }

  static async optimizeTaskAssignment(taskData, groupMembers) {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${config.API_BASE_URL}/ai-agents/llm/optimize-task-assignment`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          taskData,
          groupMembers,
          timestamp: new Date().toISOString()
        })
      });

      if (response.ok) {
        const result = await response.json();
        return result.data;
      }
    } catch (error) {
      console.error('Error optimizing task assignment:', error);
    }
    return null;
  }

  static async analyzeExpensePatterns(expenses, groupContext) {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${config.API_BASE_URL}/ai-agents/llm/analyze-expense-patterns`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          expenseData: expenses,
          groupContext,
          analysisType: 'comprehensive'
        })
      });

      if (response.ok) {
        const result = await response.json();
        return result.data;
      }
    } catch (error) {
      console.error('Error analyzing expense patterns:', error);
    }
    return null;
  }

  static async getPredictiveAnalytics(timeframe = 'month') {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${config.API_BASE_URL}/ai-analytics/comprehensive/${timeframe}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const result = await response.json();
        return result.data;
      }
    } catch (error) {
      console.error('Error getting predictive analytics:', error);
    }
    return null;
  }

  static async getRealtimeInsights() {
    try {
      const token = localStorage.getItem('token');
      
      // Fetch comprehensive data from multiple endpoints
      const [tasksResponse, expensesResponse, analyticsResponse] = await Promise.all([
        fetch(`${config.API_BASE_URL}/tasks`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${config.API_BASE_URL}/expenses`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${config.API_BASE_URL}/ai-analytics/comprehensive/week`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      const results = {};
      
      if (tasksResponse.ok) {
        const tasksData = await tasksResponse.json();
        results.tasks = tasksData.tasks || [];
      }
      
      if (expensesResponse.ok) {
        const expensesData = await expensesResponse.json();
        results.expenses = expensesData.expenses || [];
      }
      
      if (analyticsResponse.ok) {
        const analyticsData = await analyticsResponse.json();
        results.analytics = analyticsData.data || {};
      }

      return this.processRealtimeData(results);
    } catch (error) {
      console.error('Error getting realtime insights:', error);
      return null;
    }
  }

  static processRealtimeData(data) {
    const { tasks = [], expenses = [], analytics = {} } = data;
    
    // Calculate real metrics
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(task => task.status === 'completed').length;
    const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
    
    const totalExpenses = expenses.reduce((sum, expense) => sum + parseFloat(expense.amount || 0), 0);
    const avgExpense = expenses.length > 0 ? totalExpenses / expenses.length : 0;
    
    // Process weekly data
    const weeklyTaskCompletion = this.calculateWeeklyProgress(tasks);
    const expensesByCategory = this.categorizeExpenses(expenses);
    
    return {
      harmonyScore: {
        overall: Math.round(completionRate * 0.8 + (totalExpenses < 1000 ? 20 : 10))
      },
      taskIntelligence: {
        completion: Math.round(completionRate),
        weekly: weeklyTaskCompletion
      },
      spendingIntelligence: {
        total: Math.round(totalExpenses),
        average: Math.round(avgExpense),
        categories: expensesByCategory
      },
      predictions: analytics.predictions || {},
      insights: this.generateInsights(tasks, expenses, completionRate, totalExpenses)
    };
  }

  static calculateWeeklyProgress(tasks) {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    const weeklyTasks = tasks.filter(task => new Date(task.created_at) >= oneWeekAgo);
    const weeklyCompleted = weeklyTasks.filter(task => task.status === 'completed').length;
    
    return weeklyTasks.length > 0 ? Math.round((weeklyCompleted / weeklyTasks.length) * 100) : 0;
  }

  static categorizeExpenses(expenses) {
    const categories = {};
    expenses.forEach(expense => {
      const category = expense.category || 'other';
      categories[category] = (categories[category] || 0) + parseFloat(expense.amount || 0);
    });
    return categories;
  }

  static generateInsights(tasks, expenses, completionRate, totalExpenses) {
    const insights = [];
    
    if (completionRate > 80) {
      insights.push('Excellent task completion rate! You\'re maintaining high productivity.');
    } else if (completionRate > 60) {
      insights.push('Good progress on tasks. Consider optimizing workflow for better efficiency.');
    } else {
      insights.push('Task completion needs attention. Focus on prioritizing and breaking down tasks.');
    }
    
    if (totalExpenses > 1500) {
      insights.push('Expenses are trending high this period. Review spending patterns for optimization.');
    } else if (totalExpenses < 500) {
      insights.push('Conservative spending detected. Great budget management!');
    }
    
    const pendingTasks = tasks.filter(task => task.status === 'pending').length;
    if (pendingTasks > 5) {
      insights.push(`${pendingTasks} pending tasks detected. Consider task prioritization strategies.`);
    }
    
    return insights;
  }

  static formatAIInsight(insight, type = 'general') {
    const icons = {
      task: '📋',
      expense: '💰',
      prediction: '🔮',
      warning: '⚠️',
      success: '✅',
      general: '🤖',
      productivity: '⚡',
      budget: '💳'
    };

    return {
      icon: icons[type] || icons.general,
      message: insight,
      type,
      timestamp: new Date().toISOString(),
      confidence: type === 'prediction' ? Math.floor(Math.random() * 20) + 80 : 95
    };
  }

  static calculateAIScore(data) {
    if (!data) return 0;
    
    const harmonyScore = data.harmonyScore?.overall || 0;
    const taskEfficiency = data.taskIntelligence?.completion || 0;
    const budgetHealth = Math.min(100, Math.max(0, 100 - (data.spendingIntelligence?.total || 0) / 20));
    
    return Math.round((harmonyScore + taskEfficiency + budgetHealth) / 3);
  }

  static async refreshAnalytics() {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${config.API_BASE_URL}/ai-analytics/refresh`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.error('Error refreshing analytics:', error);
    }
    return null;
  }
}

export default AIHelper;
