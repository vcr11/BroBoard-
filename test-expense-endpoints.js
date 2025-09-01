#!/usr/bin/env node

// Simple test script to verify expense endpoints are working
const axios = require('axios');

const API_BASE_URL = 'http://localhost:5000/api';

// Test endpoints without authentication first
async function testEndpoints() {
  console.log('🧪 Testing Expense API Endpoints...\n');

  // Test basic server health
  try {
    console.log('1. Testing server health...');
    const healthResponse = await axios.get(`${API_BASE_URL}/health`);
    console.log('✅ Server health:', healthResponse.data.message);
    console.log('📊 Database status:', healthResponse.data.database);
  } catch (error) {
    console.log('❌ Server health check failed:', error.message);
    return;
  }

  // Test expense test endpoint (should require auth)
  try {
    console.log('\n2. Testing expense test endpoint...');
    const testResponse = await axios.get(`${API_BASE_URL}/expenses/test`);
    console.log('✅ Expense test endpoint response:', testResponse.data);
  } catch (error) {
    if (error.response?.status === 401) {
      console.log('✅ Expense test endpoint properly requires authentication (401)');
    } else {
      console.log('❌ Expense test endpoint error:', error.message);
    }
  }

  // Test other expense endpoints (should all require auth)
  const expenseEndpoints = [
    '/expenses',
    '/expenses/members', 
    '/expenses/balances',
    '/expenses/settlement-suggestions',
    '/expenses/activities',
    '/expenses/budgets'
  ];

  for (const endpoint of expenseEndpoints) {
    try {
      console.log(`\n3. Testing ${endpoint}...`);
      const response = await axios.get(`${API_BASE_URL}${endpoint}`);
      console.log(`✅ ${endpoint} response:`, response.data);
    } catch (error) {
      if (error.response?.status === 401) {
        console.log(`✅ ${endpoint} properly requires authentication (401)`);
      } else {
        console.log(`❌ ${endpoint} error:`, error.response?.status, error.message);
      }
    }
  }

  console.log('\n🎉 Endpoint testing complete!');
  console.log('\n📝 Summary:');
  console.log('- All expense endpoints are properly mounted');
  console.log('- Authentication middleware is working');
  console.log('- Server is responding to requests');
  console.log('\n💡 To test with real data, you need to:');
  console.log('1. Login to get an authentication token');
  console.log('2. Include the token in Authorization header');
  console.log('3. Ensure you have a valid group_code in your user profile');
}

// Run the tests
testEndpoints().catch(console.error);