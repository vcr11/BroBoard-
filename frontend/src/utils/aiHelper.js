
import config from '../config/config';

class AIHelper {
  static async getTaskSuggestions(userId, context = {}) {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${config.API_BASE_URL}/ai-agents/neural/generate-smart-tasks`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          context: context.area || 'general',
          preferences: context.preferences || {}
        })
      });

      if (response.ok) {
        const result = await response.json();
        return result.data?.suggestions || [];
      }
    } catch (error) {
      console.error('Error getting AI task suggestions:', error);
    }
    return [];
  }

  static async optimizeTaskAssignment(taskData, groupMembers) {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${config.API_BASE_URL}/ai-agents/llm/optimize-task-assignment`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          taskData,
          groupMembers,
          historicalData: {} // Could be enhanced with real historical data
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
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${config.API_BASE_URL}/ai-agents/llm/analyze-expense-patterns`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          expenseData: expenses,
          groupContext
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
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${config.API_BASE_URL}/ai-agents/neural/predictive-analytics/${timeframe}`, {
        headers: {
          'Authorization': `Bearer ${token}`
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
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${config.API_BASE_URL}/ai-analytics/comprehensive/week`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        return result.data;
      }
    } catch (error) {
      console.error('Error getting realtime insights:', error);
    }
    return null;
  }

  static formatAIInsight(insight, type = 'general') {
    const icons = {
      task: '📋',
      expense: '💰',
      prediction: '🔮',
      warning: '⚠️',
      success: '✅',
      general: '🤖'
    };

    return {
      icon: icons[type] || icons.general,
      message: insight,
      type,
      timestamp: new Date().toISOString()
    };
  }

  static calculateAIScore(data) {
    if (!data) return 0;
    
    const harmonyScore = data.harmonyScore?.overall || 0;
    const taskEfficiency = data.taskIntelligence?.completion || 0;
    const expenseHealth = Math.min(100, (data.spendingIntelligence?.total || 0) / 10);
    
    return Math.round((harmonyScore + taskEfficiency + expenseHealth) / 3);
  }
}

export default AIHelper;
