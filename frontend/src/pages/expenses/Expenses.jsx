import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Plus, Users, DollarSign, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownLeft, Receipt, Calculator, Settings, Search, Filter, Download, Edit, Trash2, MessageCircle, Paperclip, Eye, Trophy, ArrowRight, Brain, Wallet, ArrowUp, ArrowDown, Zap, Bell, Gift, Star, BarChart3, PieChart, Home, ShoppingCart, Car, Lightbulb, Film, GraduationCap, Heart, CreditCard, Check, UtensilsCrossed, Plane, Stethoscope, Gamepad2 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { expenseAPI } from '../../api/api.js';

// Helper function to get group type display labels
const getGroupTypeLabel = (type) => {
  const typeLabels = {
    family: 'Family',
    roommates: 'Roommates', 
    friends: 'Friends',
    office: 'Office Team',
    startup: 'Startup',
    trip: 'Trip Group',
    project: 'Project Team',
    general: 'Group'
  };
  return typeLabels[type] || 'Group';
};

// Helper function to get contextual group icon
const getGroupIcon = (type) => {
  const iconMap = {
    family: Home,
    roommates: Users,
    friends: Heart,
    office: Users,
    startup: Lightbulb,
    trip: Car,
    project: Users,
    general: Users
  };
  return iconMap[type] || Users;
};

// Animated Counter Component
const AnimatedCounter = ({ value, duration = 1000, prefix = '$', suffix = '' }) => {
  const [count, setCount] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef();

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.1 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;
    let start = 0;
    const end = parseFloat(value) || 0;
    const increment = end / (duration / 16);
    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        setCount(end);
        clearInterval(timer);
      } else {
        setCount(start);
      }
    }, 16);
    return () => clearInterval(timer);
  }, [value, duration, isVisible]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}{Math.abs(count).toFixed(2)}{suffix}
    </span>
  );
};

// Enhanced Mini Sparkline Component
const Sparkline = ({ data, color = 'blue', trend = 'up' }) => {
  const points = data.map((value, index) => {
    const x = (index / (data.length - 1)) * 40;
    const y = 16 - (value / Math.max(...data)) * 12;
    return `${x},${y}`;
  }).join(' ');

  const gradientId = `gradient-${Math.random().toString(36).substr(2, 9)}`;

  return (
    <svg width="40" height="16" className="inline-block">
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={trend === 'up' ? '#10b981' : '#ef4444'} stopOpacity="0.8" />
          <stop offset="100%" stopColor={trend === 'up' ? '#059669' : '#dc2626'} stopOpacity="1" />
        </linearGradient>
      </defs>
      <polyline
        points={points}
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="transition-all duration-300"
      />
      {/* Subtle glow effect */}
      <polyline
        points={points}
        fill="none"
        stroke={trend === 'up' ? '#10b981' : '#ef4444'}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.2"
        className="transition-all duration-300"
      />
    </svg>
  );
};

