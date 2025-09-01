import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { Calendar, Clock, Save, Plus, X, Copy, Star, Trash2, ChevronDown } from 'lucide-react';
import { ErrorState, SkeletonLoader } from '../components/ErrorBoundary';
import api from '../api/api';

const AvailabilityEditor = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [availability, setAvailability] = useState({});
  const [showAddModal, setShowAddModal] = useState(false);
  const [newSlot, setNewSlot] = useState({ day: 0, startTime: '09:00', endTime: '17:00', type: 'hard', applyTo: 'single' });
  const [selectedDays, setSelectedDays] = useState([]);
  const [showClearMenu, setShowClearMenu] = useState(false);
  const [showClearAllModal, setShowClearAllModal] = useState(false);
  const [clearing, setClearing] = useState(false);

  const daysOfWeek = [
    { key: 0, label: 'Sunday', short: 'Sun' },
    { key: 1, label: 'Monday', short: 'Mon' },
    { key: 2, label: 'Tuesday', short: 'Tue' },
    { key: 3, label: 'Wednesday', short: 'Wed' },
    { key: 4, label: 'Thursday', short: 'Thu' },
    { key: 5, label: 'Friday', short: 'Fri' },
    { key: 6, label: 'Saturday', short: 'Sat' }
  ];

  const timeSlots = Array.from({ length: 24 }, (_, i) => `${i.toString().padStart(2, '0')}:00`);

  useEffect(() => {
    loadAvailability();
  }, []);

  const loadAvailability = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get('/availability');
      
      if (response.data && response.data.success) {
        const availByDay = {};
        (response.data.data || []).forEach(slot => {
          if (!availByDay[slot.day_of_week]) {
            availByDay[slot.day_of_week] = [];
          }
          availByDay[slot.day_of_week].push({
            startTime: slot.start_time,
            endTime: slot.end_time,
            type: slot.type || 'hard'
          });
        });
        setAvailability(availByDay);
      } else {
        setAvailability({});
      }
    } catch (error) {
      console.error('Error loading availability:', error);
      setAvailability({});
      if (error.response?.status !== 404) {
        setError('Failed to load availability');
      }
    } finally {
      setLoading(false);
    }
  };

  const addTimeSlot = (dayOfWeek, slot = null) => {
    const timeSlot = slot || { startTime: '09:00', endTime: '17:00', type: 'hard' };
    setAvailability(prev => ({
      ...prev,
      [dayOfWeek]: [...(prev[dayOfWeek] || []), timeSlot]
    }));
  };

  const addPreset = (preset) => {
    switch (preset) {
      case 'weekdays':
        for (let day = 1; day <= 5; day++) {
          addTimeSlot(day, { startTime: '18:00', endTime: '21:00', type: 'hard' });
        }
        break;
      case 'weekends':
        addTimeSlot(0, { startTime: '10:00', endTime: '14:00', type: 'hard' });
        addTimeSlot(6, { startTime: '10:00', endTime: '14:00', type: 'hard' });
        break;
      case 'copyMonday':
        const mondaySlots = availability[1] || [];
        for (let day = 2; day <= 6; day++) {
          mondaySlots.forEach(slot => addTimeSlot(day, { ...slot }));
        }
        break;
    }
  };

  const formatTime = (time) => {
    const [hour, minute] = time.split(':');
    const h = parseInt(hour);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const displayHour = h === 0 ? 12 : h > 12 ? h - 12 : h;
    return `${displayHour}:${minute || '00'} ${ampm}`;
  };

  const getTotalHours = () => {
    let total = 0;
    Object.values(availability).forEach(daySlots => {
      daySlots.forEach(slot => {
        const start = new Date(`2000-01-01T${slot.startTime}`);
        const end = new Date(`2000-01-01T${slot.endTime}`);
        total += (end - start) / (1000 * 60 * 60);
      });
    });
    return total;
  };

  const removeTimeSlot = (dayOfWeek, index) => {
    setAvailability(prev => ({
      ...prev,
      [dayOfWeek]: prev[dayOfWeek].filter((_, i) => i !== index)
    }));
  };

  const saveAvailability = async () => {
    try {
      setSaving(true);
      setError(null);
      
      const slots = [];
      Object.entries(availability).forEach(([dayOfWeek, daySlots]) => {
        daySlots.forEach(slot => {
          slots.push({
            dayOfWeek: parseInt(dayOfWeek),
            startTime: slot.startTime,
            endTime: slot.endTime,
            type: slot.type || 'hard'
          });
        });
      });
      
      const response = await api.post('/availability', { slots });
      
      if (response.data && response.data.success) {
        const toast = document.createElement('div');
        toast.className = 'fixed top-6 right-6 bg-green-500 text-white px-6 py-3 rounded-xl shadow-lg z-50 flex items-center gap-2';
        toast.innerHTML = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path></svg>Availability updated successfully!';
        document.body.appendChild(toast);
        setTimeout(() => {
          if (document.body.contains(toast)) {
            document.body.removeChild(toast);
          }
        }, 3000);
      } else {
        throw new Error('Save was not successful');
      }
    } catch (error) {
      console.error('Error saving availability:', error);
      const errorToast = document.createElement('div');
      errorToast.className = 'fixed top-6 right-6 bg-red-500 text-white px-6 py-3 rounded-xl shadow-lg z-50 flex items-center gap-2';
      errorToast.innerHTML = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"></path></svg>Failed to save availability';
      document.body.appendChild(errorToast);
      setTimeout(() => {
        if (document.body.contains(errorToast)) {
          document.body.removeChild(errorToast);
        }
      }, 3000);
    } finally {
      setSaving(false);
    }
  };

  const addSlotToDays = (slot, applyTo, selectedDays) => {
    let targetDays = [];
    
    switch (applyTo) {
      case 'single':
        targetDays = [slot.day];
        break;
      case 'weekdays':
        targetDays = [1, 2, 3, 4, 5];
        break;
      case 'weekends':
        targetDays = [0, 6];
        break;
      case 'everyday':
        targetDays = [0, 1, 2, 3, 4, 5, 6];
        break;
      case 'custom':
        targetDays = selectedDays;
        break;
    }
    
    targetDays.forEach(dayKey => {
      addTimeSlot(dayKey, { startTime: slot.startTime, endTime: slot.endTime, type: slot.type });
    });
  };

  const clearDay = async (dayOfWeek) => {
    if (!availability[dayOfWeek] || availability[dayOfWeek].length === 0) return;
    
    const dayName = daysOfWeek.find(d => d.key === dayOfWeek)?.label;
    const previousSlots = availability[dayOfWeek];
    
    try {
      setClearing(true);
      // Optimistic update
      setAvailability(prev => {
        const newAvail = { ...prev };
        delete newAvail[dayOfWeek];
        return newAvail;
      });
      
      // Send updated availability without this day
      const slots = [];
      Object.entries(availability).forEach(([day, daySlots]) => {
        if (parseInt(day) !== dayOfWeek) {
          daySlots.forEach(slot => {
            slots.push({
              dayOfWeek: parseInt(day),
              startTime: slot.startTime,
              endTime: slot.endTime,
              type: slot.type
            });
          });
        }
      });
      
      await api.post('/availability', { slots });
      alert(`✅ ${dayName} cleared`);
    } catch (error) {
      // Revert on error
      setAvailability(prev => ({ ...prev, [dayOfWeek]: previousSlots }));
      alert(`Couldn't clear ${dayName}. Try again.`);
    } finally {
      setClearing(false);
      setShowClearMenu(false);
    }
  };

  const clearAll = async () => {
    const previousAvailability = { ...availability };
    
    try {
      setClearing(true);
      // Optimistic update
      setAvailability({});
      
      await api.post('/availability', { slots: [] });
      alert('✅ All availability cleared');
    } catch (error) {
      // Revert on error
      setAvailability(previousAvailability);
      alert('Couldn\'t clear all. Try again.');
    } finally {
      setClearing(false);
      setShowClearAllModal(false);
    }
  };

  const ProgressRing = ({ hours, maxHours = 20 }) => {
    const percentage = Math.min((hours / maxHours) * 100, 100);
    const circumference = 2 * Math.PI * 45;
    const strokeDasharray = `${(percentage / 100) * circumference} ${circumference}`;
    
    return (
      <div className="relative w-24 h-24">
        <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="45" stroke="#e5e7eb" strokeWidth="8" fill="none" />
          <circle 
            cx="50" cy="50" r="45" 
            stroke="url(#gradient)" 
            strokeWidth="8" 
            fill="none"
            strokeDasharray={strokeDasharray}
            strokeLinecap="round"
            className="transition-all duration-500"
          />
          <defs>
            <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#8b5cf6" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <div className="text-lg font-bold text-slate-900">{hours.toFixed(0)}h</div>
            <div className="text-xs text-slate-500">/{maxHours}h</div>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        <div className="max-w-6xl mx-auto">
          <SkeletonLoader count={7} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        <div className="max-w-6xl mx-auto">
          <ErrorState title="Unable to load availability" message={error} onRetry={loadAvailability} />
        </div>
      </div>
    );
  }

  const totalHours = getTotalHours();
  const hasAnySlots = Object.keys(availability).length > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold text-slate-900 mb-2">My Availability</h1>
          <p className="text-slate-600 text-lg">Set when you're available so tasks can be distributed fairly.</p>
        </motion.div>

        {/* Quick Presets */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-2 rounded-full font-medium transition-all duration-200 hover:shadow-lg flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Slot
            </button>
            <button
              onClick={() => addPreset('weekdays')}
              className="bg-white/80 backdrop-blur-sm border border-slate-200 text-slate-700 px-4 py-2 rounded-full font-medium hover:bg-white hover:shadow-md transition-all duration-200"
            >
              Weekday Evenings
            </button>
            <button
              onClick={() => addPreset('weekends')}
              className="bg-white/80 backdrop-blur-sm border border-slate-200 text-slate-700 px-4 py-2 rounded-full font-medium hover:bg-white hover:shadow-md transition-all duration-200"
            >
              Weekend Mornings
            </button>
            <button
              onClick={() => addPreset('copyMonday')}
              className="bg-white/80 backdrop-blur-sm border border-slate-200 text-slate-700 px-4 py-2 rounded-full font-medium hover:bg-white hover:shadow-md transition-all duration-200 flex items-center gap-2"
            >
              <Copy className="w-4 h-4" />
              Copy Monday
            </button>
          </div>
        </motion.div>

        {!hasAnySlots ? (
          /* Empty State */
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-20"
          >
            <div className="w-32 h-32 bg-gradient-to-br from-blue-100 to-purple-100 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <Calendar className="w-16 h-16 text-blue-500" />
            </div>
            <h3 className="text-2xl font-bold text-slate-800 mb-2">Add your first slot ⏰</h3>
            <p className="text-slate-600 mb-6 max-w-md mx-auto">
              Start by adding when you're available. This helps distribute tasks fairly across your team.
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-8 py-4 rounded-xl font-medium hover:shadow-lg transition-all duration-200 flex items-center gap-2 mx-auto"
            >
              <Plus className="w-5 h-5" />
              Add Your First Slot
            </button>
          </motion.div>
        ) : (
          /* Weekly Grid */
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Days Grid */}
            <div className="lg:col-span-3">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200/50"
              >
                <div className="space-y-4">
                  {daysOfWeek.map((day) => {
                    const daySlots = availability[day.key] || [];
                    const isToday = day.key === new Date().getDay();
                    
                    return (
                      <div key={day.key} className={`rounded-2xl border transition-all duration-200 ${
                        isToday ? 'bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200' : 'bg-slate-50/50 border-slate-200'
                      }`}>
                        <div className="p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <h3 className={`font-semibold text-lg ${isToday ? 'text-blue-900' : 'text-slate-900'}`}>
                                {day.label}
                                {isToday && <span className="text-blue-500 text-sm ml-2">(Today)</span>}
                              </h3>
                              <span className="text-sm text-slate-500">
                                {daySlots.length} slot{daySlots.length !== 1 ? 's' : ''}
                              </span>
                            </div>
                            <button
                              onClick={() => {
                                setNewSlot({ ...newSlot, day: day.key });
                                setShowAddModal(true);
                              }}
                              className="text-blue-600 hover:text-blue-700 p-2 hover:bg-blue-50 rounded-lg transition-colors"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                          
                          <div className="flex flex-wrap gap-2">
                            {daySlots.map((slot, index) => (
                              <motion.div
                                key={index}
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.8 }}
                                className={`group relative inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 hover:shadow-md ${
                                  slot.type === 'prefer' 
                                    ? 'bg-gradient-to-r from-green-400 to-emerald-500 text-white border-2 border-green-300' 
                                    : 'bg-blue-500 text-white'
                                }`}
                              >
                                {slot.type === 'prefer' && <Star className="w-3 h-3 fill-current" />}
                                <span>{formatTime(slot.startTime)} – {formatTime(slot.endTime)}</span>
                                <button
                                  onClick={() => removeTimeSlot(day.key, index)}
                                  className="opacity-0 group-hover:opacity-100 ml-1 hover:bg-white/20 rounded-full p-1 transition-all duration-200"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </motion.div>
                            ))}
                            {daySlots.length === 0 && (
                              <div className="text-slate-400 text-sm py-2">No availability set</div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            </div>

            {/* Summary Sidebar */}
            <div className="lg:col-span-1">
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200/50 sticky top-6"
              >
                <h3 className="text-lg font-semibold text-slate-900 mb-6">Weekly Summary</h3>
                
                <div className="flex justify-center mb-6">
                  <ProgressRing hours={totalHours} />
                </div>
                
                <div className="text-center mb-6">
                  <p className="text-slate-600 text-sm">
                    You're available <span className="font-bold text-blue-600">{totalHours.toFixed(1)} hours</span> this week
                  </p>
                  <p className={`text-xs mt-1 font-medium ${
                    totalHours >= 12 ? 'text-green-600' : 
                    totalHours >= 6 ? 'text-yellow-600' : 'text-red-600'
                  }`}>
                    {totalHours >= 12 ? '✅ Balanced contribution' : 
                     totalHours >= 6 ? '⚠️ Moderate availability — may affect fairness' : '⚠️ Low contribution — may affect fairness'}
                  </p>
                </div>

                <div className="space-y-3 mb-6">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Days with slots:</span>
                    <span className="font-medium">{Object.keys(availability).length}/7</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Total slots:</span>
                    <span className="font-medium">{Object.values(availability).flat().length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Preferred slots:</span>
                    <span className="font-medium text-green-600">
                      {Object.values(availability).flat().filter(s => s.type === 'prefer').length}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="border-t border-slate-200 pt-4">
                  <div className="flex flex-col sm:flex-row justify-end gap-2">
                    {/* Clear Button with Dropdown */}
                    {hasAnySlots && (
                      <div className="relative order-2 sm:order-1">
                        <button
                          onClick={() => setShowClearMenu(!showClearMenu)}
                          disabled={saving || clearing}
                          className="border border-slate-300 text-slate-700 px-3 py-2 rounded-md text-sm font-medium hover:border-red-300 hover:bg-red-50 hover:text-red-700 transition-all duration-200 disabled:opacity-50 flex items-center gap-2"
                        >
                          <Trash2 className="w-3 h-3" />
                          Clear
                          <ChevronDown className="w-3 h-3" />
                        </button>
                        
                        <AnimatePresence>
                          {showClearMenu && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95, y: -10 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95, y: -10 }}
                              className="absolute bottom-full left-0 mb-2 w-48 bg-white rounded-xl shadow-lg border border-slate-200 py-2 z-50"
                            >
                              {daysOfWeek.map((day) => {
                                const hasSlots = availability[day.key] && availability[day.key].length > 0;
                                return (
                                  <button
                                    key={day.key}
                                    onClick={() => clearDay(day.key)}
                                    disabled={!hasSlots || clearing}
                                    className={`w-full text-left px-4 py-2 text-sm transition-colors ${
                                      hasSlots 
                                        ? 'text-slate-700 hover:bg-slate-50' 
                                        : 'text-slate-400 cursor-not-allowed'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2">
                                      <Trash2 className="w-3 h-3" />
                                      {day.label}
                                    </div>
                                  </button>
                                );
                              })}
                              <div className="border-t border-slate-200 my-2" />
                              <button
                                onClick={() => {
                                  setShowClearMenu(false);
                                  setShowClearAllModal(true);
                                }}
                                disabled={clearing}
                                className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                              >
                                <div className="flex items-center gap-2">
                                  <Trash2 className="w-3 h-3" />
                                  Clear all
                                </div>
                              </button>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                    
                    {/* Save Button */}
                    <motion.button
                      onClick={saveAvailability}
                      disabled={saving || clearing || !hasAnySlots}
                      className={`px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 flex items-center gap-2 order-1 sm:order-2 ${
                        hasAnySlots && !saving && !clearing
                          ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:shadow-lg hover:shadow-blue-500/25'
                          : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                      }`}
                      whileHover={hasAnySlots && !saving && !clearing ? { scale: 1.02 } : {}}
                      whileTap={hasAnySlots && !saving && !clearing ? { scale: 0.98 } : {}}
                    >
                      <Save className="w-3 h-3" />
                      {saving ? 'Saving...' : 'Save'}
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        )}

        {/* Add Slot Modal */}
        <AnimatePresence>
          {showAddModal && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl"
              >
                <h3 className="text-2xl font-bold text-slate-900 mb-6">Add Time Slot</h3>
                
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-3">Day</label>
                    <div className="relative">
                      <select
                        value={newSlot.day}
                        onChange={(e) => setNewSlot(prev => ({ ...prev, day: parseInt(e.target.value) }))}
                        className="w-full p-4 pr-12 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-lg bg-white appearance-none cursor-pointer hover:border-slate-400 transition-colors"
                      >
                        {daysOfWeek.map(day => (
                          <option key={day.key} value={day.key}>{day.label}</option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-3">Start Time</label>
                      <div className="relative">
                        <select
                          value={newSlot.startTime}
                          onChange={(e) => setNewSlot(prev => ({ ...prev, startTime: e.target.value }))}
                          className="w-full p-4 pr-12 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white appearance-none cursor-pointer hover:border-slate-400 transition-colors"
                        >
                          {timeSlots.map(time => (
                            <option key={time} value={time}>{formatTime(time)}</option>
                          ))}
                        </select>
                        <Clock className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-3">End Time</label>
                      <div className="relative">
                        <select
                          value={newSlot.endTime}
                          onChange={(e) => setNewSlot(prev => ({ ...prev, endTime: e.target.value }))}
                          className="w-full p-4 pr-12 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white appearance-none cursor-pointer hover:border-slate-400 transition-colors"
                        >
                          {timeSlots.map(time => (
                            <option key={time} value={time}>{formatTime(time)}</option>
                          ))}
                        </select>
                        <Clock className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-3">Apply this slot to</label>
                    <div className="relative mb-4">
                      <select
                        value={newSlot.applyTo}
                        onChange={(e) => {
                          setNewSlot(prev => ({ ...prev, applyTo: e.target.value }));
                          if (e.target.value === 'custom') {
                            setSelectedDays([newSlot.day]);
                          }
                        }}
                        className="w-full p-4 pr-12 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white appearance-none cursor-pointer hover:border-slate-400 transition-colors"
                      >
                        <option value="single">Only this day</option>
                        <option value="weekdays">All weekdays (Mon–Fri)</option>
                        <option value="weekends">All weekends (Sat–Sun)</option>
                        <option value="everyday">Every day (Mon–Sun)</option>
                        <option value="custom">Custom selection</option>
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                    </div>
                    
                    {newSlot.applyTo === 'custom' && (
                      <div className="grid grid-cols-2 gap-2 mb-4">
                        {daysOfWeek.map(day => (
                          <label key={day.key} className="flex items-center gap-2 p-2 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedDays.includes(day.key)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedDays(prev => [...prev, day.key]);
                                } else {
                                  setSelectedDays(prev => prev.filter(d => d !== day.key));
                                }
                              }}
                              className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="text-sm text-slate-700">{day.short}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  <div>
                    <label className="flex items-center gap-3 p-4 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newSlot.type === 'prefer'}
                        onChange={(e) => setNewSlot(prev => ({ ...prev, type: e.target.checked ? 'prefer' : 'hard' }))}
                        className="w-5 h-5 rounded border-slate-300 text-green-600 focus:ring-green-500"
                      />
                      <div>
                        <span className="font-medium text-slate-900">Mark as preferred time</span>
                        <p className="text-sm text-slate-500">You'd prefer to work during this time</p>
                      </div>
                    </label>
                  </div>
                </div>
                
                <div className="flex gap-3 mt-8">
                  <button
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 px-6 py-4 border border-slate-300 rounded-xl hover:bg-slate-50 font-medium transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      addSlotToDays(newSlot, newSlot.applyTo, selectedDays);
                      setShowAddModal(false);
                      setNewSlot({ day: 0, startTime: '09:00', endTime: '17:00', type: 'hard', applyTo: 'single' });
                      setSelectedDays([]);
                    }}
                    className="flex-1 px-6 py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl hover:shadow-lg font-medium transition-all duration-200"
                  >
                    Add Slot
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Clear All Confirmation Modal */}
        <AnimatePresence>
          {showClearAllModal && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl"
              >
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Trash2 className="w-8 h-8 text-red-600" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-2">Clear all availability?</h3>
                  <p className="text-slate-600">
                    This will remove every time slot for this week. You can't auto-assign tasks without availability.
                  </p>
                </div>
                
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowClearAllModal(false)}
                    className="flex-1 px-6 py-4 border border-slate-300 rounded-xl hover:bg-slate-50 font-medium transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={clearAll}
                    disabled={clearing}
                    className="flex-1 px-6 py-4 bg-red-600 text-white rounded-xl hover:bg-red-700 font-medium transition-all duration-200 disabled:opacity-50"
                  >
                    {clearing ? 'Clearing...' : 'Clear all'}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default AvailabilityEditor;