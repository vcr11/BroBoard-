
// API configuration
const config = {
  API_BASE_URL: process.env.NODE_ENV === 'production' 
    ? '/api' 
    : 'http://localhost:3000/api',
  
  // AI Service configuration
  AI_SERVICES: {
    TASK_ASSIGNMENT: true,
    EXPENSE_CATEGORIZATION: true,
    ANALYTICS: true,
    INSIGHTS: true
  },
  
  // App configuration
  APP: {
    NAME: 'BroBoard',
    VERSION: '1.0.0'
  }
};

export default config;
