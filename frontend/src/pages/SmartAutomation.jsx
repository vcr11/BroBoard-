
import React, { useState, useEffect } from 'react';

function SmartAutomation() {
  const [automations, setAutomations] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [creating, setCreating] = useState(false);

  const automationTemplates = [
    {
      name: "Smart Shopping List",
      description: "Automatically add items when they run low",
      icon: "🛒",
      complexity: "Easy",
      savings: "$50/month"
    },
    {
      name: "Energy Optimizer", 
      description: "Adjust thermostat based on occupancy",
      icon: "🌡️",
      complexity: "Medium",
      savings: "$80/month"
    },
    {
      name: "Meal Planning AI",
      description: "Generate weekly meals based on preferences",
      icon: "🍽️",
      complexity: "Medium", 
      savings: "$120/month"
    },
    {
      name: "Bill Payment Assistant",
      description: "Auto-pay bills and optimize payment timing",
      icon: "💳",
      complexity: "Easy",
      savings: "$200/month"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-white mb-4">
            🤖 Smart Home Automation
          </h1>
          <p className="text-xl text-purple-200">
            Let AI handle the routine, you focus on what matters
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
          <div className="bg-gradient-to-r from-emerald-500 to-green-600 rounded-xl p-6 text-white text-center">
            <div className="text-3xl mb-2">⚡</div>
            <div className="text-2xl font-bold">24</div>
            <div className="text-sm opacity-90">Active Automations</div>
          </div>
          <div className="bg-gradient-to-r from-blue-500 to-cyan-600 rounded-xl p-6 text-white text-center">
            <div className="text-3xl mb-2">💰</div>
            <div className="text-2xl font-bold">$450</div>
            <div className="text-sm opacity-90">Monthly Savings</div>
          </div>
          <div className="bg-gradient-to-r from-purple-500 to-pink-600 rounded-xl p-6 text-white text-center">
            <div className="text-3xl mb-2">⏰</div>
            <div className="text-2xl font-bold">15h</div>
            <div className="text-sm opacity-90">Time Saved/Week</div>
          </div>
          <div className="bg-gradient-to-r from-orange-500 to-red-600 rounded-xl p-6 text-white text-center">
            <div className="text-3xl mb-2">📈</div>
            <div className="text-2xl font-bold">94%</div>
            <div className="text-sm opacity-90">Automation Success</div>
          </div>
        </div>

        {/* Automation Templates */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 mb-12">
          <h2 className="text-2xl font-bold text-white mb-6">🎯 Popular Automation Templates</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {automationTemplates.map((template, index) => (
              <div key={index} className="bg-white/10 rounded-xl p-6 hover:bg-white/20 transition-all cursor-pointer">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center">
                    <span className="text-4xl mr-4">{template.icon}</span>
                    <div>
                      <h3 className="text-lg font-semibold text-white">{template.name}</h3>
                      <p className="text-gray-300 text-sm">{template.description}</p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    template.complexity === 'Easy' ? 'bg-green-500' :
                    template.complexity === 'Medium' ? 'bg-yellow-500' : 'bg-red-500'
                  } text-white`}>
                    {template.complexity}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-emerald-400 font-bold">{template.savings}</span>
                  <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm transition-colors">
                    Enable Automation
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Recommendations */}
        <div className="bg-gradient-to-r from-cyan-900/50 to-blue-900/50 backdrop-blur-md rounded-2xl p-8">
          <h2 className="text-2xl font-bold text-white mb-6">🧠 AI Recommendations</h2>
          <div className="space-y-4">
            <div className="bg-white/10 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-white">🔥 High Priority</h3>
                <span className="bg-red-500 text-white px-2 py-1 rounded text-xs">URGENT</span>
              </div>
              <p className="text-gray-200 mb-3">
                Your electricity bill is 23% higher than similar households. Enable Smart Energy Management to save $65/month.
              </p>
              <button className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm">
                Enable Now
              </button>
            </div>
            
            <div className="bg-white/10 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-white">💡 Smart Suggestion</h3>
                <span className="bg-blue-500 text-white px-2 py-1 rounded text-xs">RECOMMENDED</span>
              </div>
              <p className="text-gray-200 mb-3">
                Based on your shopping patterns, automatic grocery list generation could save 3 hours/week.
              </p>
              <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm">
                Learn More
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SmartAutomation;
