import React, { useState, useEffect } from 'react';
import { X, Clock, Plus, Copy, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const HOURS = Array.from({ length: 24 }, (_, i) => `${i.toString().padStart(2, '0')}:00`);

const AvailabilitySidebar = ({ isOpen, onClose, onSave }) => {
  const [timezone, setTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [slots, setSlots] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [dragStart, setDragStart] = useState(null);
  const [manualSlot, setManualSlot] = useState({ day: 0, startTime: '18:00', endTime: '21:00' });

  useEffect(() => {
    if (isOpen) {
      fetchAvailability();
    }
  }, [isOpen]);

  const fetchAvailability = async () => {
    try {
      const response = await fetch('/api/availability', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await response.json();
      if (data.success) {
        setSlots(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch availability:', error);
    }
  };

  const saveAvailability = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/availability', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ slots })
      });
      const data = await response.json();
      if (data.success) {
        onSave?.();
        onClose();
      }
    } catch (error) {
      console.error('Failed to save availability:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const addSlot = (dayOfWeek, startTime, endTime) => {
    const newSlot = {
      dayOfWeek,
      startTime,
      endTime,
      type: 'hard'
    };
    setSlots([...slots, newSlot]);
  };

  const removeSlot = (index) => {
    setSlots(slots.filter((_, i) => i !== index));
  };

  const addManualSlot = () => {
    addSlot(manualSlot.day, manualSlot.startTime, manualSlot.endTime);
  };

  const addPreset = (preset) => {
    const newSlots = [];
    switch (preset) {
      case 'weekdays':
        for (let day = 0; day < 5; day++) {
          newSlots.push({ dayOfWeek: day, startTime: '18:00', endTime: '21:00', type: 'hard' });
        }
        break;
      case 'weekends':
        newSlots.push({ dayOfWeek: 5, startTime: '10:00', endTime: '14:00', type: 'hard' });
        newSlots.push({ dayOfWeek: 6, startTime: '10:00', endTime: '14:00', type: 'hard' });
        break;
    }
    setSlots([...slots, ...newSlots]);
  };

  const copyMondayToAll = () => {
    const mondaySlots = slots.filter(slot => slot.dayOfWeek === 0);
    const newSlots = [];
    for (let day = 1; day < 7; day++) {
      mondaySlots.forEach(slot => {
        newSlots.push({ ...slot, dayOfWeek: day });
      });
    }
    setSlots([...slots.filter(slot => slot.dayOfWeek === 0), ...newSlots]);
  };

  const clearAll = () => setSlots([]);

  const totalHours = slots.reduce((total, slot) => {
    const start = new Date(`2000-01-01T${slot.startTime}`);
    const end = new Date(`2000-01-01T${slot.endTime}`);
    return total + (end - start) / (1000 * 60 * 60);
  }, 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="fixed right-0 top-0 h-full w-full max-w-2xl bg-white shadow-2xl z-50 overflow-y-auto"
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">Set Your Availability</h2>
                <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Timezone */}
              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">Timezone</label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full p-3 border rounded-lg"
                >
                  <option value={timezone}>{timezone}</option>
                </select>
              </div>

              {/* Presets */}
              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">Quick Presets</label>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => addPreset('weekdays')}
                    className="px-3 py-2 bg-blue-100 text-blue-700 rounded-lg text-sm hover:bg-blue-200"
                  >
                    Weekdays 6-9 PM
                  </button>
                  <button
                    onClick={() => addPreset('weekends')}
                    className="px-3 py-2 bg-green-100 text-green-700 rounded-lg text-sm hover:bg-green-200"
                  >
                    Weekends 10 AM-2 PM
                  </button>
                  <button
                    onClick={copyMondayToAll}
                    className="px-3 py-2 bg-purple-100 text-purple-700 rounded-lg text-sm hover:bg-purple-200"
                  >
                    <Copy className="w-4 h-4 inline mr-1" />
                    Copy Mon → All
                  </button>
                  <button
                    onClick={clearAll}
                    className="px-3 py-2 bg-red-100 text-red-700 rounded-lg text-sm hover:bg-red-200"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              {/* Manual Add */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <label className="block text-sm font-medium mb-2">Add Time Block</label>
                <div className="grid grid-cols-4 gap-2">
                  <select
                    value={manualSlot.day}
                    onChange={(e) => setManualSlot({ ...manualSlot, day: parseInt(e.target.value) })}
                    className="p-2 border rounded"
                  >
                    {DAYS.map((day, index) => (
                      <option key={day} value={index}>{day}</option>
                    ))}
                  </select>
                  <input
                    type="time"
                    value={manualSlot.startTime}
                    onChange={(e) => setManualSlot({ ...manualSlot, startTime: e.target.value })}
                    className="p-2 border rounded"
                  />
                  <input
                    type="time"
                    value={manualSlot.endTime}
                    onChange={(e) => setManualSlot({ ...manualSlot, endTime: e.target.value })}
                    className="p-2 border rounded"
                  />
                  <button
                    onClick={addManualSlot}
                    className="px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Current Slots */}
              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">Current Availability</label>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {slots.map((slot, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                      <div>
                        <span className="font-medium">{DAYS[slot.dayOfWeek]}</span>
                        <span className="ml-2 text-gray-600">{slot.startTime} - {slot.endTime}</span>
                      </div>
                      <button
                        onClick={() => removeSlot(index)}
                        className="p-1 text-red-600 hover:bg-red-100 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {slots.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      No availability set
                    </div>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="border-t pt-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="text-sm text-gray-600">
                    Total: {totalHours.toFixed(1)} hours/week • {timezone}
                  </div>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={onClose}
                    className="flex-1 px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveAvailability}
                    disabled={isLoading}
                    className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    {isLoading ? 'Saving...' : 'Save Availability'}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default AvailabilitySidebar;