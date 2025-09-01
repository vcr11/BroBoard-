import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Home, CheckSquare, DollarSign, Users, Calendar, BarChart3, Bot } from 'lucide-react';
import api from '../api/api';

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [showGroupSwitcher, setShowGroupSwitcher] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    loadGroups();
  }, []);

  useEffect(() => {
    // Extract group ID from current URL if available
    const pathMatch = location.pathname.match(/\/g\/([^/]+)/);
    if (pathMatch && pathMatch[1] && groups.length > 0) {
      const urlGroupId = pathMatch[1];
      const urlGroup = groups.find(g => g.group_id === urlGroupId);
      if (urlGroup && (!selectedGroup || selectedGroup.group_id !== urlGroupId)) {
        setSelectedGroup(urlGroup);
        localStorage.setItem('selectedGroupId', urlGroupId);
      }
    }
  }, [location.pathname, groups, selectedGroup]);

  const loadGroups = async () => {
    try {
      const response = await api.get('/groups');
      if (response.data.success) {
        setGroups(response.data.groups);
        const selectedGroupId = localStorage.getItem('selectedGroupId');
        const currentGroup = response.data.groups.find(g => g.group_id === selectedGroupId);
        if (currentGroup) {
          setSelectedGroup(currentGroup);
        } else if (response.data.groups.length > 0) {
          setSelectedGroup(response.data.groups[0]);
          localStorage.setItem('selectedGroupId', response.data.groups[0].group_id);
        }
      }
    } catch (error) {
      console.error('Error loading groups:', error);
    }
  };

  const switchGroup = (group) => {
    setSelectedGroup(group);
    localStorage.setItem('selectedGroupId', group.group_id);
    setShowGroupSwitcher(false);
    navigate(`/g/${group.group_id}/home`);
  };

  const menuItems = [
    { path: '/home', icon: Home, label: 'Home', exact: true },
    { path: '/tasks', icon: CheckSquare, label: 'Tasks' },
    { path: '/expenses', icon: DollarSign, label: 'Expenses' },
    { path: '/people', icon: Users, label: 'People' },
    { path: '/availability', icon: Calendar, label: 'Availability' },
    { path: '/assignment', icon: Bot, label: 'Assignment' },
    { path: '/analytics', icon: BarChart3, label: 'Analytics' }
  ];

  const isActive = (path, exact = false) => {
    if (exact) {
      return location.pathname.endsWith(path);
    }
    return location.pathname.includes(path);
  };

  const handleNavigation = (path) => {
    const groupId = selectedGroup?.group_id || groups[0]?.group_id;
    if (groupId) {
      navigate(`/g/${groupId}${path}`);
    }
  };

  return (
    <>
      <motion.div
        initial={{ x: -280 }}
        animate={{ x: 0 }}
        className={`fixed left-0 top-0 h-full bg-white/10 backdrop-blur-xl border-r border-white/20 z-40 transition-all duration-300 ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-4 border-b border-white/10">
            <div className="flex items-center justify-between">
              {!collapsed && (
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold text-sm">B</span>
                  </div>
                  <span className="text-white font-bold">BroBoard</span>
                </div>
              )}
              <button
                onClick={() => setCollapsed(!collapsed)}
                className="p-1 hover:bg-white/10 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>
          </div>

          {/* Group Switcher */}
          {selectedGroup && (
            <div className="p-4 border-b border-white/10">
              <button
                onClick={() => setShowGroupSwitcher(!showGroupSwitcher)}
                className={`w-full flex items-center space-x-3 p-3 bg-white/10 hover:bg-white/20 rounded-xl transition-colors ${
                  collapsed ? 'justify-center' : ''
                }`}
              >
                <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-sm">{selectedGroup.group_name.charAt(0)}</span>
                </div>
                {!collapsed && (
                  <>
                    <div className="flex-1 text-left">
                      <div className="text-white font-medium text-sm">{selectedGroup.group_name}</div>
                      <div className="text-blue-200/60 text-xs capitalize">{selectedGroup.group_type || 'Team'}</div>
                    </div>
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Navigation */}
          <nav className="flex-1 p-4">
            <div className="space-y-2">
              {menuItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => handleNavigation(item.path)}
                  className={`w-full flex items-center space-x-3 p-3 rounded-xl transition-colors ${
                    isActive(item.path, item.exact)
                      ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30'
                      : 'text-blue-200/80 hover:bg-white/10 hover:text-white'
                  } ${collapsed ? 'justify-center' : ''}`}
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" />
                  {!collapsed && <span className="font-medium">{item.label}</span>}
                </button>
              ))}
            </div>
          </nav>

          {/* User Profile */}
          <div className="p-4 border-t border-white/10">
            <div className={`flex items-center space-x-3 ${collapsed ? 'justify-center' : ''}`}>
              <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-600 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-white font-bold text-sm">{user?.name?.charAt(0) || 'U'}</span>
              </div>
              {!collapsed && (
                <div className="flex-1">
                  <div className="text-white font-medium text-sm">{user?.name}</div>
                  <button
                    onClick={logout}
                    className="text-blue-200/60 text-xs hover:text-blue-200 transition-colors"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Group Switcher Modal */}
      <AnimatePresence>
        {showGroupSwitcher && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 w-full max-w-md border border-white/20"
            >
              <h3 className="text-xl font-bold text-white mb-4">Switch Workspace</h3>
              <div className="space-y-3 mb-6">
                {groups.map((group) => (
                  <button
                    key={group.group_id}
                    onClick={() => switchGroup(group)}
                    className={`w-full flex items-center space-x-3 p-3 rounded-xl transition-colors ${
                      selectedGroup?.group_id === group.group_id
                        ? 'bg-blue-500/20 border border-blue-400/30'
                        : 'bg-white/10 hover:bg-white/20'
                    }`}
                  >
                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-blue-600 rounded-lg flex items-center justify-center">
                      <span className="text-white font-bold">{group.group_name.charAt(0)}</span>
                    </div>
                    <div className="flex-1 text-left">
                      <div className="text-white font-medium">{group.group_name}</div>
                      <div className="text-blue-200/60 text-sm capitalize">{group.role} • {group.group_type || 'Team'}</div>
                    </div>
                    {selectedGroup?.group_id === group.group_id && (
                      <svg className="w-5 h-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => navigate('/group-selector')}
                  className="flex-1 bg-white/20 hover:bg-white/30 text-white py-2 rounded-lg font-medium transition-colors"
                >
                  Manage Groups
                </button>
                <button
                  onClick={() => setShowGroupSwitcher(false)}
                  className="flex-1 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 py-2 rounded-lg font-medium transition-colors"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Overlay for mobile */}
      {!collapsed && (
        <div 
          className="fixed inset-0 bg-black/20 backdrop-blur-sm lg:hidden z-30"
          onClick={() => setCollapsed(true)}
        />
      )}
    </>
  );
};

export default Sidebar;