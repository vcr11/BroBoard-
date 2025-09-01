import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { Calendar, Clock, Users, Target, AlertCircle, CheckCircle, Settings } from 'lucide-react';
import { ErrorState, SkeletonLoader } from '../components/ErrorBoundary';
import api from '../api/api';

const AssignmentPlanner = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [periodStart, setPeriodStart] = useState(getWeekStart());
  const [periodEnd, setPeriodEnd] = useState(getWeekEnd());
  const [weights, setWeights] = useState({
    overQuota: 0.4,
    outsidePreference: 0.2,
    deadlineRisk: 0.2,
    rotation: 0.1,
    skillMismatch: 0.1
  });

  function getWeekStart() {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    return new Date(now.setDate(diff)).toISOString().split('T')[0];
  }

  function getWeekEnd() {
    const start = new Date(getWeekStart());
    start.setDate(start.getDate() + 6);
    return start.toISOString().split('T')[0];
  }

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      setLoading(true);
      const response = await api.get('/templates');
      setTemplates(response.data.data || []);
    } catch (error) {
      console.error('Error loading templates:', error);
      setError('Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  const generatePreview = async () => {
    if (!selectedTemplate) return;
    
    try {
      setPreviewLoading(true);
      const response = await api.post('/assignment/preview', {
        templateId: selectedTemplate.id,
        periodStart,
        periodEnd,
        weights
      });
      setPreview(response.data.data);
    } catch (error) {
      console.error('Error generating preview:', error);
      setError('Failed to generate assignment preview');
    } finally {
      setPreviewLoading(false);
    }
  };

  const confirmAssignments = async () => {
    if (!preview) return;
    
    try {
      await api.post('/assignment/confirm', {
        assignments: preview.assignments,
        periodStart,
        periodEnd
      });
      
      // Show success message and reset
      alert('Assignments confirmed and team members notified!');
      setPreview(null);
      setSelectedTemplate(null);
    } catch (error) {
      console.error('Error confirming assignments:', error);
      setError('Failed to confirm assignments');
    }
  };

  const getFairnessColor = (score) => {
    if (score < 0.1) return 'text-green-600 bg-green-100';
    if (score < 0.2) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        <div className="max-w-7xl mx-auto">
          <SkeletonLoader count={4} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        <div className="max-w-7xl mx-auto">
          <ErrorState 
            title="Unable to load assignment planner"
            message={error}
            onRetry={loadTemplates}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <h1 className="text-2xl font-bold text-slate-800 mb-1">Assignment Planner</h1>
          <p className="text-slate-600 text-sm">Fair, availability-aware task distribution</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Configuration Panel */}
          <div className="lg:col-span-1 space-y-6">
            {/* Template Selection */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/50">
              <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <Target className="w-5 h-5 text-blue-500" />
                Template
              </h3>
              <div className="space-y-3">
                {templates.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => setSelectedTemplate(template)}
                    className={`w-full text-left p-4 rounded-xl border transition-all ${
                      selectedTemplate?.id === template.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="font-medium text-slate-800">{template.name}</div>
                    <div className="text-sm text-slate-600 mt-1">
                      {template.scope} • {template.rule_count} rules
                    </div>
                  </button>
                ))}
                
                {templates.length === 0 && (
                  <div className="text-center py-8">
                    <Target className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                    <p className="text-slate-600 text-sm">No templates yet</p>
                    <button className="mt-3 text-blue-600 text-sm hover:text-blue-700">
                      Create your first template
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Period Selection */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/50">
              <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-green-500" />
                Period
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Start Date</label>
                  <input
                    type="date"
                    value={periodStart}
                    onChange={(e) => setPeriodStart(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">End Date</label>
                  <input
                    type="date"
                    value={periodEnd}
                    onChange={(e) => setPeriodEnd(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Generate Preview */}
            <button
              onClick={generatePreview}
              disabled={!selectedTemplate || previewLoading}
              className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-xl font-medium hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {previewLoading ? 'Generating...' : 'Generate Preview'}
            </button>
          </div>

          {/* Preview Panel */}
          <div className="lg:col-span-2">
            {preview ? (
              <div className="space-y-6">
                {/* Fairness Metrics */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/50">
                  <h3 className="text-lg font-semibold text-slate-800 mb-4">Fairness Analysis</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className={`text-2xl font-bold px-3 py-1 rounded-lg ${getFairnessColor(preview.metrics.fairnessIndex)}`}>
                        {preview.metrics.fairnessIndex.toFixed(3)}
                      </div>
                      <div className="text-sm text-slate-600 mt-1">Fairness Index</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-slate-800">{preview.metrics.averageEffort}h</div>
                      <div className="text-sm text-slate-600 mt-1">Avg Effort</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-slate-800">
                        {preview.metrics.utilizationRange.min}-{preview.metrics.utilizationRange.max}%
                      </div>
                      <div className="text-sm text-slate-600 mt-1">Utilization Range</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-slate-800">{preview.assignments.length}</div>
                      <div className="text-sm text-slate-600 mt-1">Assignments</div>
                    </div>
                  </div>
                </div>

                {/* Member Workload */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/50">
                  <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                    <Users className="w-5 h-5 text-purple-500" />
                    Member Workload
                  </h3>
                  <div className="space-y-4">
                    {preview.members.map((member) => (
                      <div key={member.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                        <div>
                          <div className="font-medium text-slate-800">{member.name}</div>
                          <div className="text-sm text-slate-600">
                            {member.assignedHours}h assigned • {member.utilizationPercent}% capacity
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-24 bg-slate-200 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full transition-all duration-500 ${
                                member.utilizationPercent > 90 ? 'bg-red-500' :
                                member.utilizationPercent > 70 ? 'bg-yellow-500' : 'bg-green-500'
                              }`}
                              style={{ width: `${Math.min(member.utilizationPercent, 100)}%` }}
                            ></div>
                          </div>
                          <span className="text-sm font-medium text-slate-600">
                            {member.utilizationPercent}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Assignments List */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/50">
                  <h3 className="text-lg font-semibold text-slate-800 mb-4">Assignments</h3>
                  <div className="space-y-3">
                    {preview.assignments.map((assignment, index) => (
                      <div key={index} className="flex items-center justify-between p-4 border border-slate-200 rounded-xl">
                        <div className="flex-1">
                          <div className="font-medium text-slate-800">{assignment.taskName}</div>
                          <div className="text-sm text-slate-600 mt-1">{assignment.assignmentReason}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium text-slate-800">
                            {preview.members.find(m => m.id === assignment.userId)?.name}
                          </div>
                          <div className="text-sm text-slate-600">{assignment.effortHours}h</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Unassigned Tasks */}
                {preview.unassigned.length > 0 && (
                  <div className="bg-yellow-50 rounded-2xl p-6 border border-yellow-200">
                    <h3 className="text-lg font-semibold text-yellow-800 mb-4 flex items-center gap-2">
                      <AlertCircle className="w-5 h-5" />
                      Unassigned Tasks ({preview.unassigned.length})
                    </h3>
                    <div className="space-y-2">
                      {preview.unassigned.map((task, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-white rounded-lg">
                          <span className="font-medium text-slate-800">{task.taskName}</span>
                          <span className="text-sm text-slate-600">{task.effortHours}h</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Confirm Button */}
                <div className="flex gap-3">
                  <button
                    onClick={confirmAssignments}
                    className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 text-white py-3 rounded-xl font-medium hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-5 h-5" />
                    Confirm & Notify Team
                  </button>
                  <button
                    onClick={() => setPreview(null)}
                    className="px-6 py-3 border border-slate-300 text-slate-600 rounded-xl hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl p-12 shadow-sm border border-slate-200/50 text-center">
                <Target className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-slate-800 mb-2">Ready to Plan</h3>
                <p className="text-slate-600">Select a template and generate a preview to see fair task assignments</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssignmentPlanner;