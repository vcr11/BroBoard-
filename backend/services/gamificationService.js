
class GamificationService {
  static async calculateUserScore(userId, groupCode) {
    const metrics = await this.getUserMetrics(userId, groupCode);
    
    const score = {
      taskPoints: metrics.completedTasks * 10,
      streakBonus: metrics.completionStreak * 5,
      teamworkPoints: metrics.helpedOthers * 15,
      budgetPoints: metrics.stayedUnderBudget ? 20 : 0,
      total: 0
    };

    score.total = Object.values(score).reduce((sum, points) => sum + points, 0);
    
    return score;
  }

  static async checkAchievements(userId, groupCode) {
    const achievements = [
      {
        id: 'task_master',
        name: 'Task Master',
        description: 'Complete 50 tasks',
        icon: '🏆',
        condition: 'completedTasks >= 50'
      },
      {
        id: 'budget_guru',
        name: 'Budget Guru',
        description: 'Stay under budget for 3 months',
        icon: '💰',
        condition: 'monthsUnderBudget >= 3'
      },
      {
        id: 'team_player',
        name: 'Team Player',
        description: 'Help 20 group members',
        icon: '🤝',
        condition: 'helpedMembers >= 20'
      }
    ];

    const userMetrics = await this.getUserMetrics(userId, groupCode);
    const earnedAchievements = achievements.filter(achievement => 
      this.evaluateCondition(achievement.condition, userMetrics)
    );

    return earnedAchievements;
  }
}

module.exports = GamificationService;
