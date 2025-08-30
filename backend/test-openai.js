
#!/usr/bin/env node

// Load environment variables
require('dotenv').config();

console.log('🔍 Testing OpenAI API integration...');

// Check if API key exists
if (!process.env.OPENAI_API_KEY) {
  console.error('❌ OPENAI_API_KEY not found in environment variables');
  console.log('📝 Current environment variables:', Object.keys(process.env).filter(key => key.includes('OPENAI')));
  process.exit(1);
}

console.log('✅ OpenAI API key found');
console.log('🔑 API key starts with:', process.env.OPENAI_API_KEY.substring(0, 20) + '...');

// Test the OpenAI service
try {
  const OpenAIService = require('./services/openaiService');
  
  console.log('🧠 Testing OpenAI service...');
  
  // Test with a simple prompt
  OpenAIService.generateResponse(1, 'Hello, can you help me with my expenses?', {
    user: { name: 'Test User', id: 1 },
    recentActivity: {
      expenses: [
        { amount: 50, description: 'Groceries', category: 'food' },
        { amount: 25, description: 'Gas', category: 'transportation' }
      ]
    }
  }, {}).then(response => {
    console.log('✅ OpenAI API test successful!');
    console.log('📝 Response:', response.content.substring(0, 100) + '...');
    console.log('🎯 Confidence:', response.confidence);
    console.log('🔢 Tokens used:', response.tokensUsed);
  }).catch(error => {
    console.error('❌ OpenAI API test failed:', error.message);
    console.error('🔍 Full error:', error);
  });
  
} catch (error) {
  console.error('❌ Failed to load OpenAI service:', error.message);
  process.exit(1);
}
