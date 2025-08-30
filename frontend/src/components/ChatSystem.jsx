
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import config from '../config/config';

const ChatSystem = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [groupMembers, setGroupMembers] = useState([]);
  const [activeChannel, setActiveChannel] = useState('general');
  const [onlineMembers, setOnlineMembers] = useState(new Set());
  const messagesEndRef = useRef(null);
  const wsRef = useRef(null);

  // Available chat channels
  const channels = [
    { id: 'general', name: 'General', icon: '💬', description: 'General discussion' },
    { id: 'tasks', name: 'Tasks', icon: '📋', description: 'Task coordination' },
    { id: 'expenses', name: 'Expenses', icon: '💰', description: 'Financial discussions' },
    { id: 'announcements', name: 'Announcements', icon: '📢', description: 'Important updates' }
  ];

  useEffect(() => {
    if (isOpen) {
      initializeChat();
      connectWebSocket();
      loadGroupMembers();
    }

    return () => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.close();
      }
    };
  }, [isOpen]);

  // Separate effect for channel changes
  useEffect(() => {
    if (isOpen) {
      initializeChat();
    }
  }, [activeChannel]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const initializeChat = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${config.API_BASE_URL}/chat/messages/${activeChannel}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setMessages(data.messages || []);
      }
    } catch (error) {
      console.error('Error loading chat messages:', error);
    }
  };

  const connectWebSocket = () => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;
    
    try {
      wsRef.current = new WebSocket(wsUrl);
    } catch (error) {
      console.error('WebSocket connection failed:', error);
      return;
    }
    
    wsRef.current.onopen = () => {
      console.log('🔌 Chat WebSocket connected');
      authenticateWebSocket();
    };

    wsRef.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        handleWebSocketMessage(data);
      } catch (error) {
        console.error('WebSocket message parse error:', error);
      }
    };

    wsRef.current.onclose = () => {
      console.log('🔌 Chat WebSocket disconnected');
      setTimeout(connectWebSocket, 3000); // Reconnect after 3 seconds
    };
  };

  const authenticateWebSocket = () => {
    const token = localStorage.getItem('token');
    if (token && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'authenticate',
        token: token
      }));
    }
  };

  const handleWebSocketMessage = (data) => {
    switch (data.type) {
      case 'chat_message':
        if (data.data.channel === activeChannel) {
          setMessages(prev => [...prev, data.data]);
        }
        break;
      
      case 'user_typing':
        if (data.data.channel === activeChannel && data.data.userId !== user.id) {
          setIsTyping(true);
          setTimeout(() => setIsTyping(false), 3000);
        }
        break;
      
      case 'user_online':
        setOnlineMembers(prev => new Set([...prev, data.data.userId]));
        break;
      
      case 'user_offline':
        setOnlineMembers(prev => {
          const newSet = new Set(prev);
          newSet.delete(data.data.userId);
          return newSet;
        });
        break;
    }
  };

  const loadGroupMembers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${config.API_BASE_URL}/group/users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setGroupMembers(data.users || []);
      }
    } catch (error) {
      console.error('Error loading group members:', error);
    }
  };

  const sendMessage = async () => {
    if (!inputValue.trim()) return;

    const messageData = {
      text: inputValue.trim(),
      sender: user.name,
      senderId: user.id,
      channel: activeChannel,
      timestamp: new Date().toISOString(),
      type: 'text'
    };

    // Optimistically add message to UI
    const tempMessage = {
      ...messageData,
      id: Date.now(),
      sending: true
    };
    setMessages(prev => [...prev, tempMessage]);
    setInputValue('');

    try {
      const token = localStorage.getItem('token');
      
      // Send to backend
      const response = await fetch(`${config.API_BASE_URL}/chat/send`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(messageData)
      });

      if (response.ok) {
        const result = await response.json();
        
        // Update the temporary message with the real one
        setMessages(prev => prev.map(msg => 
          msg.id === tempMessage.id ? { ...result.message, id: result.message.id } : msg
        ));
        
        // Send via WebSocket for real-time delivery to others
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({
            type: 'chat_message',
            data: result.message
          }));
        }
      } else {
        // Remove the temporary message on error
        setMessages(prev => prev.filter(msg => msg.id !== tempMessage.id));
        const errorData = await response.json();
        console.error('Error sending message:', errorData.error);
        alert('Failed to send message: ' + errorData.error);
      }
    } catch (error) {
      // Remove the temporary message on error
      setMessages(prev => prev.filter(msg => msg.id !== tempMessage.id));
      console.error('Error sending message:', error);
      alert('Failed to send message. Please check your connection.');
    }
  };

  const handleTyping = () => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'user_typing',
        data: {
          userId: user.id,
          userName: user.name,
          channel: activeChannel
        }
      }));
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getMessageColor = (senderId) => {
    const colors = [
      'from-blue-500 to-blue-600',
      'from-purple-500 to-purple-600',
      'from-green-500 to-green-600',
      'from-orange-500 to-orange-600',
      'from-pink-500 to-pink-600',
      'from-indigo-500 to-indigo-600'
    ];
    return colors[senderId % colors.length];
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="fixed inset-4 bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-gray-200/60 z-50 flex"
    >
      {/* Sidebar */}
      <div className="w-80 bg-gradient-to-b from-gray-50 to-gray-100 rounded-l-3xl border-r border-gray-200/60 flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200/60">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-800">Group Chat</h2>
            <button
              onClick={onClose}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded-xl transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Channels */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-gray-600 uppercase tracking-wide">Channels</h3>
            {channels.map(channel => (
              <button
                key={channel.id}
                onClick={() => setActiveChannel(channel.id)}
                className={`w-full flex items-center space-x-3 p-3 rounded-xl text-left transition-all ${
                  activeChannel === channel.id
                    ? 'bg-blue-500 text-white shadow-lg'
                    : 'text-gray-700 hover:bg-white/70'
                }`}
              >
                <span className="text-lg">{channel.icon}</span>
                <div className="flex-1">
                  <p className="font-semibold">{channel.name}</p>
                  <p className={`text-xs ${
                    activeChannel === channel.id ? 'text-blue-100' : 'text-gray-500'
                  }`}>
                    {channel.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Online Members */}
        <div className="flex-1 p-6">
          <h3 className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">
            Online Members ({onlineMembers.size})
          </h3>
          <div className="space-y-2">
            {groupMembers.map(member => (
              <div key={member.id} className="flex items-center space-x-3 p-2 rounded-lg">
                <div className="relative">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                    <span className="text-white text-sm font-bold">
                      {member.name.charAt(0)}
                    </span>
                  </div>
                  {onlineMembers.has(member.id) && (
                    <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-gray-800">{member.name}</p>
                  <p className="text-xs text-gray-500">
                    {onlineMembers.has(member.id) ? 'Online' : 'Offline'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Chat Header */}
        <div className="p-6 border-b border-gray-200/60 bg-white/80">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">
              {channels.find(c => c.id === activeChannel)?.icon}
            </span>
            <div>
              <h3 className="text-lg font-bold text-gray-800">
                #{channels.find(c => c.id === activeChannel)?.name}
              </h3>
              <p className="text-sm text-gray-500">
                {channels.find(c => c.id === activeChannel)?.description}
              </p>
            </div>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <AnimatePresence>
            {messages.map((message, index) => (
              <motion.div
                key={message.id || index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={`flex ${message.senderId === user.id ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[70%] ${message.senderId === user.id ? 'order-2' : 'order-1'}`}>
                  {message.senderId !== user.id && (
                    <div className="flex items-center space-x-2 mb-2">
                      <div className={`w-8 h-8 bg-gradient-to-br ${getMessageColor(message.senderId)} rounded-xl flex items-center justify-center`}>
                        <span className="text-white text-sm font-bold">
                          {message.sender?.charAt(0) || 'U'}
                        </span>
                      </div>
                      <span className="text-sm font-semibold text-gray-700">{message.sender}</span>
                      <span className="text-xs text-gray-500">{formatTime(message.timestamp)}</span>
                    </div>
                  )}
                  
                  <div className={`p-4 rounded-2xl ${
                    message.senderId === user.id
                      ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white'
                      : 'bg-white border border-gray-200 text-gray-800 shadow-sm'
                  }`}>
                    <p className="text-sm whitespace-pre-wrap">{message.text}</p>
                    {message.senderId === user.id && (
                      <p className="text-xs text-blue-100 mt-2">{formatTime(message.timestamp)}</p>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Typing Indicator */}
          {isTyping && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-start"
            >
              <div className="bg-gray-100 p-3 rounded-2xl">
                <div className="flex space-x-1">
                  <motion.div
                    animate={{ y: [0, -5, 0] }}
                    transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
                    className="w-2 h-2 bg-gray-400 rounded-full"
                  />
                  <motion.div
                    animate={{ y: [0, -5, 0] }}
                    transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }}
                    className="w-2 h-2 bg-gray-400 rounded-full"
                  />
                  <motion.div
                    animate={{ y: [0, -5, 0] }}
                    transition={{ duration: 0.6, repeat: Infinity, delay: 0.4 }}
                    className="w-2 h-2 bg-gray-400 rounded-full"
                  />
                </div>
              </div>
            </motion.div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-6 border-t border-gray-200/60 bg-white/80">
          <div className="flex items-center space-x-4">
            <div className="flex-1 relative">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  handleTyping();
                }}
                onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                placeholder={`Message #${channels.find(c => c.id === activeChannel)?.name}...`}
                className="w-full px-4 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 text-sm bg-white/90 backdrop-blur-sm"
              />
              
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center space-x-2">
                <button className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                  </svg>
                </button>
                <button className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h.01M15 14h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </button>
              </div>
            </div>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={sendMessage}
              disabled={!inputValue.trim()}
              className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 disabled:from-gray-400 disabled:to-gray-500 text-white px-6 py-3 rounded-2xl transition-all duration-300 font-semibold shadow-lg disabled:cursor-not-allowed"
            >
              Send
            </motion.button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ChatSystem;
