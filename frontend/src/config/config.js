const config = {
  API_BASE_URL: process.env.REACT_APP_API_URL || (process.env.NODE_ENV === 'production' ? '/api' : 'http://0.0.0.0:5000/api'),
  WS_URL: process.env.REACT_APP_WS_URL || `ws://${window.location.host}`,

  APP_NAME: 'BroBoard',
  APP_VERSION: '2.0.0',

  // Feature flags
  ENABLE_AI_FEATURES: true,
  ENABLE_NEURAL_NETWORK: true,
  ENABLE_VOICE_COMMANDS: false,

  // API endpoints
  ENDPOINTS: {
    AUTH: '/auth',
    TASKS: '/tasks',
    EXPENSES: '/expenses',
    ANALYTICS: '/analytics',
    AI_INSIGHTS: '/ai-insights',
    NOTIFICATIONS: '/notifications'
  },

  // Default settings
  DEFAULT_CURRENCY: 'USD',
  DEFAULT_TIMEZONE: 'America/New_York',

  // UI settings
  ANIMATION_DURATION: 300,
  TOAST_DURATION: 3000
};

export default config;