function Expenses() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [members, setMembers] = useState([]);
  const [groupInfo, setGroupInfo] = useState({ name: 'Loading...', type: 'general' });
  const [groupLoading, setGroupLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [quickAddMode, setQuickAddMode] = useState(true);
  const [smartInput, setSmartInput] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [showSettleUp, setShowSettleUp] = useState(false);
  const [view, setView] = useState('overview');
  const [darkMode, setDarkMode] = useState(false);
  
  // Initialize date filter from URL params or localStorage
  const initializeDateFilter = () => {
    const urlStart = searchParams.get('start');
    const urlEnd = searchParams.get('end');
    const storedFilter = localStorage.getItem('expenseDateFilter');
    const storedRange = JSON.parse(localStorage.getItem('expenseCustomRange') || '{}');
    
    if (urlStart && urlEnd) {
      return { filter: 'custom', range: { start: urlStart, end: urlEnd } };
    } else if (storedFilter === 'custom' && storedRange.start && storedRange.end) {
      return { filter: 'custom', range: storedRange };
    } else {
      return { filter: storedFilter || 'thisMonth', range: { start: '', end: '' } };
    }
  };
  
  const initialState = initializeDateFilter();
  const [dateFilter, setDateFilter] = useState(initialState.filter);
  const [customDateRange, setCustomDateRange] = useState(initialState.range);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showSettlementToast, setShowSettlementToast] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [editingExpense, setEditingExpense] = useState(null);
  const [settlementSuggestions, setSettlementSuggestions] = useState([]);
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [comments, setComments] = useState({});
  const [newComment, setNewComment] = useState('');
  const [activities, setActivities] = useState([]);
  
  // Helper function to get current user ID
  const getCurrentUserId = React.useCallback(() => {
    // First try direct userId keys
    const userIdStr = localStorage.getItem('userId') || localStorage.getItem('user_id') || localStorage.getItem('currentUserId');
    if (userIdStr) {
      const userId = parseInt(userIdStr);
      if (!isNaN(userId)) return userId;
    }
    
    // Try to get from stored user object (main method used by AuthContext)
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        const userId = parseInt(user.id || user.user_id || user.userId);
        if (!isNaN(userId)) return userId;
      } catch (e) {
        console.log('Error parsing user from localStorage:', e);
      }
    }
    
    return null;
  }, []);

  // Helper functions for calculations
  const getMyBalance = React.useCallback(() => {
    const myUserId = getCurrentUserId();
    
    if (!myUserId) {
      console.log('⚠️ No valid user ID found in localStorage');
      console.log('Available localStorage keys:', Object.keys(localStorage));
      console.log('User object:', localStorage.getItem('user'));
      return 0;
    }
    
    console.log('🔍 Debug - My User ID:', myUserId);
    console.log('🔍 Debug - All Balances:', balances);
    
    const myBalance = balances.find(b => {
      const balanceUserId = parseInt(b.user_id);
      console.log('🔍 Comparing:', balanceUserId, '===', myUserId, '?', balanceUserId === myUserId);
      return balanceUserId === myUserId;
    });
    
    console.log('🔍 Debug - My Balance Found:', myBalance);
    const result = myBalance ? parseFloat(myBalance.net_amount) || 0 : 0;
    console.log('🔍 Debug - Final Balance Result:', result);
    return result;
  }, [balances, getCurrentUserId]);

  const getTotalOwed = React.useCallback(() => {
    const myUserId = getCurrentUserId();
    if (!myUserId) return 0;
    
    const myBalance = balances.find(b => parseInt(b.user_id) === myUserId);
    const myNetAmount = myBalance ? parseFloat(myBalance.net_amount) || 0 : 0;
    return myNetAmount < 0 ? Math.abs(myNetAmount) : 0;
  }, [balances, getCurrentUserId]);

  const getTotalOwing = React.useCallback(() => {
    const myUserId = getCurrentUserId();
    if (!myUserId) return 0;
    
    const myBalance = balances.find(b => parseInt(b.user_id) === myUserId);
    const myNetAmount = myBalance ? parseFloat(myBalance.net_amount) || 0 : 0;
    return myNetAmount > 0 ? myNetAmount : 0;
  }, [balances, getCurrentUserId]);

  const getTotalAllocated = () => {
    return Object.values(participantAmounts).reduce((sum, amount) => sum + (parseFloat(amount) || 0), 0);
  };

  const getAmountMismatch = () => {
    const totalExpense = parseFloat(newExpense.amount) || 0;
    const totalAllocated = getTotalAllocated();
    return Math.abs(totalExpense - totalAllocated) > 0.01;
  };

  const calculateShareAmount = (userId) => {
    const amount = parseFloat(newExpense.amount) || 0;
    const userShare = parseFloat(participantShares[userId]) || 0;
    const totalShares = Object.values(participantShares).reduce((sum, share) => sum + (parseFloat(share) || 0), 0);
    return totalShares > 0 ? (amount * userShare / totalShares).toFixed(2) : '0.00';
  };

  const updateParticipantShareValue = (userId, value) => {
    setParticipantShares(prev => ({ ...prev, [userId]: value }));
  };

  const updateParticipantAmount = (userId, value) => {
    setParticipantAmounts(prev => ({ ...prev, [userId]: value }));
  };

  const toggleCustomParticipant = (userId) => {
    setCustomParticipants(prev => ({ ...prev, [userId]: !prev[userId] }));
    if (!customParticipants[userId]) {
      setParticipantShares(prev => ({ ...prev, [userId]: '25' }));
    } else {
      setParticipantShares(prev => {
        const newShares = { ...prev };
        delete newShares[userId];
        return newShares;
      });
    }
  };
  
  // Calculate real trend data from expenses
  const trendData = React.useMemo(() => {
    const last7Days = Array.from({length: 7}, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return date.toDateString();
    });
    
    const expensesByDay = last7Days.map(day => 
      expenses.filter(exp => new Date(exp.created_at).toDateString() === day)
        .reduce((sum, exp) => sum + parseFloat(exp.amount_total || 0), 0)
    );
    
    return {
      balance: expensesByDay.map((_, i) => Math.max(1, i * 2 + Math.random() * 5)),
      expenses: expensesByDay.length > 0 ? expensesByDay : [0],
      owed: [getTotalOwed()],
      owing: [getTotalOwing()]
    };
  }, [expenses, getTotalOwed, getTotalOwing]);
  const fileInputRef = useRef(null);
  
  const [newExpense, setNewExpense] = useState({
    description: '',
    amount: '',
    category: 'general',
    paidBy: [],
    participants: [],
    notes: '',
    attachments: [],
    currency: 'USD'
  });

  const [settlement, setSettlement] = useState({
    to_user_id: '',
    amount: '',
    payment_method: 'UPI'
  });
  
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(0);
  const [showCurrencyDropdown, setShowCurrencyDropdown] = useState(false);
  const [showPayerDropdown, setShowPayerDropdown] = useState(false);
  const [showGroupSettings, setShowGroupSettings] = useState(false);
  const [showGroupMenu, setShowGroupMenu] = useState(false);
  const [showAllMembers, setShowAllMembers] = useState(false);
  const [showSettlementSummary, setShowSettlementSummary] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [currencySearch, setCurrencySearch] = useState('');
  const [pinnedCurrencies, setPinnedCurrencies] = useState(['USD', 'EUR']);
  const [recentCurrencies, setRecentCurrencies] = useState(['USD', 'INR']);
  const [splitMethod, setSplitMethod] = useState('equally');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().slice(0, 16));
  const [payerId, setPayerId] = useState('');
  const [taxItems, setTaxItems] = useState([]);
  const [tipAmount, setTipAmount] = useState('');
  const [discountAmount, setDiscountAmount] = useState('');
  const [tags, setTags] = useState([]);
  const [location, setLocation] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [visibility, setVisibility] = useState('group');
  const [participantShares, setParticipantShares] = useState({});
  const [participantAmounts, setParticipantAmounts] = useState({});
  const [customParticipants, setCustomParticipants] = useState({});

  const categoryIcons = {
    general: Calculator,
    food: Receipt,
    transport: TrendingUp,
    utilities: Zap,
    entertainment: Eye,
    shopping: DollarSign,
    travel: ArrowUpRight,
    health: Plus,
    education: Brain,
    home: Users
  };

  const currencies = {
    USD: { symbol: '$', rate: 1, name: 'United States Dollar', flag: '🇺🇸' },
    EUR: { symbol: '€', rate: 0.85, name: 'Euro', flag: '🇪🇺' },
    GBP: { symbol: '£', rate: 0.73, name: 'British Pound', flag: '🇬🇧' },
    INR: { symbol: '₹', rate: 83, name: 'Indian Rupee', flag: '🇮🇳' },
    CAD: { symbol: 'C$', rate: 1.35, name: 'Canadian Dollar', flag: '🇨🇦' },
    AUD: { symbol: 'A$', rate: 1.52, name: 'Australian Dollar', flag: '🇦🇺' },
    JPY: { symbol: '¥', rate: 150, name: 'Japanese Yen', flag: '🇯🇵' },
    CHF: { symbol: 'Fr', rate: 0.92, name: 'Swiss Franc', flag: '🇨🇭' }
  };

  const filteredCurrencies = Object.entries(currencies).filter(([code, curr]) => {
    const search = currencySearch.toLowerCase();
    return code.toLowerCase().includes(search) || 
           curr.name.toLowerCase().includes(search) ||
           curr.symbol.includes(search);
  });

  const getDateRange = () => {
    const now = new Date();
    let start, end;
    
    switch (dateFilter) {
      case 'thisweek':
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        startOfWeek.setHours(0, 0, 0, 0);
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        endOfWeek.setHours(23, 59, 59, 999);
        return { start: startOfWeek, end: endOfWeek };
      
      case 'thismonth':
        start = new Date(now.getFullYear(), now.getMonth(), 1);
        end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
        return { start, end };
      
      case 'custom':
        if (customDateRange.start && customDateRange.end) {
          // Ensure timezone-correct date handling
          const startDate = new Date(customDateRange.start + 'T00:00:00');
          const endDate = new Date(customDateRange.end + 'T23:59:59.999');
          return { start: startDate, end: endDate };
        }
        return { start: new Date(0), end: now };
      
      default:
        return { start: new Date(0), end: now };
    }
  };
  
  // Update URL and localStorage when date filter changes
  const updateDateFilter = (newFilter, newRange = null) => {
    setDateFilter(newFilter);
    localStorage.setItem('expenseDateFilter', newFilter);
    
    if (newFilter === 'custom' && newRange) {
      setCustomDateRange(newRange);
      localStorage.setItem('expenseCustomRange', JSON.stringify(newRange));
      setSearchParams({ start: newRange.start, end: newRange.end });
    } else {
      setCustomDateRange({ start: '', end: '' });
      localStorage.removeItem('expenseCustomRange');
      setSearchParams({});
    }
  };

  const filterDataByDate = (data, dateField = 'created_at') => {
    if (dateFilter === 'all') return data;
    const { start, end } = getDateRange();
    return data.filter(item => {
      const itemDate = new Date(item[dateField]);
      return itemDate >= start && itemDate <= end;
    });
  };

  const parseSmartInput = (input) => {
    if (!input.trim()) {
      setAiSuggestions(null);
      return;
    }

    const patterns = {
      amount: /\$?(\d+(?:\.\d{2})?)/,
      currency: /(USD|EUR|GBP|INR)/i,
      splitEqual: /split\s+(equally|equal)/i,
      splitWays: /split\s+(\d+)\s+ways?/i,
      withPeople: /with\s+([\w\s,]+?)(?:\s+\$|\s+\d|$)/i
    };

    const amountMatch = input.match(patterns.amount);
    const currencyMatch = input.match(patterns.currency);
    const splitEqualMatch = input.match(patterns.splitEqual);
    const splitWaysMatch = input.match(patterns.splitWays);
    const withPeopleMatch = input.match(patterns.withPeople);

    let description = input;
    if (amountMatch) {
      description = input.substring(0, input.indexOf(amountMatch[0])).trim();
    } else if (withPeopleMatch) {
      description = input.substring(0, input.indexOf(withPeopleMatch[0])).trim();
    }

    const categoryKeywords = {
      food: ['dinner', 'lunch', 'breakfast', 'restaurant', 'pizza', 'coffee', 'food', 'meal'],
      transport: ['uber', 'taxi', 'gas', 'fuel', 'train', 'bus', 'flight'],
      utilities: ['rent', 'electricity', 'water', 'internet', 'phone'],
      entertainment: ['movie', 'netflix', 'game', 'concert', 'show'],
      shopping: ['grocery', 'shopping', 'clothes', 'amazon'],
      travel: ['hotel', 'airbnb', 'trip', 'vacation']
    };

    let detectedCategory = 'general';
    const lowerInput = input.toLowerCase();
    for (const [category, keywords] of Object.entries(categoryKeywords)) {
      if (keywords.some(keyword => lowerInput.includes(keyword))) {
        detectedCategory = category;
        break;
      }
    }

    if (amountMatch) {
      setAiSuggestions({
        description: description || 'Expense',
        amount: amountMatch[1],
        currency: currencyMatch ? currencyMatch[1].toUpperCase() : 'USD',
        category: detectedCategory,
        splitType: splitEqualMatch ? 'Equal split' : splitWaysMatch ? `${splitWaysMatch[1]} ways` : 'Equal split',
        people: withPeopleMatch ? withPeopleMatch[1].split(',').map(p => p.trim()) : []
      });
    }
  };

  const applyAiSuggestions = () => {
    if (!aiSuggestions) return;
    
    setNewExpense(prev => ({
      ...prev,
      description: aiSuggestions.description,
      amount: aiSuggestions.amount,
      currency: aiSuggestions.currency,
      category: aiSuggestions.category,
      participants: members.map(m => ({ user_id: m.id, share_type: 'equal', share_value: 1 }))
    }));
    
    setSmartInput('');
    setAiSuggestions(null);
  };

  const addParticipant = (userId) => {
    const validUserId = parseInt(userId);
    if (validUserId && !newExpense.participants.find(p => p.user_id === validUserId)) {
      setNewExpense(prev => ({
        ...prev,
        participants: [...prev.participants, {
          user_id: validUserId,
          share_type: 'equal',
          share_value: 1
        }]
      }));
    }
  };

  const removeParticipant = (userId) => {
    const validUserId = parseInt(userId);
    setNewExpense(prev => ({
      ...prev,
      participants: prev.participants.filter(p => p.user_id !== validUserId)
    }));
  };

  const calculateEqualSplit = () => {
    const amount = parseFloat(newExpense.amount) || 0;
    const participantCount = newExpense.participants.length;
    return participantCount > 0 ? (amount / participantCount).toFixed(2) : '0.00';
  };

  const filteredExpenses = expenses.filter(expense => {
    const matchesSearch = expense.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         expense.notes?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = filterCategory === 'all' || expense.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const dateFilteredExpenses = filterDataByDate(filteredExpenses);
  const dateFilteredBalances = balances;
  const dateFilteredSettlements = filterDataByDate(settlements);

  useEffect(() => {
    fetchData();
    fetchMembers();
    fetchGroupInfo();
    fetchSettlementSuggestions();
    fetchActivities();
  }, [dateFilter, customDateRange]);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Build query params for date filtering
      const params = {};
      if (dateFilter === 'custom' && customDateRange.start && customDateRange.end) {
        params.startDate = customDateRange.start;
        params.endDate = customDateRange.end;
      } else if (dateFilter !== 'all') {
        const { start, end } = getDateRange();
        params.startDate = start.toISOString().split('T')[0];
        params.endDate = end.toISOString().split('T')[0];
      }
      
      const response = await expenseAPI.getGroupExpenses(params);
      const data = response?.data || {};
      setExpenses(data.expenses || []);
      setBalances(data.balances || []);
      setSettlements(data.settlements || []);
    } catch (error) {
      console.error('Error fetching expenses:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMembers = async () => {
    try {
      const response = await expenseAPI.getGroupMembers();
      setMembers(response?.data?.members || []);
    } catch (error) {
      console.error('Error fetching members:', error);
    }
  };

  const fetchGroupInfo = async () => {
    try {
      setGroupLoading(true);
      const groupId = localStorage.getItem('selectedGroupId');
      if (!groupId) {
        setGroupInfo({ name: 'Group', type: 'general' });
        return;
      }
      
      const response = await expenseAPI.getGroupInfo(groupId);
      if (response?.data) {
        setGroupInfo({
          name: response.data.group_name || 'Group',
          type: response.data.group_type || 'general'
        });
      }
    } catch (error) {
      console.error('Error fetching group info:', error);
      setGroupInfo({ name: 'Group', type: 'general' });
    } finally {
      setGroupLoading(false);
    }
  };

  const fetchSettlementSuggestions = async () => {
    try {
      const response = await expenseAPI.getSettlementSuggestions();
      setSettlementSuggestions(response?.data || []);
    } catch (error) {
      console.error('Error fetching settlement suggestions:', error);
    }
  };

  const fetchActivities = async () => {
    try {
      const response = await expenseAPI.getActivities();
      setActivities(response?.data || []);
    } catch (error) {
      console.error('Error fetching activities:', error);
    }
  };

  const fetchComments = async (expenseId) => {
    try {
      const response = await expenseAPI.getExpenseComments(expenseId);
      setComments(prev => ({ ...prev, [expenseId]: response?.data || [] }));
    } catch (error) {
      console.error('Error fetching comments:', error);
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    
    if (!newExpense.description.trim() || !newExpense.amount || newExpense.participants.length === 0) {
      return;
    }

    try {
      const currentUserId = parseInt(localStorage.getItem('userId')) || members[0]?.id;
      
      if (!currentUserId) {
        throw new Error('Unable to identify current user');
      }
      
      const validParticipants = newExpense.participants.filter(p => p.user_id && parseInt(p.user_id)).map(p => ({
        ...p,
        user_id: parseInt(p.user_id)
      }));
      
      if (validParticipants.length === 0) {
        throw new Error('At least one valid participant is required');
      }

      const expenseData = {
        description: newExpense.description.trim(),
        amount: parseFloat(newExpense.amount),
        category: newExpense.category || 'general',
        participants: validParticipants,
        notes: newExpense.notes || ''
      };
      
      if (editingExpense) {
        await expenseAPI.updateExpense(editingExpense.id, expenseData);
      } else {
        await expenseAPI.createExpense(expenseData);
      }
      
      setShowAddExpense(false);
      resetExpenseForm();
      fetchData();
      fetchActivities();
    } catch (error) {
      console.error('Error saving expense:', error);
      alert(error.message || 'Failed to create expense. Please try again.');
    }
  };

  const handleSettleUp = async (e) => {
    e.preventDefault();
    
    if (!settlement.to_user_id || !settlement.amount) {
      return;
    }

    try {
      await expenseAPI.settleUp({
        to_user_id: parseInt(settlement.to_user_id),
        amount: parseFloat(settlement.amount)
      });
      
      setShowSettleUp(false);
      setSettlement({ to_user_id: '', amount: '' });
      
      setShowSettlementToast(true);
      setTimeout(() => setShowSettlementToast(false), 4000);
      
      fetchData();
      fetchSettlementSuggestions();
      fetchActivities();
    } catch (error) {
      console.error('Error settling up:', error);
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    if (!window.confirm('Are you sure you want to delete this expense?')) return;
    try {
      await expenseAPI.deleteExpense(expenseId);
      fetchData();
      fetchActivities();
    } catch (error) {
      console.error('Error deleting expense:', error);
    }
  };

  const handleEditExpense = (expense) => {
    setEditingExpense(expense);
    setNewExpense({
      description: expense.description,
      amount: expense.amount_total.toString(),
      category: expense.category,
      notes: expense.notes || '',
      participants: expense.participants || [],
      attachments: expense.attachments || [],
      currency: expense.currency || 'USD'
    });
    setShowAddExpense(true);
  };

  const handleAddComment = async (expenseId) => {
    if (!newComment.trim()) return;
    try {
      await expenseAPI.addComment(expenseId, { content: newComment });
      setNewComment('');
      fetchComments(expenseId);
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  const exportData = async (format) => {
    try {
      const response = await expenseAPI.exportData(format);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `expenses.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error exporting data:', error);
    }
  };

  const resetExpenseForm = () => {
    setNewExpense({
      description: '',
      amount: '',
      category: 'general',
      paidBy: [],
      participants: [],
      notes: '',
      attachments: [],
      currency: 'USD'
    });
    setEditingExpense(null);
    setSmartInput('');
    setAiSuggestions(null);
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Enhanced Balance Summary */}
      <div className="bg-gradient-to-br from-white to-slate-50/50 rounded-3xl p-6 shadow-xl border border-slate-200/50">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900">Group Balance Summary</h3>
              <p className="text-sm text-slate-600">Current financial status for all members</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-slate-900">
              ${expenses.reduce((sum, exp) => sum + parseFloat(exp.amount_total || 0), 0).toFixed(2)}
            </div>
            <div className="text-sm text-slate-600">Total Group Spending</div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {balances.map((balance, index) => {
            const netAmount = parseFloat(balance.net_amount) || 0;
            const colors = [
              'from-blue-500 to-blue-600',
              'from-purple-500 to-purple-600', 
              'from-emerald-500 to-emerald-600',
              'from-orange-500 to-orange-600',
              'from-pink-500 to-pink-600',
              'from-indigo-500 to-indigo-600'
            ];
            
            return (
              <div key={balance.user_id} className={`relative p-5 rounded-2xl border-2 transition-all duration-300 hover:shadow-lg ${
                netAmount > 0 ? 'border-emerald-200 bg-gradient-to-br from-emerald-50 to-green-50' :
                netAmount < 0 ? 'border-red-200 bg-gradient-to-br from-red-50 to-rose-50' :
                'border-slate-200 bg-gradient-to-br from-slate-50 to-gray-50'
              }`}>
                {/* Member Avatar */}
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-12 h-12 bg-gradient-to-br ${colors[index % colors.length]} rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg`}>
                    {balance.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-slate-900 text-lg">{balance.name}</p>
                    <p className={`text-sm font-medium ${
                      netAmount > 0 ? 'text-emerald-600' : 
                      netAmount < 0 ? 'text-red-600' : 'text-slate-600'
                    }`}>
                      {netAmount > 0 ? 'Will receive money' : 
                       netAmount < 0 ? 'Needs to pay' : 'All settled up'}
                    </p>
                  </div>
                </div>
                
                {/* Net Balance */}
                <div className="text-center mb-4">
                  <div className={`text-3xl font-bold mb-2 ${
                    netAmount > 0 ? 'text-emerald-600' : 
                    netAmount < 0 ? 'text-red-600' : 'text-slate-600'
                  }`}>
                    {netAmount >= 0 ? '+' : '-'}${Math.abs(netAmount).toFixed(2)}
                  </div>
                  <div className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${
                    netAmount > 0 ? 'bg-emerald-100 text-emerald-700' :
                    netAmount < 0 ? 'bg-red-100 text-red-700' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {netAmount > 0 ? <TrendingUp className="w-3 h-3" /> :
                     netAmount < 0 ? <TrendingDown className="w-3 h-3" /> :
                     <Check className="w-3 h-3" />}
                    <span>
                      {netAmount > 0 ? 'Gets Back' : 
                       netAmount < 0 ? 'Owes' : 'Settled'}
                    </span>
                  </div>
                </div>
                
                {/* Breakdown */}
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="bg-white/60 backdrop-blur-sm p-3 rounded-lg">
                    <p className="text-slate-600 font-medium">Total Paid</p>
                    <p className="text-slate-900 font-bold">${(balance.total_paid || 0).toFixed(2)}</p>
                  </div>
                  <div className="bg-white/60 backdrop-blur-sm p-3 rounded-lg">
                    <p className="text-slate-600 font-medium">Total Owes</p>
                    <p className="text-slate-900 font-bold">${(balance.total_owed || 0).toFixed(2)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        
        {/* Quick Summary Stats */}
        <div className="mt-6 pt-6 border-t border-slate-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-xl">
              <div className="text-2xl font-bold text-blue-600">
                ${expenses.reduce((sum, exp) => sum + parseFloat(exp.amount_total || 0), 0).toFixed(2)}
              </div>
              <div className="text-sm font-medium text-blue-700">Total Group Expenses</div>
            </div>
            <div className="text-center p-4 bg-red-50 rounded-xl">
              <div className="text-2xl font-bold text-red-600">
                ${balances.reduce((sum, balance) => {
                  const amount = parseFloat(balance.net_amount) || 0;
                  return amount < 0 ? sum + Math.abs(amount) : sum;
                }, 0).toFixed(2)}
              </div>
              <div className="text-sm font-medium text-red-700">Total Group Debt</div>
            </div>
            <div className="text-center p-4 bg-emerald-50 rounded-xl">
              <div className="text-2xl font-bold text-emerald-600">
                ${balances.reduce((sum, balance) => {
                  const amount = parseFloat(balance.net_amount) || 0;
                  return amount > 0 ? sum + amount : sum;
                }, 0).toFixed(2)}
              </div>
              <div className="text-sm font-medium text-emerald-700">Total Group Credit</div>
            </div>
          </div>
        </div>
      </div>

      {/* Settlement Suggestions - Enhanced */}
      {settlementSuggestions.length > 0 && (
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-gradient-to-r from-green-200 to-emerald-200">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">Smart Settlement Suggestions</h3>
            <div className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full border border-green-200">
              AI Powered
            </div>
          </div>
          <div className="space-y-4">
            {settlementSuggestions.map((suggestion, index) => (
              <div key={index} className="group relative bg-gradient-to-r from-white to-green-50/30 rounded-2xl p-5 border border-green-200/50 hover:border-green-300 hover:shadow-lg transition-all duration-300">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    {/* Avatars */}
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-full flex items-center justify-center text-white font-bold shadow-lg">
                        {suggestion.from_name?.[0] || 'U'}
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                      <div className="w-12 h-12 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center text-white font-bold shadow-lg">
                        {suggestion.to_name?.[0] || 'U'}
                      </div>
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 text-lg">
                        {suggestion.from_name} → {suggestion.to_name}
                      </p>
                      <p className="text-sm text-slate-600 mb-2">{suggestion.description}</p>
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 bg-amber-100 text-amber-700 text-xs rounded-full font-bold border border-amber-200 animate-pulse">
                          ⏳ Pending Settlement
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-green-600 mb-3">${parseFloat(suggestion.amount || 0).toFixed(2)}</p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setSettlement({
                            to_user_id: suggestion.to_user_id,
                            amount: suggestion.amount.toString()
                          });
                          setShowSettleUp(true);
                        }}
                        className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white text-sm font-bold rounded-xl hover:from-green-600 hover:to-emerald-600 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 flex items-center gap-2"
                      >
                        <CreditCard className="w-4 h-4" />
                        UPI
                      </button>
                      <button className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-sm font-bold rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 flex items-center gap-2">
                        <DollarSign className="w-4 h-4" />
                        Cash
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mini Activity Feed - Professional Timeline */}
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">Recent Activity</h3>
          </div>
          <button
            onClick={() => setView('history')}
            className="px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-500 text-white font-semibold rounded-xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            View All
          </button>
        </div>
        
        {/* Timeline Container */}
        <div className="relative">
          {/* Timeline Line */}
          <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gradient-to-b from-blue-200 via-purple-200 to-green-200"></div>
          
          <div className="space-y-6">
            {filteredExpenses.slice(0, 4).map((expense, index) => (
              <div key={expense.id} className="relative flex items-start gap-4 group">
                {/* Timeline Dot */}
                <div className="relative z-10 w-12 h-12 bg-gradient-to-br from-purple-400 to-pink-500 rounded-full flex items-center justify-center text-white font-bold shadow-lg group-hover:scale-110 transition-transform duration-300">
                  {expense.payer_name?.[0] || 'U'}
                </div>
                
                {/* Content Card */}
                <div className="flex-1 bg-gradient-to-r from-white to-slate-50/50 rounded-xl p-4 border border-slate-200 group-hover:border-slate-300 group-hover:shadow-lg transition-all duration-300">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Receipt className="w-4 h-4 text-slate-500" />
                      <span className="font-bold text-slate-900">{expense.description}</span>
                      <span className="text-sm text-slate-500">by</span>
                      <span className="font-semibold text-blue-600">{expense.payer_name}</span>
                    </div>
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                      <span className="text-green-600 text-sm font-bold">✓</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <span className="text-lg font-bold text-slate-900">${parseFloat(expense.amount_total).toFixed(2)}</span>
                      <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">Split equally</span>
                    </div>
                    <span className="text-xs text-slate-500 font-medium">
                      {new Date(expense.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            

          </div>
        </div>
      </div>
    </div>
  );

  const renderHistory = () => (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search expenses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="pl-10 pr-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Categories</option>
              {Object.keys(categoryIcons).map(category => (
                <option key={category} value={category}>
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => exportData('csv')}
              className="px-4 py-3 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-colors flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              CSV
            </button>
            <button
              onClick={() => exportData('pdf')}
              className="px-4 py-3 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              PDF
            </button>
          </div>
        </div>
      </div>

      {/* Expense Timeline */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
        <h3 className="text-lg font-semibold text-slate-900 mb-6">Expense History</h3>
        <div className="space-y-4">
          {filteredExpenses.map((expense) => (
            <div key={expense.id} className="border border-slate-200 rounded-xl p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
                    {React.createElement(categoryIcons[expense.category] || Calculator, { className: "w-5 h-5 text-slate-600" })}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h4 className="font-semibold text-slate-900">{expense.description}</h4>
                      <span className="px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded-full">
                        {expense.category}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mb-2">
                      Paid by {expense.payer_name} on {new Date(expense.created_at).toLocaleDateString()}
                    </p>
                    {expense.notes && (
                      <p className="text-sm text-slate-500 mb-2">{expense.notes}</p>
                    )}
                    {expense.attachments?.length > 0 && (
                      <div className="flex gap-2 mb-2">
                        {expense.attachments.map((file, index) => (
                          <a
                            key={index}
                            href={file.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded flex items-center gap-1"
                          >
                            <Paperclip className="w-3 h-3" />
                            {file.name}
                          </a>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-4 text-sm text-slate-500">
                      <button
                        onClick={() => {
                          setSelectedExpense(expense);
                          fetchComments(expense.id);
                        }}
                        className="hover:text-blue-600 flex items-center gap-1"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Comments ({expense.comment_count || 0})
                      </button>
                      <button
                        onClick={() => handleEditExpense(expense)}
                        className="hover:text-blue-600 flex items-center gap-1"
                      >
                        <Edit className="w-4 h-4" />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteExpense(expense.id)}
                        className="hover:text-red-600 flex items-center gap-1"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-slate-900">${parseFloat(expense.amount_total).toFixed(2)}</p>
                  <p className="text-sm text-slate-600">
                    Split {expense.participants?.length || 0} ways
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderBalances = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
        <h3 className="text-lg font-semibold text-slate-900 mb-6">Individual Balances</h3>
        <div className="space-y-4">
          {balances.map((balance) => (
            <div key={balance.user_id} className="border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-semibold text-slate-900">{balance.name}</h4>
                <div className="text-right">
                  <p className={`text-xl font-bold ${
                    balance.net_amount > 0 ? 'text-green-600' : 
                    balance.net_amount < 0 ? 'text-red-600' : 'text-slate-600'
                  }`}>
                    ${Math.abs(balance.net_amount).toFixed(2)}
                  </p>
                  <p className="text-sm text-slate-500">
                    {balance.net_amount > 0 ? 'gets back' : 
                     balance.net_amount < 0 ? 'owes' : 'settled up'}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-green-50 p-3 rounded-lg">
                  <p className="text-green-600 font-medium">Total Paid</p>
                  <p className="text-green-800 font-bold">${balance.total_paid?.toFixed(2) || '0.00'}</p>
                </div>
                <div className="bg-red-50 p-3 rounded-lg">
                  <p className="text-red-600 font-medium">Total Owed</p>
                  <p className="text-red-800 font-bold">${balance.total_owed?.toFixed(2) || '0.00'}</p>
                </div>
              </div>
              {balance.pairwise_balances && (
                <div className="mt-4">
                  <p className="text-sm font-medium text-slate-700 mb-2">Owes/Gets from:</p>
                  <div className="space-y-1">
                    {Object.entries(balance.pairwise_balances).map(([userId, amount]) => {
                      const member = members.find(m => m.id === parseInt(userId));
                      if (!member || amount === 0) return null;
                      return (
                        <div key={userId} className="flex justify-between text-sm">
                          <span className="text-slate-600">{member.name}</span>
                          <span className={amount > 0 ? 'text-green-600' : 'text-red-600'}>
                            {amount > 0 ? 'gets' : 'owes'} ${Math.abs(amount).toFixed(2)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderActivityFeed = () => (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
      <h3 className="text-lg font-semibold text-slate-900 mb-6">📈 Activity Feed</h3>
      <div className="space-y-4">
        {activities.map((activity) => (
          <div key={activity.id} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
            <span className="text-2xl">
              {activity.type === 'expense_added' ? '💰' :
               activity.type === 'settlement' ? '✅' :
               activity.type === 'expense_edited' ? '✏️' :
               activity.type === 'expense_deleted' ? '🗑️' : '📝'}
            </span>
            <div className="flex-1">
              <p className="text-sm text-slate-900">{activity.description}</p>
              <p className="text-xs text-slate-500">
                {new Date(activity.created_at).toLocaleString()}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderInsights = () => {
    // Calculate insights
    const totalSpent = expenses.reduce((sum, exp) => sum + parseFloat(exp.amount_total || 0), 0);
    const categoryTotals = expenses.reduce((acc, exp) => {
      acc[exp.category] = (acc[exp.category] || 0) + parseFloat(exp.amount_total || 0);
      return acc;
    }, {});
    
    const topCategory = Object.entries(categoryTotals).sort(([,a], [,b]) => b - a)[0];
    const avgExpense = totalSpent / (expenses.length || 1);
    
    // Member spending leaderboard
    const memberSpending = expenses.reduce((acc, exp) => {
      acc[exp.payer_name] = (acc[exp.payer_name] || 0) + parseFloat(exp.amount_total || 0);
      return acc;
    }, {});
    const leaderboard = Object.entries(memberSpending).sort(([,a], [,b]) => b - a);

    return (
      <div className="space-y-6">
        {/* AI Insights Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-gradient-to-br from-purple-50 to-blue-50 rounded-2xl p-6 border border-purple-200">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
                <span className="text-white text-sm">🧠</span>
              </div>
              <h3 className="text-lg font-semibold text-slate-900">AI Spending Insights</h3>
            </div>
            <div className="space-y-3">
              <div className="bg-white/60 backdrop-blur-sm rounded-lg p-3">
                <p className="text-sm text-purple-700">
                  📈 Your group spent <span className="font-bold">${totalSpent.toFixed(2)}</span> total
                </p>
              </div>
              <div className="bg-white/60 backdrop-blur-sm rounded-lg p-3">
                <p className="text-sm text-purple-700">
                  🍽️ Top category: <span className="font-bold">{topCategory?.[0] || 'N/A'}</span> (${(topCategory?.[1] || 0).toFixed(2)})
                </p>
              </div>
              <div className="bg-white/60 backdrop-blur-sm rounded-lg p-3">
                <p className="text-sm text-purple-700">
                  📊 Average expense: <span className="font-bold">${avgExpense.toFixed(2)}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Category Breakdown */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">📉 Category Breakdown</h3>
            <div className="space-y-3">
              {Object.entries(categoryTotals).sort(([,a], [,b]) => b - a).map(([category, amount]) => {
                const percentage = ((amount / totalSpent) * 100).toFixed(1);
                return (
                  <div key={category} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-slate-100 rounded flex items-center justify-center">
                        {React.createElement(categoryIcons[category] || Calculator, { className: "w-4 h-4 text-slate-600" })}
                      </div>
                      <span className="text-sm font-medium capitalize">{category}</span>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold">${amount.toFixed(2)}</p>
                      <p className="text-xs text-slate-500">{percentage}%</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Spending Leaderboard */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-6">🏆 Group Spending Leaderboard</h3>
          <div className="space-y-4">
            {leaderboard.map(([name, amount], index) => (
              <div key={name} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white ${
                    index === 0 ? 'bg-gradient-to-r from-yellow-400 to-orange-500' :
                    index === 1 ? 'bg-gradient-to-r from-gray-400 to-gray-500' :
                    index === 2 ? 'bg-gradient-to-r from-orange-400 to-red-500' :
                    'bg-gradient-to-r from-blue-400 to-blue-500'
                  }`}>
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">{name}</p>
                    <p className="text-xs text-slate-500">
                      {((amount / totalSpent) * 100).toFixed(1)}% of total spending
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-slate-900">${amount.toFixed(2)}</p>
                  <p className="text-xs text-slate-500">paid</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Export Options */}
        <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-2xl p-6 border border-green-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">📤 Export & Share</h3>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => exportData('pdf')}
              className="px-4 py-2 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-lg hover:from-red-600 hover:to-pink-600 transition-all duration-200 flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              PDF Report
            </button>
            <button
              onClick={() => exportData('csv')}
              className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg hover:from-green-600 hover:to-emerald-600 transition-all duration-200 flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              CSV Data
            </button>
            <button
              onClick={() => {
                const summary = `📈 Group Expense Summary\n\nTotal Spent: $${totalSpent.toFixed(2)}\nTop Category: ${topCategory?.[0] || 'N/A'} ($${(topCategory?.[1] || 0).toFixed(2)})\nAvg Expense: $${avgExpense.toFixed(2)}\n\n🏆 Top Spender: ${leaderboard[0]?.[0] || 'N/A'} ($${(leaderboard[0]?.[1] || 0).toFixed(2)})`;
                navigator.clipboard.writeText(summary);
                alert('Summary copied to clipboard!');
              }}
              className="px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-lg hover:from-blue-600 hover:to-indigo-600 transition-all duration-200 flex items-center gap-2"
            >
              📋 Share Summary
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading expenses...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Professional Group Command Center */}
        <div className="bg-white/95 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl border border-white/40 mb-6 relative overflow-hidden">
          {/* Subtle Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50/30 via-white/20 to-green-50/20"></div>
          
          <div className="relative z-10">
            {/* Interactive Group Header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                {/* Clickable Group Icon */}
                <button 
                  onClick={() => setShowGroupSettings(true)}
                  className="group relative w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105"
                  title="Group Settings"
                >
                  {React.createElement(getGroupIcon(groupInfo.type), { className: "w-7 h-7 text-white" })}
                  <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 bg-slate-900/95 backdrop-blur-sm text-white text-xs px-3 py-2 rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap z-30 shadow-2xl pointer-events-none">
                    <div className="font-semibold">Group Settings</div>
                    <div className="text-slate-300">Edit • Invite • Manage</div>
                  </div>
                </button>
                
                {/* Clickable Group Info */}
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <button 
                      onClick={() => setShowGroupSettings(true)}
                      className="group flex items-center gap-2 hover:bg-slate-50/50 rounded-lg px-2 py-1 -mx-2 transition-all duration-200"
                      title="Click to edit group"
                    >
                      <h1 className="text-2xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                        {groupLoading ? (
                          <div className="flex items-center gap-2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                            Loading...
                          </div>
                        ) : groupInfo.name}
                      </h1>
                      <Settings className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-all duration-200" />
                    </button>
                    <span className="text-sm text-slate-500 font-medium">
                      {getGroupTypeLabel(groupInfo.type)} • Shared expenses
                    </span>
                  </div>
                  
                  {/* Enhanced Member Management */}
                  <div className="flex items-center gap-3">
                    <div className="flex items-center">
                      {/* Member Avatars - Scalable */}
                      <div className="flex -space-x-1.5">
                        {members.slice(0, 5).map((member, i) => {
                          const colors = [
                            'from-blue-500 to-blue-600',
                            'from-purple-500 to-purple-600', 
                            'from-emerald-500 to-emerald-600',
                            'from-orange-500 to-orange-600',
                            'from-pink-500 to-pink-600'
                          ];
                          const memberBalance = balances.find(b => b.user_id === member.id);
                          const balanceAmount = memberBalance ? parseFloat(memberBalance.net_amount) || 0 : 0;
                          const totalContributed = expenses
                            .filter(exp => exp.payer_name === member.name)
                            .reduce((sum, exp) => sum + parseFloat(exp.amount_total || 0), 0);
                          
                          return (
                            <button 
                              key={member.id} 
                              onClick={() => setSelectedMember(member)}
                              className="relative group"
                              title={`View ${member.name}'s details`}
                            >
                              <div className={`w-10 h-10 bg-gradient-to-br ${colors[i % colors.length]} rounded-full flex items-center justify-center text-white text-sm font-bold border-2 border-white shadow-lg hover:scale-110 hover:z-10 transition-all duration-200`}>
                                {member.name[0]}
                              </div>
                              {/* Enhanced Tooltip */}
                              <div className="absolute -top-20 left-1/2 transform -translate-x-1/2 bg-slate-900/95 backdrop-blur-sm text-white text-xs px-3 py-2 rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap z-30 shadow-2xl pointer-events-none">
                                <div className="font-semibold">{member.name}</div>
                                <div className="text-slate-300">Contributed: ${totalContributed.toFixed(2)}</div>
                                <div className={`text-xs ${balanceAmount > 0 ? 'text-green-300' : balanceAmount < 0 ? 'text-red-300' : 'text-slate-300'}`}>
                                  {balanceAmount === 0 ? 'All settled' : 
                                   balanceAmount > 0 ? `Owed $${balanceAmount.toFixed(2)}` : 
                                   `Owes $${Math.abs(balanceAmount).toFixed(2)}`}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      
                      {/* +N More Badge */}
                      {members.length > 5 && (
                        <button 
                          onClick={() => setShowAllMembers(true)}
                          className="ml-2 w-10 h-10 bg-slate-200 hover:bg-slate-300 rounded-full flex items-center justify-center text-slate-600 text-sm font-bold border-2 border-white shadow-lg hover:scale-110 transition-all duration-200"
                          title={`View all ${members.length} members`}
                        >
                          +{members.length - 5}
                        </button>
                      )}
                    </div>
                    
                    {/* Interactive Settlement Progress */}
                    <button 
                      onClick={() => setShowSettlementSummary(true)}
                      className="group flex items-center gap-2 ml-3 hover:bg-slate-50/50 rounded-lg px-2 py-1 transition-all duration-200"
                      title="View settlement details"
                    >
                      <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${
                            balances.length > 0 && (balances.filter(b => Math.abs(b.net_amount) < 1).length / balances.length) * 100 === 100
                              ? 'bg-gradient-to-r from-green-400 to-emerald-500'
                              : 'bg-gradient-to-r from-blue-400 to-indigo-500'
                          }`}
                          style={{ width: `${balances.length > 0 ? (balances.filter(b => Math.abs(b.net_amount) < 1).length / balances.length) * 100 : 0}%` }}
                        ></div>
                      </div>
                      <div className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border transition-all duration-200 ${
                        balances.length > 0 && (balances.filter(b => Math.abs(b.net_amount) < 1).length / balances.length) * 100 === 100
                          ? 'bg-green-100 text-green-700 border-green-200 group-hover:bg-green-200'
                          : 'bg-blue-100 text-blue-700 border-blue-200 group-hover:bg-blue-200'
                      }`}>
                        {balances.length > 0 && (balances.filter(b => Math.abs(b.net_amount) < 1).length / balances.length) * 100 === 100 ? (
                          <>
                            <Check className="w-3 h-3" />
                            All Settled!
                          </>
                        ) : (
                          <>
                            <TrendingUp className="w-3 h-3" />
                            {balances.length > 0 ? Math.round((balances.filter(b => Math.abs(b.net_amount) < 1).length / balances.length) * 100) : 0}% Settled
                          </>
                        )}
                      </div>
                    </button>
                  </div>
                </div>
              </div>
              
              {/* Enhanced Action Buttons */}
              <div className="flex items-center gap-2">
                {/* Group Menu */}
                <div className="relative">
                  <button
                    onClick={() => setShowGroupMenu(!showGroupMenu)}
                    className="w-10 h-10 bg-slate-100 hover:bg-slate-200 rounded-xl flex items-center justify-center text-slate-600 hover:text-slate-800 transition-all duration-200 hover:scale-105"
                    title="Group options"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                    </svg>
                  </button>
                  {showGroupMenu && (
                    <div className="absolute top-full right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-xl z-50 py-2">
                      <button className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        Invite Members
                      </button>
                      <button className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center gap-2">
                        <Settings className="w-4 h-4" />
                        Group Settings
                      </button>
                      <button className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center gap-2">
                        <Download className="w-4 h-4" />
                        Export Data
                      </button>
                      <div className="border-t border-slate-100 my-1"></div>
                      <button className="w-full px-4 py-2 text-left text-sm hover:bg-red-50 text-red-600 flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        Leave Group
                      </button>
                    </div>
                  )}
                </div>
                
                <button
                  onClick={() => setShowSettleUp(true)}
                  className="px-4 py-2.5 bg-gradient-to-r from-green-500 to-emerald-500 text-white font-semibold rounded-2xl hover:from-green-600 hover:to-emerald-600 hover:shadow-xl transition-all duration-200 flex items-center gap-2 shadow-lg transform hover:scale-105"
                >
                  <CreditCard className="w-4 h-4" />
                  Settle Up
                </button>
                
                <button
                  onClick={() => {
                    setQuickAddMode(true);
                    setShowAddExpense(true);
                  }}
                  className="px-4 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-500 text-white font-semibold rounded-2xl hover:from-blue-600 hover:to-indigo-600 hover:shadow-xl transition-all duration-200 flex items-center gap-2 shadow-lg transform hover:scale-105"
                >
                  <Plus className="w-4 h-4" />
                  Add
                </button>
              </div>
            </div>
            
            {/* Professional Time Filter */}
            <div className="flex items-center justify-between">
              <div className="relative">
                <div className="flex bg-slate-100/90 backdrop-blur-sm rounded-2xl p-1 shadow-inner">
                  {[
                    { key: 'thisweek', label: 'This Week' },
                    { key: 'thismonth', label: 'This Month' },
                    { key: 'custom', label: 'Custom' }
                  ].map((period) => (
                    <button
                      key={period.key}
                      className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-300 ${
                        dateFilter === period.key
                          ? 'bg-white text-slate-900 shadow-lg transform scale-105' 
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      onClick={() => {
                        if (period.key === 'custom') {
                          setShowDatePicker(true);
                        } else {
                          updateDateFilter(period.key);
                        }
                      }}
                    >
                      {period.label}
                      {period.key === 'custom' && dateFilter === 'custom' && customDateRange.start && (
                        <span className="ml-1 text-xs opacity-75">
                          ({new Date(customDateRange.start).toLocaleDateString()} - {new Date(customDateRange.end).toLocaleDateString()})
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                
                {/* Custom Date Picker Modal */}
                {showDatePicker && (
                  <div className="absolute top-full left-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-4 min-w-80">
                    <div className="space-y-4">
                      <h3 className="font-semibold text-slate-900">Select Date Range</h3>
                      
                      <div className="space-y-3">
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">Start Date</label>
                          <input
                            type="date"
                            value={customDateRange.start}
                            onChange={(e) => setCustomDateRange(prev => ({ ...prev, start: e.target.value }))}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">End Date</label>
                          <input
                            type="date"
                            value={customDateRange.end}
                            onChange={(e) => setCustomDateRange(prev => ({ ...prev, end: e.target.value }))}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                      
                      <div className="flex gap-2 pt-2">
                        <button
                          onClick={() => {
                            setShowDatePicker(false);
                            updateDateFilter('thismonth');
                          }}
                          className="flex-1 px-4 py-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => {
                            if (customDateRange.start && customDateRange.end) {
                              updateDateFilter('custom', customDateRange);
                              setShowDatePicker(false);
                            }
                          }}
                          disabled={!customDateRange.start || !customDateRange.end}
                          className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-slate-300 transition-colors"
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="font-medium">
                  {dateFilteredExpenses.length} transactions • {dateFilter === 'thisweek' ? 'This Week' : dateFilter === 'thismonth' ? 'This Month' : 'Custom Range'}
                </span>
              </div>
            </div>
          </div>
        </div>
        
        {/* Settlement Success Toast */}
        {showSettlementToast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 right-6 bg-white/95 backdrop-blur-xl rounded-2xl p-4 shadow-2xl border border-green-200/50 z-50 max-w-sm"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="flex-1">
                <p className="font-semibold text-slate-900">Payment Sent!</p>
                <p className="text-sm text-slate-600">Settlement completed successfully</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Enhanced Financial Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {/* Total Group Expenses Card */}
          <div 
            onClick={() => setView('history')}
            className="group relative bg-white/95 backdrop-blur-xl rounded-3xl p-5 border border-slate-200/60 hover:border-blue-300/80 hover:shadow-2xl transition-all duration-500 cursor-pointer overflow-hidden"
            title="View all group expenses"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-blue-50/40 via-indigo-50/30 to-purple-50/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            
            <div className="relative z-10">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg transition-all duration-300 group-hover:scale-110">
                    <BarChart3 className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Total Expenses</div>
                    <div className="text-xs font-medium text-blue-600 mt-0.5">
                      {expenses.length} transactions
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 text-blue-700 rounded-full text-xs font-bold shadow-sm border border-blue-200 group-hover:bg-blue-100 transition-all duration-300">
                  <TrendingUp className="w-3 h-3" />
                  <span>All Time</span>
                </div>
              </div>
              
              <div className="mb-4">
                <div className="text-2xl font-bold text-slate-900 tracking-tight">
                  <AnimatedCounter value={expenses.reduce((sum, exp) => sum + parseFloat(exp.amount_total || 0), 0)} />
                </div>
                <div className="text-sm text-slate-600 mt-1">
                  Group spending total
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-6 flex items-end">
                    <Sparkline data={trendData.expenses} trend="up" />
                  </div>
                  <span className="text-xs text-slate-500 font-medium">this period</span>
                </div>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </div>
              </div>
            </div>
          </div>

          {/* My Net Balance Card */}
          <div 
            onClick={() => setView('balances')}
            className="group relative bg-white/95 backdrop-blur-xl rounded-3xl p-5 border border-slate-200/60 hover:border-slate-300/80 hover:shadow-2xl transition-all duration-500 cursor-pointer overflow-hidden"
            title="View my balance details"
          >
            <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 ${
              getMyBalance() >= 0 
                ? 'bg-gradient-to-br from-emerald-50/40 via-green-50/30 to-teal-50/20' 
                : 'bg-gradient-to-br from-red-50/40 via-rose-50/30 to-pink-50/20'
            }`}></div>
            
            <div className="relative z-10">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg transition-all duration-300 group-hover:scale-110 ${
                    getMyBalance() >= 0 
                      ? 'bg-gradient-to-br from-emerald-500 to-teal-600' 
                      : 'bg-gradient-to-br from-red-500 to-rose-600'
                  }`}>
                    <Wallet className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide">My Net Balance</div>
                    <div className={`text-xs font-medium mt-0.5 ${
                      getMyBalance() >= 0 ? 'text-emerald-600' : 'text-red-600'
                    }`}>
                      {getMyBalance() >= 0 ? 'You\'re owed money' : 'You owe money'}
                    </div>
                  </div>
                </div>
                <div className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold shadow-sm border transition-all duration-300 ${
                  getMyBalance() >= 0 
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 group-hover:bg-emerald-100' 
                    : 'bg-red-50 text-red-700 border-red-200 group-hover:bg-red-100'
                }`}>
                  {getMyBalance() >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  <span>{getMyBalance() >= 0 ? 'Positive' : 'Negative'}</span>
                </div>
              </div>
              
              <div className="mb-4">
                <div className={`text-2xl font-bold tracking-tight transition-colors duration-300 ${
                  getMyBalance() >= 0 ? 'text-emerald-600' : 'text-red-600'
                }`}>
                  {getMyBalance() >= 0 ? '+' : '-'}<AnimatedCounter value={Math.abs(getMyBalance())} />
                </div>

                <div className="text-sm text-slate-600 mt-1">
                  {getMyBalance() >= 0 ? 'You will receive' : 'You need to pay'}
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-6 flex items-end">
                    <Sparkline data={trendData.balance} trend={getMyBalance() >= 0 ? 'up' : 'down'} />
                  </div>
                  <span className="text-xs text-slate-500 font-medium">
                    {getMyBalance() >= 0 ? 'in your favor' : 'to settle'}
                  </span>
                </div>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </div>
              </div>
            </div>
          </div>

          {/* Total I Owe Card */}
          <div 
            onClick={() => getTotalOwed() > 0 && setShowSettleUp(true)}
            className={`group relative bg-white/95 backdrop-blur-xl rounded-3xl p-5 border border-slate-200/60 transition-all duration-500 overflow-hidden ${
              getTotalOwed() > 0 
                ? 'hover:border-red-300/80 hover:shadow-2xl cursor-pointer' 
                : 'hover:border-emerald-300/80 hover:shadow-lg cursor-default'
            }`}
            title={getTotalOwed() > 0 ? 'Click to settle pending payments' : 'All payments settled!'}
          >
            <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 ${
              getTotalOwed() > 0 
                ? 'bg-gradient-to-br from-red-50/40 via-rose-50/30 to-pink-50/20' 
                : 'bg-gradient-to-br from-emerald-50/40 via-green-50/30 to-teal-50/20'
            }`}></div>
            
            <div className="relative z-10">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg transition-all duration-300 group-hover:scale-110 ${
                    getTotalOwed() > 0 
                      ? 'bg-gradient-to-br from-red-500 to-rose-600' 
                      : 'bg-gradient-to-br from-emerald-500 to-teal-600'
                  }`}>
                    {getTotalOwed() > 0 ? (
                      <ArrowUp className="w-6 h-6 text-white" />
                    ) : (
                      <Check className="w-6 h-6 text-white" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Total I Owe</div>
                    <div className={`text-xs font-medium mt-0.5 ${
                      getTotalOwed() > 0 ? 'text-red-600' : 'text-emerald-600'
                    }`}>
                      {getTotalOwed() > 0 ? 'Needs payment' : 'All settled up'}
                    </div>
                  </div>
                </div>
                <div className={`px-2.5 py-1.5 rounded-full text-xs font-bold shadow-sm border transition-all duration-300 ${
                  getTotalOwed() > 0 
                    ? 'bg-red-50 text-red-700 border-red-200 animate-pulse group-hover:bg-red-100' 
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 group-hover:bg-emerald-100'
                }`}>
                  {getTotalOwed() > 0 ? 'Due Now' : 'Settled'}
                </div>
              </div>
              
              <div className="mb-4">
                <div className={`text-2xl font-bold tracking-tight transition-colors duration-300 ${
                  getTotalOwed() > 0 ? 'text-red-600' : 'text-emerald-600'
                }`}>
                  <AnimatedCounter value={getTotalOwed()} />
                </div>
                <div className="text-sm text-slate-600 mt-1">
                  {getTotalOwed() > 0 ? 'You need to pay this amount' : 'Nothing to pay'}
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                {getTotalOwed() > 0 ? (
                  <div className="flex items-center gap-2">
                    <button className="px-3 py-1.5 bg-red-500 text-white text-xs font-semibold rounded-lg hover:bg-red-600 transition-colors opacity-0 group-hover:opacity-100 duration-300">
                      Pay Now
                    </button>
                    <span className="text-xs text-slate-500">Click to settle</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="h-6 flex items-end">
                      <Sparkline data={trendData.owed} trend="up" />
                    </div>
                    <span className="text-xs text-slate-500 font-medium">all clear</span>
                  </div>
                )}
                
                {getTotalOwed() > 0 && (
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </div>
                )}
              </div>
            </div>
          </div>


        </div>

        {/* Navigation Tabs - Professional */}
        <div className="relative border-b border-slate-200 mb-8 bg-white/50 backdrop-blur-sm rounded-t-2xl">
          <div className="flex space-x-1 p-2">
            {[
              { key: 'overview', label: 'Overview', icon: BarChart3 },
              { key: 'history', label: 'History', icon: Receipt },
              { key: 'balances', label: 'Balances', icon: Wallet },
              { key: 'insights', label: 'Insights', icon: Brain }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  onClick={() => setView(tab.key)}
                  className={`relative flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm transition-all duration-300 group ${
                    view === tab.key
                      ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-lg shadow-blue-500/25'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                  }`}
                >
                  <Icon className={`w-4 h-4 transition-all duration-300 ${
                    view === tab.key ? 'text-white drop-shadow-sm' : 'group-hover:scale-110'
                  }`} />
                  {tab.label}
                  {view === tab.key && (
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-indigo-400 rounded-xl opacity-20 animate-pulse"></div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Content */}
        {view === 'overview' && renderOverview()}
        {view === 'history' && renderHistory()}
        {view === 'balances' && renderBalances()}
        {view === 'insights' && renderInsights()}

        {/* Activity Feed Sidebar */}
        <div className="mt-8">
          {renderActivityFeed()}
        </div>

        {/* Professional Add Expense Modal - Top Right Placement */}
        {showAddExpense && (
          <>
            {/* Light Background Blur */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-white/40 backdrop-blur-md z-40"
              onClick={() => {
                setShowAddExpense(false);
                resetExpenseForm();
              }}
            />
            
            {/* Top Right Professional Modal */}
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.96 }}
              transition={{ type: "spring", damping: 30, stiffness: 400 }}
              className="fixed right-6 top-6 w-[420px] bg-white/95 backdrop-blur-xl rounded-3xl shadow-[0_20px_40px_rgba(0,0,0,0.08)] border border-slate-200/50 z-50 overflow-hidden max-h-[90vh] overflow-y-auto"
            >
              {/* Professional Header with Toggle */}
              <div className="px-6 py-4 border-b border-slate-100/60">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Add Expense</h2>
                    <p className="text-xs text-slate-500 mt-0.5">Quickly log and split an expense with your group</p>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.1, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => {
                      setShowAddExpense(false);
                      resetExpenseForm();
                    }}
                    className="w-7 h-7 bg-slate-100 hover:bg-slate-200 rounded-xl flex items-center justify-center transition-all duration-200"
                  >
                    <svg className="w-3.5 h-3.5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </motion.button>
                </div>
                
                {/* Quick | Advanced Toggle */}
                <div className="flex bg-slate-100/90 backdrop-blur-sm rounded-2xl p-1 shadow-inner">
                  <button
                    type="button"
                    onClick={() => setQuickAddMode(true)}
                    className={`flex-1 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-300 ${
                      quickAddMode
                        ? 'bg-white text-slate-900 shadow-lg transform scale-105'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Quick
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickAddMode(false)}
                    className={`flex-1 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-300 ${
                      !quickAddMode
                        ? 'bg-white text-slate-900 shadow-lg transform scale-105'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Advanced
                  </button>
                </div>
              </div>

              <form onSubmit={handleAddExpense} className="p-5 space-y-4" onClick={(e) => {
                if (!e.target.closest('.dropdown-container')) {
                  setShowCurrencyDropdown(false);
                  setShowPayerDropdown(false);
                }
              }}>
                {quickAddMode ? (
                  <>
                    {/* Smart Add - Minimal */}
                    <div className="bg-gradient-to-r from-blue-50/50 to-indigo-50/50 rounded-xl p-3 border border-blue-100/50">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-6 h-6 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-lg flex items-center justify-center">
                          <Brain className="w-3 h-3 text-white" />
                        </div>
                        <span className="text-sm font-medium text-slate-700">Smart Add</span>
                      </div>
                      <input
                        type="text"
                        value={smartInput}
                        onChange={(e) => {
                          const input = e.target.value;
                          setSmartInput(input);
                          parseSmartInput(input);
                        }}
                        className="w-full bg-white/80 rounded-lg px-3 py-2 border border-slate-200/50 focus:outline-none focus:ring-1 focus:ring-blue-400 text-sm placeholder-slate-500"
                        placeholder="Dinner with John 45 USD split equally"
                      />
                      <div className="flex gap-1.5 mt-2">
                        {['Rent $800', 'Groceries $65', 'Trip $120'].map((example) => (
                          <button
                            key={example}
                            type="button"
                            onClick={() => {
                              setSmartInput(example);
                              parseSmartInput(example);
                            }}
                            className="px-2 py-1 bg-gradient-to-r from-slate-100 to-slate-50 hover:from-slate-200 hover:to-slate-100 rounded-full text-xs text-slate-600 border border-slate-200/50 transition-all duration-200"
                          >
                            {example}
                          </button>
                        ))}
                      </div>
                      {aiSuggestions && (
                        <div className="mt-2 p-2 bg-white/70 rounded-lg border border-slate-200/50">
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-blue-600 font-medium">✨ Detected: {aiSuggestions.description} • ${aiSuggestions.amount}</span>
                            <button
                              type="button"
                              onClick={() => applyAiSuggestions()}
                              className="px-2 py-1 bg-gradient-to-r from-blue-500 to-indigo-500 text-white text-xs rounded-md hover:from-blue-600 hover:to-indigo-600 transition-all duration-200"
                            >
                              Apply
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Compact Form */}
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={newExpense.description}
                        onChange={(e) => setNewExpense(prev => ({ ...prev, description: e.target.value }))}
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-400 font-medium placeholder-slate-500 text-sm"
                        placeholder="What was this expense for?"
                        required
                      />
                      
                      <div className="flex gap-2">
                        <div className="flex-1 relative">
                          <span className="absolute left-3 top-2.5 text-slate-500 font-medium">$</span>
                          <input
                            type="number"
                            step="0.01"
                            value={newExpense.amount}
                            onChange={(e) => setNewExpense(prev => ({ ...prev, amount: e.target.value }))}
                            className="w-full pl-8 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-400 font-semibold placeholder-slate-400 text-sm"
                            placeholder="0.00"
                            required
                          />
                        </div>
                        <div className="relative dropdown-container">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowCurrencyDropdown(!showCurrencyDropdown);
                            }}
                            className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors flex items-center gap-1"
                          >
                            <span className="text-base">{selectedCurrency === 'USD' ? '🇺🇸' : selectedCurrency === 'EUR' ? '🇪🇺' : selectedCurrency === 'GBP' ? '🇬🇧' : '🇮🇳'}</span>
                            <span>{selectedCurrency}</span>
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                          {showCurrencyDropdown && (
                            <div className="absolute top-full right-0 mt-1 w-24 bg-white border border-slate-200 rounded-lg shadow-lg z-10">
                              {[
                                { code: 'USD', flag: '🇺🇸' },
                                { code: 'EUR', flag: '🇪🇺' },
                                { code: 'GBP', flag: '🇬🇧' },
                                { code: 'INR', flag: '🇮🇳' }
                              ].map((currency) => (
                                <button
                                  key={currency.code}
                                  type="button"
                                  onClick={() => {
                                    setSelectedCurrency(currency.code);
                                    setNewExpense(prev => ({ ...prev, currency: currency.code }));
                                    setShowCurrencyDropdown(false);
                                  }}
                                  className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50 flex items-center gap-2"
                                >
                                  <span>{currency.flag}</span>
                                  <span>{currency.code}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Who Paid? - Mandatory Dropdown */}
                      <div className="relative dropdown-container">
                        <label className="block text-sm font-medium text-slate-700 mb-2">Who paid? *</label>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowPayerDropdown(!showPayerDropdown);
                            }}
                            className={`w-full px-3 py-2.5 bg-slate-50 border rounded-lg text-sm font-medium text-left transition-colors flex items-center justify-between ${
                              payerId 
                                ? 'border-slate-200 text-slate-900 hover:bg-slate-100' 
                                : 'border-red-200 text-slate-500 hover:bg-red-50'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              {payerId ? (
                                <>
                                  <div className={`w-6 h-6 bg-gradient-to-br ${[
                                    'from-blue-500 to-blue-600',
                                    'from-purple-500 to-purple-600', 
                                    'from-emerald-500 to-emerald-600',
                                    'from-orange-500 to-orange-600'
                                  ][members.findIndex(m => m.id.toString() === payerId) % 4]} rounded-full flex items-center justify-center text-white font-semibold text-xs`}>
                                    {members.find(m => m.id.toString() === payerId)?.name?.[0] || 'U'}
                                  </div>
                                  <span>{members.find(m => m.id.toString() === payerId)?.name}</span>
                                </>
                              ) : (
                                <span>Select who paid</span>
                              )}
                            </div>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                          {showPayerDropdown && (
                            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-20 max-h-48 overflow-y-auto">
                              {members.map((member, index) => {
                                const colors = [
                                  'from-blue-500 to-blue-600',
                                  'from-purple-500 to-purple-600', 
                                  'from-emerald-500 to-emerald-600',
                                  'from-orange-500 to-orange-600',
                                  'from-pink-500 to-pink-600',
                                  'from-indigo-500 to-indigo-600'
                                ];
                                return (
                                  <button
                                    key={member.id}
                                    type="button"
                                    onClick={() => {
                                      setPayerId(member.id.toString());
                                      setShowPayerDropdown(false);
                                      // Auto-include payer in participants if not already included
                                      if (!newExpense.participants.find(p => p.user_id === member.id)) {
                                        addParticipant(member.id);
                                      }
                                    }}
                                    className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50 flex items-center gap-2 transition-colors"
                                  >
                                    <div className={`w-6 h-6 bg-gradient-to-br ${colors[index % colors.length]} rounded-full flex items-center justify-center text-white font-semibold text-xs`}>
                                      {member.name?.[0] || 'U'}
                                    </div>
                                    <span className="font-medium">{member.name}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Compact Categories */}
                    <div>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          { key: 'general', icon: Home, label: 'General', bg: 'bg-slate-100', text: 'text-slate-600' },
                          { key: 'food', icon: UtensilsCrossed, label: 'Food', bg: 'bg-orange-100', text: 'text-orange-600' },
                          { key: 'transport', icon: Car, label: 'Transport', bg: 'bg-blue-100', text: 'text-blue-600' },
                          { key: 'entertainment', icon: Gamepad2, label: 'Fun', bg: 'bg-purple-100', text: 'text-purple-600' },
                          { key: 'utilities', icon: Zap, label: 'Utilities', bg: 'bg-yellow-100', text: 'text-yellow-600' },
                          { key: 'shopping', icon: ShoppingCart, label: 'Shopping', bg: 'bg-green-100', text: 'text-green-600' },
                          { key: 'health', icon: Stethoscope, label: 'Health', bg: 'bg-red-100', text: 'text-red-600' },
                          { key: 'travel', icon: Plane, label: 'Travel', bg: 'bg-indigo-100', text: 'text-indigo-600' }
                        ].map(({ key, icon: Icon, label, bg, text }) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setNewExpense(prev => ({...prev, category: key}))}
                            className={`p-2 rounded-lg border transition-all duration-200 flex flex-col items-center gap-1 ${
                              newExpense.category === key
                                ? 'border-blue-300 bg-blue-50 shadow-sm scale-105'
                                : 'border-slate-200 hover:border-slate-300 bg-white hover:shadow-sm'
                            }`}
                          >
                            <div className={`w-6 h-6 ${newExpense.category === key ? 'bg-blue-500 text-white' : `${bg} ${text}`} rounded-md flex items-center justify-center transition-colors`}>
                              <Icon className="w-3 h-3" />
                            </div>
                            <span className={`text-xs font-medium ${
                              newExpense.category === key ? 'text-blue-700' : 'text-slate-600'
                            }`}>{label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Compact Member Selection */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-slate-700">Split with</span>
                        <button
                          type="button"
                          onClick={() => {
                            const allSelected = members.every(m => newExpense.participants.find(p => p.user_id === m.id));
                            if (allSelected) {
                              setNewExpense(prev => ({ ...prev, participants: [] }));
                            } else {
                              setNewExpense(prev => ({
                                ...prev,
                                participants: members.map(m => ({ user_id: m.id, share_type: 'equal', share_value: 1 }))
                              }));
                            }
                          }}
                          className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                        >
                          {members.every(m => newExpense.participants.find(p => p.user_id === m.id)) ? 'Deselect All' : 'Select All'}
                        </button>
                      </div>
                      {/* Professional Scrollable Participant List */}
                      <div className="max-h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-slate-100 hover:scrollbar-thumb-slate-400 pr-1">
                        <div className="space-y-2">
                          {members.map((member, index) => {
                            const colors = [
                              'from-blue-500 to-blue-600',
                              'from-purple-500 to-purple-600', 
                              'from-emerald-500 to-emerald-600',
                              'from-orange-500 to-orange-600',
                              'from-pink-500 to-pink-600',
                              'from-indigo-500 to-indigo-600'
                            ];
                            const isSelected = newExpense.participants.find(p => p.user_id === member.id);
                            
                            return (
                              <div
                                key={member.id}
                                className={`flex items-center gap-4 p-3 rounded-xl border transition-all duration-200 hover:shadow-sm ${
                                  isSelected 
                                    ? 'border-blue-300 bg-blue-50/50 shadow-sm' 
                                    : 'border-slate-200 hover:border-slate-300 bg-white'
                                }`}
                              >
                                {/* Professional Avatar */}
                                <div className={`w-10 h-10 bg-gradient-to-br ${colors[index % colors.length]} rounded-full flex items-center justify-center text-white font-semibold text-sm shadow-sm flex-shrink-0`}>
                                  {member.name?.charAt(0)?.toUpperCase() || 'U'}
                                </div>
                                
                                {/* Name and Status */}
                                <div className="flex-1 min-w-0">
                                  <p className="font-semibold text-slate-900 text-sm truncate">{member.name}</p>
                                  <p className={`text-xs font-medium ${
                                    isSelected ? 'text-blue-600' : 'text-slate-500'
                                  }`}>
                                    {isSelected ? 'Included in split' : 'Not included'}
                                  </p>
                                </div>
                                
                                {/* Professional Toggle */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isSelected) {
                                      removeParticipant(member.id);
                                    } else {
                                      addParticipant(member.id);
                                    }
                                  }}
                                  className={`relative w-12 h-6 rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                                    isSelected 
                                      ? 'bg-gradient-to-r from-blue-500 to-blue-600 shadow-sm' 
                                      : 'bg-slate-300 hover:bg-slate-400'
                                  }`}
                                >
                                  <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ${
                                    isSelected ? 'translate-x-6' : 'translate-x-0'
                                  }`} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Advanced Mode - Professional Layout */}
                    <div className="space-y-6">
                      {/* Section 1: Core Info */}
                      <div className="space-y-4">
                        <h3 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-2">Core Information</h3>
                        
                        {/* Description - Prominent */}
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-2">What's this expense for?</label>
                          <input
                            type="text"
                            value={newExpense.description}
                            onChange={(e) => setNewExpense(prev => ({ ...prev, description: e.target.value }))}
                            className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-medium text-base placeholder-slate-400"
                            placeholder="e.g., Dinner at Italian restaurant"
                            required
                          />
                        </div>

                        {/* Amount + Currency */}
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-2">Amount</label>
                          <div className="flex gap-3">
                            <div className="flex-1 relative">
                              <span className="absolute left-4 top-3 text-slate-500 font-medium text-base">$</span>
                              <input
                                type="number"
                                step="0.01"
                                value={newExpense.amount}
                                onChange={(e) => setNewExpense(prev => ({ ...prev, amount: e.target.value }))}
                                className="w-full pl-10 pr-4 py-3 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-semibold text-base placeholder-slate-400"
                                placeholder="0.00"
                                required
                              />
                            </div>
                            <div className="w-24">
                              <div className="relative">
                                <button
                                  type="button"
                                  className="w-full px-3 py-3 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-1"
                                >
                                  <span>🇺🇸</span>
                                  <span>USD</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Who Paid - Scrollable Dropdown */}
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-3">Who paid? *</label>
                          <div className="relative dropdown-container">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowPayerDropdown(!showPayerDropdown);
                              }}
                              className={`w-full px-4 py-3 bg-white border rounded-xl text-sm font-medium text-left transition-all duration-200 flex items-center justify-between ${
                                payerId 
                                  ? 'border-slate-300 text-slate-900 hover:bg-slate-50 shadow-sm' 
                                  : 'border-red-200 text-slate-500 hover:bg-red-50'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                {payerId ? (
                                  <>
                                    <div className={`w-8 h-8 bg-gradient-to-br ${[
                                      'from-blue-500 to-blue-600',
                                      'from-purple-500 to-purple-600', 
                                      'from-emerald-500 to-emerald-600',
                                      'from-orange-500 to-orange-600',
                                      'from-pink-500 to-pink-600',
                                      'from-indigo-500 to-indigo-600'
                                    ][members.findIndex(m => m.id.toString() === payerId) % 6]} rounded-full flex items-center justify-center text-white font-semibold text-sm shadow-sm`}>
                                      {members.find(m => m.id.toString() === payerId)?.name?.[0] || 'U'}
                                    </div>
                                    <span className="font-semibold">{members.find(m => m.id.toString() === payerId)?.name}</span>
                                  </>
                                ) : (
                                  <>
                                    <div className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center">
                                      <Users className="w-4 h-4 text-slate-500" />
                                    </div>
                                    <span>Select who paid</span>
                                  </>
                                )}
                              </div>
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            </button>
                            {showPayerDropdown && (
                              <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-xl z-20 max-h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-slate-100 hover:scrollbar-thumb-slate-400">
                                <div className="p-2">
                                  {members.map((member, index) => {
                                    const colors = [
                                      'from-blue-500 to-blue-600',
                                      'from-purple-500 to-purple-600', 
                                      'from-emerald-500 to-emerald-600',
                                      'from-orange-500 to-orange-600',
                                      'from-pink-500 to-pink-600',
                                      'from-indigo-500 to-indigo-600',
                                      'from-teal-500 to-teal-600',
                                      'from-red-500 to-red-600'
                                    ];
                                    const isSelected = payerId === member.id.toString();
                                    return (
                                      <button
                                        key={member.id}
                                        type="button"
                                        onClick={() => {
                                          setPayerId(member.id.toString());
                                          setShowPayerDropdown(false);
                                        }}
                                        className={`w-full px-3 py-3 text-left text-sm rounded-lg transition-all duration-200 flex items-center gap-3 ${
                                          isSelected 
                                            ? 'bg-blue-50 border border-blue-200 shadow-sm' 
                                            : 'hover:bg-slate-50 border border-transparent'
                                        }`}
                                      >
                                        <div className={`w-8 h-8 bg-gradient-to-br ${colors[index % colors.length]} rounded-full flex items-center justify-center text-white font-semibold text-sm shadow-sm flex-shrink-0`}>
                                          {member.name?.[0] || 'U'}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <p className="font-semibold text-slate-900 truncate">{member.name}</p>
                                          <p className="text-xs text-slate-500">Group member</p>
                                        </div>
                                        {isSelected && (
                                          <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                                            <Check className="w-3 h-3 text-white" />
                                          </div>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Category Grid */}
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-3">Category</label>
                          <div className="grid grid-cols-4 gap-3">
                            {[
                              { key: 'general', icon: Home, label: 'General', bg: 'bg-slate-100', text: 'text-slate-600' },
                              { key: 'food', icon: UtensilsCrossed, label: 'Food', bg: 'bg-orange-100', text: 'text-orange-600' },
                              { key: 'transport', icon: Car, label: 'Transport', bg: 'bg-blue-100', text: 'text-blue-600' },
                              { key: 'entertainment', icon: Gamepad2, label: 'Fun', bg: 'bg-purple-100', text: 'text-purple-600' },
                              { key: 'utilities', icon: Zap, label: 'Utilities', bg: 'bg-yellow-100', text: 'text-yellow-600' },
                              { key: 'shopping', icon: ShoppingCart, label: 'Shopping', bg: 'bg-green-100', text: 'text-green-600' },
                              { key: 'health', icon: Stethoscope, label: 'Health', bg: 'bg-red-100', text: 'text-red-600' },
                              { key: 'travel', icon: Plane, label: 'Travel', bg: 'bg-indigo-100', text: 'text-indigo-600' }
                            ].map(({ key, icon: Icon, label, bg, text }) => (
                              <button
                                key={key}
                                type="button"
                                onClick={() => setNewExpense(prev => ({...prev, category: key}))}
                                className={`p-3 rounded-xl border transition-all duration-200 flex flex-col items-center gap-2 ${
                                  newExpense.category === key
                                    ? 'border-blue-300 bg-blue-50 shadow-md scale-105'
                                    : 'border-slate-200 hover:border-slate-300 bg-white hover:shadow-sm'
                                }`}
                              >
                                <div className={`w-8 h-8 ${newExpense.category === key ? 'bg-blue-500 text-white' : `${bg} ${text}`} rounded-lg flex items-center justify-center transition-colors`}>
                                  <Icon className="w-4 h-4" />
                                </div>
                                <span className={`text-xs font-medium ${
                                  newExpense.category === key ? 'text-blue-700' : 'text-slate-600'
                                }`}>{label}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Section 2: Split Details - Professional */}
                      <div className="space-y-5 pt-4 border-t border-slate-100">
                        <h3 className="text-base font-semibold text-slate-900">Split Details</h3>
                        
                        {/* Professional Split Method Tabs */}
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-3">How to split?</label>
                          <div className="flex bg-gradient-to-r from-slate-50 to-slate-100 rounded-2xl p-1.5 shadow-inner">
                            {[
                              { key: 'equally', label: 'Equally', icon: Calculator },
                              { key: 'shares', label: 'By Shares', icon: BarChart3 },
                              { key: 'amount', label: 'By Amount', icon: DollarSign },
                              { key: 'custom', label: 'Custom', icon: Settings }
                            ].map((method) => {
                              const IconComponent = method.icon;
                              return (
                                <button
                                  key={method.key}
                                  type="button"
                                  onClick={() => {
                                    setSplitMethod(method.key);
                                    setParticipantShares({});
                                    setParticipantAmounts({});
                                    setCustomParticipants({});
                                  }}
                                  className={`flex-1 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-1.5 ${
                                    splitMethod === method.key
                                      ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-lg shadow-blue-500/25 transform scale-105'
                                      : 'text-slate-600 hover:text-slate-800 hover:bg-white/60'
                                  }`}
                                >
                                  <IconComponent className="w-3.5 h-3.5" />
                                  {method.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Professional Participant Interface */}
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <div>
                              <label className="text-sm font-semibold text-slate-800">
                                {splitMethod === 'custom' ? 'Select participants' : 'Split with'}
                              </label>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {splitMethod === 'equally' && 'Expense will be split equally among selected members'}
                                {splitMethod === 'shares' && 'Enter shares/weights for each participant'}
                                {splitMethod === 'amount' && 'Enter specific dollar amounts for each participant'}
                                {splitMethod === 'custom' && 'Set custom percentages for flexible splitting'}
                              </p>
                            </div>
                            {splitMethod !== 'custom' && (
                              <button
                                type="button"
                                onClick={() => {
                                  const allSelected = members.every(m => newExpense.participants.find(p => p.user_id === m.id));
                                  if (allSelected) {
                                    setNewExpense(prev => ({ ...prev, participants: [] }));
                                  } else {
                                    setNewExpense(prev => ({
                                      ...prev,
                                      participants: members.map(m => ({ user_id: m.id, share_type: 'equal', share_value: 1 }))
                                    }));
                                  }
                                }}
                                className="px-3 py-1.5 text-xs text-blue-600 hover:text-blue-700 font-semibold bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                              >
                                {members.every(m => newExpense.participants.find(p => p.user_id === m.id)) ? 'Deselect All' : 'Select All'}
                              </button>
                            )}
                          </div>

                          {/* Equally Split - Dynamic Scrollable List */}
                          {splitMethod === 'equally' && (
                            <div className="space-y-3">
                              <div className={`overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-slate-100 hover:scrollbar-thumb-slate-400 pr-2 ${
                                members.length > 8 ? 'max-h-80' : members.length > 5 ? 'max-h-64' : 'max-h-fit'
                              }`}>
                                <div className="space-y-2">
                                  {members.map((member, index) => {
                                    const isSelected = newExpense.participants.find(p => p.user_id === member.id);
                                    const colors = [
                                      'from-blue-500 to-blue-600',
                                      'from-purple-500 to-purple-600', 
                                      'from-emerald-500 to-emerald-600',
                                      'from-orange-500 to-orange-600',
                                      'from-pink-500 to-pink-600',
                                      'from-indigo-500 to-indigo-600',
                                      'from-teal-500 to-teal-600',
                                      'from-red-500 to-red-600'
                                    ];
                                    const perPersonAmount = calculateEqualSplit();

                                    return (
                                      <div key={member.id} className={`flex items-center gap-4 p-3 rounded-xl border transition-all duration-200 hover:shadow-sm ${
                                        isSelected 
                                          ? 'border-emerald-300 bg-emerald-50/50 shadow-sm' 
                                          : 'border-slate-200 bg-white hover:border-slate-300'
                                      }`}>
                                        {/* Professional Avatar */}
                                        <div className={`w-10 h-10 bg-gradient-to-br ${colors[index % colors.length]} rounded-full flex items-center justify-center text-white font-semibold text-sm shadow-sm flex-shrink-0`}>
                                          {member.name?.charAt(0)?.toUpperCase() || 'U'}
                                        </div>
                                        
                                        {/* Name and Status */}
                                        <div className="flex-1 min-w-0">
                                          <p className="font-semibold text-slate-900 text-sm truncate">{member.name}</p>
                                          <p className={`text-xs font-medium ${
                                            isSelected ? 'text-emerald-600' : 'text-slate-500'
                                          }`}>
                                            {isSelected ? `$${perPersonAmount} each` : 'Click to include'}
                                          </p>
                                        </div>
                                        
                                        {/* Professional Toggle Switch */}
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (isSelected) {
                                              removeParticipant(member.id);
                                            } else {
                                              addParticipant(member.id);
                                            }
                                          }}
                                          className={`relative w-12 h-6 rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 ${
                                            isSelected 
                                              ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-sm' 
                                              : 'bg-slate-300 hover:bg-slate-400'
                                          }`}
                                        >
                                          <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 flex items-center justify-center ${
                                            isSelected ? 'translate-x-6' : 'translate-x-0'
                                          }`}>
                                            {isSelected && <Check className="w-3 h-3 text-emerald-600" />}
                                          </div>
                                        </button>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* By Shares Split - Dynamic Scrollable with Inline Inputs */}
                          {splitMethod === 'shares' && (
                            <div className="space-y-4">
                              <div className={`overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-slate-100 hover:scrollbar-thumb-slate-400 pr-2 ${
                                members.length > 8 ? 'max-h-80' : members.length > 5 ? 'max-h-64' : 'max-h-fit'
                              }`}>
                                <div className="space-y-2">
                                  {members.map((member, index) => {
                                    const isSelected = newExpense.participants.find(p => p.user_id === member.id);
                                    const colors = [
                                      'from-blue-500 to-blue-600',
                                      'from-purple-500 to-purple-600', 
                                      'from-emerald-500 to-emerald-600',
                                      'from-orange-500 to-orange-600',
                                      'from-pink-500 to-pink-600',
                                      'from-indigo-500 to-indigo-600',
                                      'from-teal-500 to-teal-600',
                                      'from-red-500 to-red-600'
                                    ];
                                    const shareAmount = calculateShareAmount(member.id);

                                    return (
                                      <div key={member.id} className={`flex items-center gap-4 p-3 rounded-xl border transition-all duration-200 hover:shadow-sm ${
                                        isSelected 
                                          ? 'border-blue-300 bg-blue-50/50 shadow-sm' 
                                          : 'border-slate-200 bg-white hover:border-slate-300'
                                      }`}>
                                        {/* Professional Avatar */}
                                        <div className={`w-10 h-10 bg-gradient-to-br ${colors[index % colors.length]} rounded-full flex items-center justify-center text-white font-semibold text-sm shadow-sm flex-shrink-0`}>
                                          {member.name?.charAt(0)?.toUpperCase() || 'U'}
                                        </div>
                                        
                                        {/* Name and Status */}
                                        <div className="flex-1 min-w-0">
                                          <p className="font-semibold text-slate-900 text-sm truncate">{member.name}</p>
                                          <p className={`text-xs font-medium ${
                                            isSelected ? 'text-blue-600' : 'text-slate-500'
                                          }`}>
                                            {isSelected ? `$${shareAmount}` : 'Click to include'}
                                          </p>
                                        </div>
                                        
                                        {/* Inline Share Input */}
                                        {isSelected && (
                                          <div className="flex items-center gap-2">
                                            <input
                                              type="number"
                                              min="0"
                                              step="0.1"
                                              value={participantShares[member.id] || ''}
                                              onChange={(e) => updateParticipantShareValue(member.id, e.target.value)}
                                              className="w-16 px-2 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-transparent bg-white shadow-sm text-center font-medium"
                                              placeholder="1.0"
                                            />
                                            <span className="text-xs font-medium text-slate-500 min-w-0">shares</span>
                                          </div>
                                        )}
                                        
                                        {/* Professional Toggle Switch */}
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (isSelected) {
                                              removeParticipant(member.id);
                                            } else {
                                              addParticipant(member.id);
                                            }
                                          }}
                                          className={`relative w-12 h-6 rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                                            isSelected 
                                              ? 'bg-gradient-to-r from-blue-500 to-blue-600 shadow-sm' 
                                              : 'bg-slate-300 hover:bg-slate-400'
                                          }`}
                                        >
                                          <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 flex items-center justify-center ${
                                            isSelected ? 'translate-x-6' : 'translate-x-0'
                                          }`}>
                                            {isSelected && <BarChart3 className="w-3 h-3 text-blue-600" />}
                                          </div>
                                        </button>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                              
                              {/* Shares Summary */}
                              {newExpense.participants.length > 0 && Object.keys(participantShares).length > 0 && (
                                <div className="p-4 bg-gradient-to-r from-slate-50 to-blue-50 rounded-2xl border border-slate-200">
                                  <div className="flex items-center justify-between text-sm">
                                    <span className="font-semibold text-slate-700">Total Shares:</span>
                                    <span className="font-bold text-slate-900">
                                      {Object.values(participantShares).reduce((sum, share) => sum + (parseFloat(share) || 0), 0)}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between text-sm mt-1">
                                    <span className="font-semibold text-slate-700">Each Share Value:</span>
                                    <span className="font-bold text-blue-600">
                                      ${Object.values(participantShares).reduce((sum, share) => sum + (parseFloat(share) || 0), 0) > 0 
                                        ? ((parseFloat(newExpense.amount) || 0) / Object.values(participantShares).reduce((sum, share) => sum + (parseFloat(share) || 0), 0)).toFixed(2)
                                        : '0.00'
                                      }
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* By Amount Split - Dynamic Scrollable with Inline Inputs */}
                          {splitMethod === 'amount' && (
                            <div className="space-y-4">
                              <div className={`overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-slate-100 hover:scrollbar-thumb-slate-400 pr-2 ${
                                members.length > 8 ? 'max-h-80' : members.length > 5 ? 'max-h-64' : 'max-h-fit'
                              }`}>
                                <div className="space-y-2">
                                  {members.map((member, index) => {
                                    const isSelected = newExpense.participants.find(p => p.user_id === member.id);
                                    const colors = [
                                      'from-blue-500 to-blue-600',
                                      'from-purple-500 to-purple-600', 
                                      'from-emerald-500 to-emerald-600',
                                      'from-orange-500 to-orange-600',
                                      'from-pink-500 to-pink-600',
                                      'from-indigo-500 to-indigo-600',
                                      'from-teal-500 to-teal-600',
                                      'from-red-500 to-red-600'
                                    ];
                                    const userAmount = participantAmounts[member.id] || '0.00';

                                    return (
                                      <div key={member.id} className={`flex items-center gap-4 p-3 rounded-xl border transition-all duration-200 hover:shadow-sm ${
                                        isSelected 
                                          ? 'border-amber-300 bg-amber-50/50 shadow-sm' 
                                          : 'border-slate-200 bg-white hover:border-slate-300'
                                      }`}>
                                        {/* Professional Avatar */}
                                        <div className={`w-10 h-10 bg-gradient-to-br ${colors[index % colors.length]} rounded-full flex items-center justify-center text-white font-semibold text-sm shadow-sm flex-shrink-0`}>
                                          {member.name?.charAt(0)?.toUpperCase() || 'U'}
                                        </div>
                                        
                                        {/* Name and Status */}
                                        <div className="flex-1 min-w-0">
                                          <p className="font-semibold text-slate-900 text-sm truncate">{member.name}</p>
                                          <p className={`text-xs font-medium ${
                                            isSelected ? 'text-amber-600' : 'text-slate-500'
                                          }`}>
                                            {isSelected ? `$${userAmount}` : 'Click to include'}
                                          </p>
                                        </div>
                                        
                                        {/* Inline Amount Input */}
                                        {isSelected && (
                                          <div className="relative">
                                            <span className="absolute left-2 top-1/2 transform -translate-y-1/2 text-slate-500 font-medium text-xs">$</span>
                                            <input
                                              type="number"
                                              min="0"
                                              step="0.01"
                                              value={participantAmounts[member.id] || ''}
                                              onChange={(e) => updateParticipantAmount(member.id, e.target.value)}
                                              className="w-20 pl-5 pr-2 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-400 focus:border-transparent bg-white shadow-sm font-semibold text-center"
                                              placeholder="0.00"
                                            />
                                          </div>
                                        )}
                                        
                                        {/* Professional Toggle Switch */}
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (isSelected) {
                                              removeParticipant(member.id);
                                            } else {
                                              addParticipant(member.id);
                                            }
                                          }}
                                          className={`relative w-12 h-6 rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 ${
                                            isSelected 
                                              ? 'bg-gradient-to-r from-amber-500 to-amber-600 shadow-sm' 
                                              : 'bg-slate-300 hover:bg-slate-400'
                                          }`}
                                        >
                                          <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 flex items-center justify-center ${
                                            isSelected ? 'translate-x-6' : 'translate-x-0'
                                          }`}>
                                            {isSelected && <DollarSign className="w-3 h-3 text-amber-600" />}
                                          </div>
                                        </button>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                              
                              {/* Enhanced Amount Validation */}
                              {newExpense.amount && newExpense.participants.length > 0 && (
                                <div className={`p-4 rounded-2xl border-2 transition-all duration-300 ${
                                  !getAmountMismatch() 
                                    ? 'border-emerald-200 bg-gradient-to-r from-emerald-50 to-green-50 shadow-lg shadow-emerald-500/10' 
                                    : getTotalAllocated() > parseFloat(newExpense.amount)
                                    ? 'border-red-200 bg-gradient-to-r from-red-50 to-rose-50 shadow-lg shadow-red-500/10'
                                    : 'border-amber-200 bg-gradient-to-r from-amber-50 to-yellow-50 shadow-lg shadow-amber-500/10'
                                }`}>
                                  <div className="flex items-center justify-between mb-2">
                                    <span className="font-semibold text-slate-700">Total Expense:</span>
                                    <span className="font-bold text-slate-900">${parseFloat(newExpense.amount).toFixed(2)}</span>
                                  </div>
                                  <div className="flex items-center justify-between mb-3">
                                    <span className="font-semibold text-slate-700">Allocated:</span>
                                    <span className={`font-bold ${
                                      !getAmountMismatch() ? 'text-emerald-600' : 
                                      getTotalAllocated() > parseFloat(newExpense.amount) ? 'text-red-600' : 'text-amber-600'
                                    }`}>
                                      ${getTotalAllocated().toFixed(2)}
                                    </span>
                                  </div>
                                  
                                  {!getAmountMismatch() && (
                                    <div className="flex items-center gap-2 text-emerald-600">
                                      <div className="w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center">
                                        <Check className="w-3 h-3 text-white" />
                                      </div>
                                      <span className="text-sm font-semibold">Perfect! Amounts add up correctly</span>
                                    </div>
                                  )}
                                  
                                  {getAmountMismatch() && getTotalAllocated() > parseFloat(newExpense.amount) && (
                                    <div className="flex items-center gap-2 text-red-600">
                                      <div className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
                                        <span className="text-white text-xs font-bold">!</span>
                                      </div>
                                      <span className="text-sm font-semibold">Amounts exceed expense total by ${(getTotalAllocated() - parseFloat(newExpense.amount)).toFixed(2)}</span>
                                    </div>
                                  )}
                                  
                                  {getAmountMismatch() && getTotalAllocated() < parseFloat(newExpense.amount) && (
                                    <div className="flex items-center gap-2 text-amber-600">
                                      <div className="w-5 h-5 bg-amber-500 rounded-full flex items-center justify-center">
                                        <span className="text-white text-xs font-bold">⚠</span>
                                      </div>
                                      <span className="text-sm font-semibold">Still need to allocate ${(parseFloat(newExpense.amount) - getTotalAllocated()).toFixed(2)}</span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Custom Split - Dynamic Scrollable with Inline Percentage Inputs */}
                          {splitMethod === 'custom' && (
                            <div className="space-y-4">
                              <div className={`overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-slate-100 hover:scrollbar-thumb-slate-400 pr-2 ${
                                members.length > 8 ? 'max-h-80' : members.length > 5 ? 'max-h-64' : 'max-h-fit'
                              }`}>
                                <div className="space-y-2">
                                  {members.map((member, index) => {
                                    const isIncluded = customParticipants[member.id];
                                    const colors = [
                                      'from-blue-500 to-blue-600',
                                      'from-purple-500 to-purple-600', 
                                      'from-emerald-500 to-emerald-600',
                                      'from-orange-500 to-orange-600',
                                      'from-pink-500 to-pink-600',
                                      'from-indigo-500 to-indigo-600',
                                      'from-teal-500 to-teal-600',
                                      'from-red-500 to-red-600'
                                    ];
                                    const percentage = parseFloat(participantShares[member.id]) || 0;
                                    const dollarAmount = ((percentage / 100) * (parseFloat(newExpense.amount) || 0)).toFixed(2);

                                    return (
                                      <div key={member.id} className={`flex items-center gap-4 p-3 rounded-xl border transition-all duration-200 hover:shadow-sm ${
                                        isIncluded 
                                          ? 'border-purple-300 bg-purple-50/50 shadow-sm' 
                                          : 'border-slate-200 bg-white hover:border-slate-300'
                                      }`}>
                                        {/* Professional Avatar */}
                                        <div className={`w-10 h-10 bg-gradient-to-br ${colors[index % colors.length]} rounded-full flex items-center justify-center text-white font-semibold text-sm shadow-sm flex-shrink-0`}>
                                          {member.name?.charAt(0)?.toUpperCase() || 'U'}
                                        </div>
                                        
                                        {/* Name and Status */}
                                        <div className="flex-1 min-w-0">
                                          <p className="font-semibold text-slate-900 text-sm truncate">{member.name}</p>
                                          <p className={`text-xs font-medium ${
                                            isIncluded ? 'text-purple-600' : 'text-slate-500'
                                          }`}>
                                            {isIncluded ? `${percentage}% = $${dollarAmount}` : 'Click to include'}
                                          </p>
                                        </div>
                                        
                                        {/* Inline Percentage Input */}
                                        {isIncluded && (
                                          <div className="flex items-center gap-1">
                                            <input
                                              type="number"
                                              min="0"
                                              max="100"
                                              step="1"
                                              value={participantShares[member.id] || ''}
                                              onChange={(e) => updateParticipantShareValue(member.id, e.target.value)}
                                              className="w-14 px-2 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-400 focus:border-transparent bg-white shadow-sm font-semibold text-center"
                                              placeholder="25"
                                            />
                                            <span className="text-xs font-medium text-slate-500 min-w-0">%</span>
                                          </div>
                                        )}
                                        
                                        {/* Professional Toggle Switch */}
                                        <button
                                          type="button"
                                          onClick={() => toggleCustomParticipant(member.id)}
                                          className={`relative w-12 h-6 rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 ${
                                            isIncluded 
                                              ? 'bg-gradient-to-r from-purple-500 to-purple-600 shadow-sm' 
                                              : 'bg-slate-300 hover:bg-slate-400'
                                          }`}
                                        >
                                          <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 flex items-center justify-center ${
                                            isIncluded ? 'translate-x-6' : 'translate-x-0'
                                          }`}>
                                            {isIncluded && <Settings className="w-3 h-3 text-purple-600" />}
                                          </div>
                                        </button>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                              
                              {/* Enhanced Percentage Validation with Progress Bar */}
                              {Object.keys(customParticipants).some(id => customParticipants[id]) && (
                                <div className="space-y-3">
                                  {/* Progress Bar */}
                                  <div className="p-4 bg-gradient-to-r from-slate-50 to-purple-50 rounded-2xl border border-slate-200">
                                    <div className="flex items-center justify-between mb-2">
                                      <span className="font-semibold text-slate-700">Percentage Progress</span>
                                      <span className={`font-bold ${
                                        Object.values(participantShares).reduce((sum, share) => sum + (parseFloat(share) || 0), 0) === 100
                                          ? 'text-emerald-600' : 'text-purple-600'
                                      }`}>
                                        {Object.values(participantShares).reduce((sum, share) => sum + (parseFloat(share) || 0), 0)}%
                                      </span>
                                    </div>
                                    
                                    <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
                                      <div 
                                        className={`h-full rounded-full transition-all duration-500 ${
                                          Object.values(participantShares).reduce((sum, share) => sum + (parseFloat(share) || 0), 0) === 100
                                            ? 'bg-gradient-to-r from-emerald-400 to-green-500'
                                            : Object.values(participantShares).reduce((sum, share) => sum + (parseFloat(share) || 0), 0) > 100
                                            ? 'bg-gradient-to-r from-red-400 to-rose-500'
                                            : 'bg-gradient-to-r from-purple-400 to-indigo-500'
                                        }`}
                                        style={{ 
                                          width: `${Math.min(Object.values(participantShares).reduce((sum, share) => sum + (parseFloat(share) || 0), 0), 100)}%` 
                                        }}
                                      ></div>
                                    </div>
                                  </div>
                                  
                                  {/* Status Message */}
                                  <div className={`p-4 rounded-2xl border-2 ${
                                    Object.values(participantShares).reduce((sum, share) => sum + (parseFloat(share) || 0), 0) === 100
                                      ? 'border-emerald-200 bg-gradient-to-r from-emerald-50 to-green-50'
                                      : Object.values(participantShares).reduce((sum, share) => sum + (parseFloat(share) || 0), 0) > 100
                                      ? 'border-red-200 bg-gradient-to-r from-red-50 to-rose-50'
                                      : 'border-amber-200 bg-gradient-to-r from-amber-50 to-yellow-50'
                                  }`}>
                                    {Object.values(participantShares).reduce((sum, share) => sum + (parseFloat(share) || 0), 0) === 100 && (
                                      <div className="flex items-center gap-2 text-emerald-600">
                                        <div className="w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center">
                                          <Check className="w-3 h-3 text-white" />
                                        </div>
                                        <span className="text-sm font-semibold">Perfect! Percentages add up to 100%</span>
                                      </div>
                                    )}
                                    
                                    {Object.values(participantShares).reduce((sum, share) => sum + (parseFloat(share) || 0), 0) > 100 && (
                                      <div className="flex items-center gap-2 text-red-600">
                                        <div className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
                                          <span className="text-white text-xs font-bold">!</span>
                                        </div>
                                        <span className="text-sm font-semibold">
                                          Percentages exceed 100% by {Object.values(participantShares).reduce((sum, share) => sum + (parseFloat(share) || 0), 0) - 100}%
                                        </span>
                                      </div>
                                    )}
                                    
                                    {Object.values(participantShares).reduce((sum, share) => sum + (parseFloat(share) || 0), 0) < 100 && Object.values(participantShares).reduce((sum, share) => sum + (parseFloat(share) || 0), 0) > 0 && (
                                      <div className="flex items-center gap-2 text-amber-600">
                                        <div className="w-5 h-5 bg-amber-500 rounded-full flex items-center justify-center">
                                          <span className="text-white text-xs font-bold">⚠</span>
                                        </div>
                                        <span className="text-sm font-semibold">
                                          Need {100 - Object.values(participantShares).reduce((sum, share) => sum + (parseFloat(share) || 0), 0)}% more to reach 100%
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Section 3: Advanced Options - Collapsible */}
                      <div className="pt-4 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
                          className="flex items-center justify-between w-full text-left"
                        >
                          <h3 className="text-base font-semibold text-slate-900">Advanced Options</h3>
                          <svg 
                            className={`w-5 h-5 text-slate-500 transition-transform duration-200 ${
                              showAdvancedOptions ? 'rotate-180' : ''
                            }`} 
                            fill="none" 
                            stroke="currentColor" 
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                        
                        {showAdvancedOptions && (
                          <div className="mt-4 space-y-4 text-sm">
                            {/* Recurring Toggle */}
                            <div className="flex items-center justify-between">
                              <div>
                                <label className="font-medium text-slate-700">Recurring expense</label>
                                <p className="text-slate-500 text-xs">Repeat this expense automatically</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setIsRecurring(!isRecurring)}
                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                  isRecurring ? 'bg-blue-500' : 'bg-slate-300'
                                }`}
                              >
                                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                  isRecurring ? 'translate-x-6' : 'translate-x-1'
                                }`} />
                              </button>
                            </div>

                            {/* Notes */}
                            <div>
                              <label className="block font-medium text-slate-700 mb-2">Notes</label>
                              <textarea
                                value={newExpense.notes}
                                onChange={(e) => setNewExpense(prev => ({ ...prev, notes: e.target.value }))}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-400 placeholder-slate-500 resize-none text-sm"
                                placeholder="Add any additional details..."
                                rows={3}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* Action Buttons */}
                <div className="flex gap-3 pt-6 border-t border-slate-100">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddExpense(false);
                        resetExpenseForm();
                      }}
                      className="px-4 py-2.5 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors font-medium text-sm border border-slate-200"
                    >
                      Cancel
                    </button>
                    {!quickAddMode && (
                      <button
                        type="button"
                        className="px-4 py-2.5 text-slate-600 bg-white hover:bg-slate-50 rounded-xl transition-colors font-medium text-sm border border-slate-200"
                      >
                        Save Draft
                      </button>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={!newExpense.description.trim() || !newExpense.amount || newExpense.participants.length === 0 || (quickAddMode && !payerId)}
                    className={`flex-1 px-6 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-200 ${
                      !newExpense.description.trim() || !newExpense.amount || newExpense.participants.length === 0 || (quickAddMode && !payerId)
                        ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                        : 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-lg hover:shadow-xl transform hover:scale-105'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    Add Expense
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}


        {/* Compact Professional Settle Up Modal */}
        {showSettleUp && (
          <>
            {/* Light Background Blur */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-white/40 backdrop-blur-md z-40"
              onClick={() => {
                setShowSettleUp(false);
                setSettlement({ to_user_id: '', amount: '', payment_method: 'UPI' });
              }}
            />
            
            {/* Top Right Compact Modal */}
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.96 }}
              transition={{ type: "spring", damping: 30, stiffness: 400 }}
              className="fixed right-6 top-6 w-[380px] bg-white/95 backdrop-blur-xl rounded-3xl shadow-[0_20px_40px_rgba(0,0,0,0.08)] border border-slate-200/50 z-50 overflow-hidden"
            >
              {/* Compact Header */}
              <div className="px-6 py-4 border-b border-slate-100/60">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Settle Up</h2>
                    <p className="text-xs text-slate-500 mt-0.5">Send money to members</p>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.1, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => {
                      setShowSettleUp(false);
                      setSettlement({ to_user_id: '', amount: '', payment_method: 'UPI' });
                    }}
                    className="w-7 h-7 bg-slate-100 hover:bg-slate-200 rounded-xl flex items-center justify-center transition-all duration-200"
                  >
                    <svg className="w-3.5 h-3.5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </motion.button>
                </div>
              </div>

              <form onSubmit={handleSettleUp} className="p-6 space-y-5">
                {/* Pill-Style Member Avatars */}
                <div>
                  <label className="text-sm font-semibold text-slate-700 mb-3 block">Send to</label>
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
                    {members.map((member, index) => {
                      const colors = ['bg-blue-500', 'bg-purple-500', 'bg-emerald-500', 'bg-orange-500', 'bg-pink-500'];
                      const isSelected = settlement.to_user_id === member.id.toString();
                      
                      return (
                        <motion.button
                          key={member.id}
                          whileHover={{ scale: 1.05, boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}
                          whileTap={{ scale: 0.95 }}
                          type="button"
                          onClick={() => setSettlement(prev => ({ ...prev, to_user_id: member.id.toString() }))}
                          className={`flex-shrink-0 flex items-center gap-2 px-3 py-2 rounded-full border transition-all duration-200 ${
                            isSelected 
                              ? 'border-green-400 bg-green-50 shadow-md shadow-green-500/20' 
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                          }`}
                        >
                          <div className={`w-8 h-8 ${colors[index % colors.length]} rounded-full flex items-center justify-center text-white font-semibold text-xs`}>
                            {member.name[0]}
                          </div>
                          <span className="text-sm font-medium text-slate-800 whitespace-nowrap">{member.name}</span>
                          {isSelected && (
                            <motion.div
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center ml-1"
                            >
                              <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            </motion.div>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t border-slate-100"></div>

                {/* Seamless Pill-Shaped Amount Input */}
                <div>
                  <label className="text-sm font-semibold text-slate-700 mb-3 block">Amount</label>
                  <div className="relative">
                    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm hover:shadow-md focus-within:shadow-lg focus-within:border-green-400 transition-all duration-200 overflow-hidden">
                      <div className="flex items-center h-12">
                        {/* Amount Input */}
                        <motion.input
                          type="number"
                          step="0.01"
                          value={settlement.amount}
                          onChange={(e) => setSettlement(prev => ({ ...prev, amount: e.target.value }))}
                          className="flex-1 h-full pl-4 pr-3 bg-transparent border-none outline-none text-xl font-semibold text-slate-900 placeholder-slate-400"
                          placeholder="0.00"
                          required
                          animate={{ scale: settlement.amount ? 1.005 : 1 }}
                          transition={{ duration: 0.2 }}
                        />
                        
                        {/* Subtle Vertical Divider */}
                        <div className="w-px h-7 bg-slate-200"></div>
                        
                        {/* USD Currency Display */}
                        <div className="flex items-center gap-1.5 px-4 h-12 text-sm font-semibold text-slate-700">
                          <span className="text-sm">🇺🇸</span>
                          <span className="text-sm">USD</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t border-slate-100"></div>

                {/* Compact Payment Method Icons */}
                <div>
                  <label className="text-sm font-semibold text-slate-700 mb-3 block">Payment method</label>
                  <div className="flex gap-2">
                    {[
                      { name: 'UPI', icon: (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                      )},
                      { name: 'Cash', icon: (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                      )},
                      { name: 'Card', icon: (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                        </svg>
                      )}
                    ].map((method, index) => {
                      const isSelected = selectedPaymentMethod === index;
                      
                      return (
                        <motion.button
                          key={method.name}
                          whileHover={{ scale: 1.05, y: -1, boxShadow: "0 8px 16px rgba(0,0,0,0.1)" }}
                          whileTap={{ scale: 0.95 }}
                          type="button"
                          onClick={() => {
                            setSelectedPaymentMethod(index);
                            setSettlement(prev => ({ ...prev, payment_method: method.name }));
                          }}
                          className={`flex-1 p-3 rounded-xl border transition-all duration-200 text-center ${
                            isSelected 
                              ? 'border-green-400 bg-green-50 shadow-md shadow-green-500/20' 
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                          }`}
                        >
                          <div className={`flex justify-center mb-1 transition-colors duration-200 ${
                            isSelected ? 'text-green-600' : 'text-slate-600'
                          }`}>
                            {method.icon}
                          </div>
                          <div className="text-xs font-semibold text-slate-700">{method.name}</div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t border-slate-100"></div>

                {/* Inline Action Buttons */}
                <div className="flex gap-3">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={() => {
                      setShowSettleUp(false);
                      setSettlement({ to_user_id: '', amount: '', payment_method: 'UPI' });
                    }}
                    className="flex-1 px-4 py-2.5 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all duration-200 font-medium text-sm border border-slate-200"
                  >
                    Cancel
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02, boxShadow: "0 8px 20px rgba(34, 197, 94, 0.3)" }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={!settlement.to_user_id || !settlement.amount}
                    className={`flex-1 px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-200 ${
                      !settlement.to_user_id || !settlement.amount
                        ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                        : 'bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-lg shadow-green-500/25 hover:shadow-xl'
                    }`}
                  >
                    <motion.svg 
                      className="w-4 h-4" 
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                      animate={settlement.to_user_id && settlement.amount ? { scale: [1, 1.1, 1] } : {}}
                      transition={{ duration: 0.3, repeat: settlement.to_user_id && settlement.amount ? Infinity : 0, repeatDelay: 1.5 }}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </motion.svg>
                    Pay Now
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </>
        )}

        {/* Expense Details Modal */}
        {selectedExpense && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-slate-900">{selectedExpense.description}</h3>
                <button
                  onClick={() => setSelectedExpense(null)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  ✕
                </button>
              </div>
              
              <div className="space-y-6">
                {/* Expense Details */}
                <div className="bg-slate-50 rounded-xl p-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-slate-600">Amount</p>
                      <p className="font-bold text-lg">${parseFloat(selectedExpense.amount_total).toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-slate-600">Category</p>
                      <div className="flex items-center gap-2">
                        {React.createElement(categoryIcons[selectedExpense.category] || Calculator, { className: "w-4 h-4" })}
                        <span className="font-medium capitalize">{selectedExpense.category}</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-slate-600">Paid by</p>
                      <p className="font-medium">{selectedExpense.payer_name}</p>
                    </div>
                    <div>
                      <p className="text-slate-600">Date</p>
                      <p className="font-medium">{new Date(selectedExpense.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>

                {/* Comments Section */}
                <div>
                  <h4 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                    <MessageCircle className="w-4 h-4" />
                    Comments
                  </h4>
                  <div className="space-y-3 mb-4">
                    {(comments[selectedExpense.id] || []).map((comment) => (
                      <div key={comment.id} className="bg-slate-50 rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-slate-900">{comment.user_name}</span>
                          <span className="text-xs text-slate-500">
                            {new Date(comment.created_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-slate-700">{comment.content}</p>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Add a comment..."
                      className="flex-1 px-3 py-2 bg-white text-slate-900 placeholder-slate-500 
           border border-slate-300 rounded-lg shadow-sm
           focus:outline-none focus:ring-2 focus:ring-blue-500
           dark:bg-white dark:text-slate-900 dark:placeholder-slate-500"

                      onKeyPress={(e) => e.key === 'Enter' && handleAddComment(selectedExpense.id)}
                    />
                    <button
                      onClick={() => handleAddComment(selectedExpense.id)}
                      className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                    >
                      Send
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Floating Quick Add Button - Enhanced */}
        <div className="fixed bottom-6 right-6 z-40">
          <button
            onClick={() => {
              setQuickAddMode(true);
              setShowAddExpense(true);
            }}
            className="relative w-16 h-16 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-full shadow-2xl hover:shadow-3xl transition-all duration-300 flex items-center justify-center hover:scale-110 group animate-pulse hover:animate-none"
          >
            {/* Ripple Effect */}
            <div className="absolute inset-0 rounded-full bg-blue-400 animate-ping opacity-20"></div>
            <div className="absolute inset-0 rounded-full bg-blue-400 animate-ping opacity-20" style={{animationDelay: '150ms'}}></div>
            
            <Plus className="w-8 h-8 group-hover:rotate-90 transition-transform duration-300 relative z-10" />
            
            {/* Enhanced Tooltip */}
            <div className="absolute -top-16 right-0 bg-gradient-to-r from-slate-800 to-slate-900 text-white px-4 py-2 rounded-xl text-sm opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap shadow-xl border border-white/10">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4" />
                <span className="font-medium">Quick Add Expense</span>
              </div>
              <div className="text-xs text-slate-300 mt-1">AI-powered smart input</div>
              {/* Tooltip Arrow */}
              <div className="absolute top-full right-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-slate-800"></div>
            </div>
          </button>
          
          {/* Achievement Badge */}
          <div className="absolute -top-2 -left-2 w-6 h-6 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center text-white text-xs font-bold animate-bounce">
            <Star className="w-3 h-3" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default Expenses;