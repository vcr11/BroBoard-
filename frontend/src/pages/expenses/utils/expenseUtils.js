import { EXPENSE_CATEGORIES, SPLIT_TYPES } from '../config/constants.js';

// Format currency
export const formatCurrency = (amount, currency = 'USD') => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};

// Format date
export const formatDate = (date, options = {}) => {
  const defaultOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options
  };
  
  return new Date(date).toLocaleDateString('en-US', defaultOptions);
};

// Calculate split amounts
export const calculateSplitAmounts = (amount, splitType, participants, customSplits = {}) => {
  const totalAmount = parseFloat(amount);
  const splits = {};
  
  switch (splitType) {
    case 'equal':
      const equalAmount = totalAmount / participants.length;
      participants.forEach(id => {
        splits[id] = equalAmount;
      });
      break;
      
    case 'exact':
      participants.forEach(id => {
        splits[id] = parseFloat(customSplits[id] || 0);
      });
      break;
      
    case 'percentage':
      participants.forEach(id => {
        const percentage = parseFloat(customSplits[id] || 0);
        splits[id] = (totalAmount * percentage) / 100;
      });
      break;
  }
  
  return splits;
};

// Validate expense data
export const validateExpenseData = (expenseData) => {
  const errors = {};
  
  if (!expenseData.description?.trim()) {
    errors.description = 'Description is required';
  }
  
  if (!expenseData.amount || parseFloat(expenseData.amount) <= 0) {
    errors.amount = 'Amount must be greater than 0';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

export default {
  formatCurrency,
  formatDate,
  calculateSplitAmounts,
  validateExpenseData
};