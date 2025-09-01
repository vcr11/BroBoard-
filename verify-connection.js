#!/usr/bin/env node

// Verification script to test frontend-backend connection
const path = require('path');
const fs = require('fs');

console.log('🔍 Verifying Frontend-Backend Connection...\n');

// Check if all required files exist
const requiredFiles = [
  'backend/expenses/index.js',
  'backend/expenses/routes/expenseRoutes.js', 
  'backend/expenses/controllers/expenseController.js',
  'backend/expenses/models/Expense.js',
  'frontend/src/api/api.js',
  'frontend/src/pages/expenses/Expenses.jsx'
];

console.log('📁 Checking required files...');
let allFilesExist = true;

for (const file of requiredFiles) {
  const filePath = path.join(__dirname, file);
  if (fs.existsSync(filePath)) {
    console.log(`✅ ${file}`);
  } else {
    console.log(`❌ ${file} - MISSING`);
    allFilesExist = false;
  }
}

if (!allFilesExist) {
  console.log('\n❌ Some required files are missing!');
  process.exit(1);
}

// Check server.js for proper route mounting
console.log('\n🔗 Checking route mounting in server.js...');
const serverPath = path.join(__dirname, 'backend/server.js');
const serverContent = fs.readFileSync(serverPath, 'utf8');

if (serverContent.includes("app.use('/api/expenses', require('./middleware/auth'), createExpenseRouter())")) {
  console.log('✅ Expense routes properly mounted in server.js');
} else {
  console.log('❌ Expense routes not found in server.js');
}

// Check API configuration
console.log('\n📡 Checking API configuration...');
const apiPath = path.join(__dirname, 'frontend/src/api/api.js');
const apiContent = fs.readFileSync(apiPath, 'utf8');

const expectedEndpoints = [
  'getAllExpenses',
  'getGroupMembers', 
  'getBalances',
  'getSettlementSuggestions',
  'getActivities',
  'createExpense',
  'settleUp'
];

let allEndpointsFound = true;
for (const endpoint of expectedEndpoints) {
  if (apiContent.includes(endpoint)) {
    console.log(`✅ ${endpoint} endpoint configured`);
  } else {
    console.log(`❌ ${endpoint} endpoint missing`);
    allEndpointsFound = false;
  }
}

// Check expense controller methods
console.log('\n🎛️ Checking controller methods...');
const controllerPath = path.join(__dirname, 'backend/expenses/controllers/expenseController.js');
const controllerContent = fs.readFileSync(controllerPath, 'utf8');

const expectedMethods = [
  'getAllExpenses',
  'createExpense',
  'getGroupMembers',
  'getSettlementSuggestions', 
  'getActivities',
  'settleUp'
];

let allMethodsFound = true;
for (const method of expectedMethods) {
  if (controllerContent.includes(`static async ${method}`)) {
    console.log(`✅ ${method} method implemented`);
  } else {
    console.log(`❌ ${method} method missing`);
    allMethodsFound = false;
  }
}

// Summary
console.log('\n📊 Verification Summary:');
console.log(`Files: ${allFilesExist ? '✅' : '❌'}`);
console.log(`API Endpoints: ${allEndpointsFound ? '✅' : '❌'}`);
console.log(`Controller Methods: ${allMethodsFound ? '✅' : '❌'}`);

if (allFilesExist && allEndpointsFound && allMethodsFound) {
  console.log('\n🎉 All checks passed! Frontend-Backend connection should work.');
  console.log('\n💡 Next steps:');
  console.log('1. Start the backend server: cd backend && npm start');
  console.log('2. Start the frontend: cd frontend && npm start');
  console.log('3. Login and navigate to expenses page');
} else {
  console.log('\n❌ Some issues found. Please fix them before testing.');
}