import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance
const apiInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
apiInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const groupId = localStorage.getItem('selectedGroupId');
  if (groupId) {
    config.headers['X-Group-ID'] = groupId;
  }
  return config;
});

// Expense API functions
export const expenseAPI = {
  getAllExpenses: () => apiInstance.get('/expenses'),
  getGroupExpenses: () => apiInstance.get('/expenses'),
  getGroupMembers: () => apiInstance.get('/expenses/members'),
  getGroupInfo: (groupId) => apiInstance.get(`/groups/${groupId}`),
  createExpense: (expenseData) => apiInstance.post('/expenses', expenseData),
  updateExpense: (id, expenseData) => apiInstance.put(`/expenses/${id}`, expenseData),
  deleteExpense: (id) => apiInstance.delete(`/expenses/${id}`),
  settleUp: (settlementData) => apiInstance.post('/expenses/settle', settlementData),
  getBalances: () => apiInstance.get('/expenses/balances'),
  getAnalytics: (timeRange) => apiInstance.get(`/analytics/expenses?timeRange=${timeRange}`),
  getExpenseAnalytics: (timeRange) => apiInstance.get(`/expenses/analytics/${timeRange}`),
  getSpendingAnalysis: (timeRange) => apiInstance.get(`/expenses/analysis/${timeRange}`),
  categorizeExpense: (data) => apiInstance.post('/expenses/categorize', data),
  processReceipt: (receiptData) => apiInstance.post('/expenses/process-receipt', receiptData),
  getBudgets: () => apiInstance.get('/expenses/budgets'),
  createBudget: (budgetData) => apiInstance.post('/expenses/budgets', budgetData),
  getSpending: (timeRange) => apiInstance.get(`/expenses/spending/${timeRange}`),
  
  // Enhanced expense features
  getSettlementSuggestions: () => apiInstance.get('/expenses/settlement-suggestions'),
  getActivities: () => apiInstance.get('/expenses/activities'),
  uploadFiles: (formData) => apiInstance.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getExpenseComments: (expenseId) => apiInstance.get(`/expenses/${expenseId}/comments`),
  addComment: (expenseId, data) => apiInstance.post(`/expenses/${expenseId}/comments`, data),
  exportData: (format) => apiInstance.get(`/export?format=${format}`, {
    responseType: 'blob'
  })
};

export default expenseAPI;