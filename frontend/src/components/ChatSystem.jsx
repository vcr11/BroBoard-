import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import config from '../config/config';

const ChatSystem = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [groupMembers, setGroupMembers] = useState([]);
  const [activeChannel, setActiveChannel] = useState('general');
  const [onlineMembers, setOnlineMembers] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [lastMessageStatus, setLastMessageStatus] = useState(null); // Added state for message status
  const messagesEndRef = useRef(null);
  const wsRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Available chat channels with better organization
  const channels = [
    {
      id: 'general',
      name: 'general',
      icon: '💬',
      description: 'General discussion',
      color: 'text-blue-500',
      bgColor: 'bg-blue-50'
    },
    {
      id: 'tasks',
      name: 'tasks',
      icon: '📋',
      description: 'Task coordination',
      color: 'text-green-500',
      bgColor: 'bg-green-50'
    },
    {
      id: 'expenses',
      name: 'expenses',
      icon: '💰',
      description: 'Financial discussions',
      color: 'text-purple-500',
      bgColor: 'bg-purple-50'
    },
    {
      id: 'announcements',
      name: 'announcements',
      icon: '📢',
      description: 'Important updates',
      color: 'text-orange-500',
      bgColor: 'bg-orange-50'
    }
  ];

  const commonEmojis = ['👍', '❤️', '😂', '😮', '😢', '😡', '🎉', '🔥', '💯', '👀'];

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
      setTimeout(connectWebSocket, 3000);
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
          // Update status to 'sent' when a message is received successfully
          if (data.data.id && !data.data.id.startsWith('temp-')) {
            setLastMessageStatus('sent');
          }
        }
        break;

      case 'user_typing':
        if (data.data.channel === activeChannel && data.data.userId !== user.id) {
          setTypingUsers(prev => new Set([...prev, data.data.userName]));

          // Clear typing after 3 seconds
          setTimeout(() => {
            setTypingUsers(prev => {
              const newSet = new Set(prev);
              newSet.delete(data.data.userName);
              return newSet;
            });
          }, 3000);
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

      case 'message_reaction':
        if (data.data.channel === activeChannel) {
          setMessages(prev => prev.map(msg =>
            msg.id === data.data.messageId
              ? { ...msg, reactions: data.data.reactions }
              : msg
          ));
        }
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

        // Set current user as online
        setOnlineMembers(prev => new Set([...prev, user.id]));
      }
    } catch (error) {
      console.error('Error loading group members:', error);
    }
  };

  const sendMessage = async () => {
    if (!inputValue.trim() && selectedFiles.length === 0) return;

    const messageData = {
      text: inputValue.trim(),
      sender: user.name,
      senderId: user.id,
      channel: activeChannel,
      timestamp: new Date().toISOString(),
      type: selectedFiles.length > 0 ? 'file' : 'text',
      replyTo: replyingTo,
      files: selectedFiles
    };

    // Only add optimistic message if there's actual content
    const tempMessage = {
      ...messageData,
      id: `temp-${Date.now()}`,
      sending: true
    };

    // Set status to sending
    setLastMessageStatus('sending');

    // Clear inputs first
    setInputValue('');
    setSelectedFiles([]);
    setReplyingTo(null);

    // Add optimistic message
    setMessages(prev => [...prev, tempMessage]);

    try {
      const token = localStorage.getItem('token');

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

        // Replace temp message with saved message
        setMessages(prev => prev.map(msg =>
          msg.id === tempMessage.id ? { ...result.message, id: result.message.id } : msg
        ));

        // Set status to sent
        setLastMessageStatus('sent');

        // Don't broadcast via WebSocket as the server handles this
      } else {
        // Remove failed message and show error
        setMessages(prev => prev.filter(msg => msg.id !== tempMessage.id));
        const errorData = await response.json();
        console.error('Error sending message:', errorData.error);

        // Set status to failed
        setLastMessageStatus('failed');

        // Add error message
        setMessages(prev => [...prev, {
          id: `error-${Date.now()}`,
          text: '❌ Failed to send message. Please try again.',
          sender: 'system',
          timestamp: new Date().toISOString(),
          isSystemMessage: true
        }]);
      }
    } catch (error) {
      setMessages(prev => prev.filter(msg => msg.id !== tempMessage.id));
      console.error('Error sending message:', error);
      // Set status to failed
      setLastMessageStatus('failed');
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

    // Clear previous timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Stop typing indicator after 3 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          type: 'user_stopped_typing',
          data: {
            userId: user.id,
            userName: user.name,
            channel: activeChannel
          }
        }));
      }
    }, 3000);
  };

  const addReaction = async (messageId, emoji) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`${config.API_BASE_URL}/chat/reaction`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ messageId, emoji, channel: activeChannel })
      });
    } catch (error) {
      console.error('Error adding reaction:', error);
    }
  };

  const handleFileUpload = (event) => {
    const files = Array.from(event.target.files);
    setSelectedFiles(files);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const formatTime = (timestamp) => {
    const now = new Date();
    const messageTime = new Date(timestamp);
    const diffInHours = (now - messageTime) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      return messageTime.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit'
      });
    } else if (diffInHours < 24) {
      return messageTime.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit'
      });
    } else {
      return messageTime.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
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

  const MessageComponent = ({ message, index }) => {
    const [showReactions, setShowReactions] = useState(false);
    const isOwn = message.senderId === user.id;
    const prevMessage = messages[index - 1];
    const isFirstInGroup = !prevMessage || prevMessage.senderId !== message.senderId ||
      (new Date(message.timestamp) - new Date(prevMessage.timestamp)) > 300000; // 5 min gap

    // Determine message status for the specific message
    let messageStatus = null;
    if (isOwn) {
      if (message.sending) {
        messageStatus = 'sending';
      } else if (message.error) { // Assuming an 'error' property might be added for failed messages
        messageStatus = 'failed';
      } else {
        messageStatus = 'sent';
      }
    }

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`group relative ${isFirstInGroup ? 'mt-4' : 'mt-1'}`}
      >
        <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} items-start space-x-3`}>
          {/* Avatar (only show for first message in group) */}
          {!isOwn && isFirstInGroup && (
            <div className={`w-9 h-9 bg-gradient-to-br ${getMessageColor(message.senderId)} rounded-xl flex items-center justify-center shadow-md`}>
              <span className="text-white text-sm font-bold">
                {message.sender?.charAt(0) || 'U'}
              </span>
            </div>
          )}

          {/* Spacer for grouped messages */}
          {!isOwn && !isFirstInGroup && <div className="w-9"></div>}

          <div className={`flex-1 max-w-[70%] ${isOwn ? 'flex justify-end' : ''}`}>
            {/* Message header (only for first in group) */}
            {isFirstInGroup && (
              <div className={`flex items-center space-x-2 mb-1 ${isOwn ? 'justify-end' : ''}`}>
                {!isOwn && (
                  <>
                    <span className="text-sm font-bold text-gray-800">{message.sender}</span>
                    <span className="text-xs text-gray-500">{formatTime(message.timestamp)}</span>
                  </>
                )}
                {isOwn && (
                  <span className="text-xs text-gray-500">{formatTime(message.timestamp)}</span>
                )}
              </div>
            )}

            {/* Reply indicator */}
            {message.replyTo && (
              <div className="mb-2 pl-3 border-l-2 border-gray-300">
                <p className="text-xs text-gray-500 italic">
                  Replying to: {message.replyTo.text.substring(0, 50)}...
                </p>
              </div>
            )}

            {/* Message content */}
            <div
              className={`relative p-4 rounded-2xl transition-all duration-200 ${
                isOwn
                  ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg'
                  : 'bg-white border border-gray-200 text-gray-800 shadow-sm hover:shadow-md'
              } ${message.sending ? 'opacity-70' : ''}`}
              onMouseEnter={() => setShowReactions(true)}
              onMouseLeave={() => setShowReactions(false)}
            >
              <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.text}</p>

              {/* File attachments */}
              {message.files && message.files.length > 0 && (
                <div className="mt-3 space-y-2">
                  {message.files.map((file, idx) => (
                    <div key={idx} className={`p-3 rounded-lg ${isOwn ? 'bg-white/20' : 'bg-gray-50'}`}>
                      <div className="flex items-center space-x-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                        </svg>
                        <span className="text-sm font-medium">{file.name}</span>
                        <span className="text-xs opacity-75">({file.size})</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Message reactions */}
              {message.reactions && Object.keys(message.reactions).length > 0 && (
                <div className="flex flex-wrap gap-1 mt-3">
                  {Object.entries(message.reactions).map(([emoji, users]) => (
                    <button
                      key={emoji}
                      onClick={() => addReaction(message.id, emoji)}
                      className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs transition-all ${
                        users.includes(user.id)
                          ? 'bg-blue-100 text-blue-800 border border-blue-300'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      <span>{emoji}</span>
                      <span className="font-medium">{users.length}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Quick reaction buttons */}
              <AnimatePresence>
                {showReactions && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className={`absolute top-0 ${isOwn ? 'left-0 -translate-x-full' : 'right-0 translate-x-full'} mt-2 flex space-x-1 bg-white rounded-full shadow-lg border border-gray-200 p-1`}
                  >
                    {commonEmojis.slice(0, 4).map(emoji => (
                      <button
                        key={emoji}
                        onClick={() => addReaction(message.id, emoji)}
                        className="p-2 hover:bg-gray-100 rounded-full transition-colors text-lg"
                      >
                        {emoji}
                      </button>
                    ))}
                    <button
                      onClick={() => setReplyingTo(message)}
                      className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                    >
                      <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                      </svg>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Message timestamp for hover */}
            {!isFirstInGroup && (
              <div className={`opacity-0 group-hover:opacity-100 transition-opacity text-xs text-gray-400 mt-1 ${isOwn ? 'text-right' : 'text-left'}`}>
                {formatTime(message.timestamp)}
              </div>
            )}
            {/* Display message status for own messages */}
            {isOwn && (
              <div className={`text-xs mt-1 ${messageStatus === 'sent' ? 'text-green-500' : messageStatus === 'sending' ? 'text-blue-500' : 'text-red-500'}`}>
                {messageStatus === 'sent' && 'Sent'}
                {messageStatus === 'sending' && 'Sending...'}
                {messageStatus === 'failed' && 'Failed'}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    );
  };

  if (!isOpen) return null;

  const activeChannelData = channels.find(c => c.id === activeChannel);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="fixed inset-4 bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-gray-200/60 z-50 flex overflow-hidden"
    >
      {/* Enhanced Sidebar */}
      <div className="w-80 bg-gradient-to-b from-gray-50 to-gray-100 flex flex-col border-r border-gray-200/60">
        {/* Header */}
        <div className="p-6 border-b border-gray-200/60">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-800">BroBoard Chat</h2>
                <p className="text-sm text-gray-500">Group workspace</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded-xl transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Search */}
          <div className="relative mb-4">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Search messages..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 text-sm bg-white/90"
            />
          </div>

          {/* Channels */}
          <div className="space-y-1">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3">Channels</h3>
            {channels.map(channel => (
              <motion.button
                key={channel.id}
                whileHover={{ x: 4 }}
                onClick={() => setActiveChannel(channel.id)}
                className={`w-full flex items-center space-x-3 p-3 rounded-xl text-left transition-all duration-200 ${
                  activeChannel === channel.id
                    ? `${channel.bgColor} ${channel.color} shadow-md border border-current/20`
                    : 'text-gray-700 hover:bg-white/70 hover:shadow-sm'
                }`}
              >
                <span className="text-lg">{channel.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm"># {channel.name}</p>
                  <p className={`text-xs truncate ${
                    activeChannel === channel.id ? 'opacity-80' : 'text-gray-500'
                  }`}>
                    {channel.description}
                  </p>
                </div>
                {/* Unread indicator */}
                {Math.random() > 0.7 && activeChannel !== channel.id && (
                  <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                )}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Online Members */}
        <div className="flex-1 p-6 overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wide">
              Members
            </h3>
            <span className="text-xs text-gray-400 bg-gray-200 px-2 py-1 rounded-full">
              {onlineMembers.size}/{groupMembers.length}
            </span>
          </div>

          <div className="space-y-2">
            {groupMembers
              .sort((a, b) => {
                const aOnline = onlineMembers.has(a.id);
                const bOnline = onlineMembers.has(b.id);
                if (aOnline === bOnline) return a.name.localeCompare(b.name);
                return bOnline - aOnline;
              })
              .map(member => (
                <motion.div
                  key={member.id}
                  whileHover={{ x: 2 }}
                  className="flex items-center space-x-3 p-2 rounded-lg hover:bg-white/50 transition-all cursor-pointer"
                >
                  <div className="relative">
                    <div className={`w-8 h-8 bg-gradient-to-br ${getMessageColor(member.id)} rounded-xl flex items-center justify-center`}>
                      <span className="text-white text-sm font-bold">
                        {member.name.charAt(0)}
                      </span>
                    </div>
                    <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${
                      onlineMembers.has(member.id) ? 'bg-green-500' : 'bg-gray-400'
                    }`}></div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">{member.name}</p>
                    <p className="text-xs text-gray-500">
                      {onlineMembers.has(member.id) ? 'Active now' : 'Away'}
                    </p>
                  </div>
                  {member.id === user.id && (
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium">You</span>
                  )}
                </motion.div>
              ))}
          </div>
        </div>
      </div>

      {/* Enhanced Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Enhanced Chat Header */}
        <div className="p-6 border-b border-gray-200/60 bg-white/80 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className={`w-12 h-12 ${activeChannelData.bgColor} rounded-2xl flex items-center justify-center`}>
                <span className="text-2xl">{activeChannelData.icon}</span>
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-xl font-bold text-gray-800">
                    #{activeChannelData.name}
                  </h3>
                  <span className="text-sm text-gray-500">
                    {messages.length} messages
                  </span>
                </div>
                <p className="text-sm text-gray-600">{activeChannelData.description}</p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={() => setShowSearch(!showSearch)}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>

              <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-6 bg-gradient-to-b from-white to-gray-50/30">
          {/* Reply indicator */}
          <AnimatePresence>
            {replyingTo && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-xl"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm text-blue-800 font-medium">Replying to {replyingTo.sender}</p>
                    <p className="text-sm text-blue-600 mt-1">{replyingTo.text.substring(0, 100)}...</p>
                  </div>
                  <button
                    onClick={() => setReplyingTo(null)}
                    className="text-blue-500 hover:text-blue-700 ml-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Messages */}
          <div className="space-y-1">
            {messages.map((message, index) => (
              <MessageComponent key={message.id || index} message={message} index={index} />
            ))}
          </div>

          {/* Enhanced Typing Indicator */}
          {typingUsers.size > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center space-x-3 mt-4 ml-12"
            >
              <div className="flex space-x-1">
                <motion.div
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
                  className="w-2 h-2 bg-gray-400 rounded-full"
                />
                <motion.div
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }}
                  className="w-2 h-2 bg-gray-400 rounded-full"
                />
                <motion.div
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 0.6, repeat: Infinity, delay: 0.4 }}
                  className="w-2 h-2 bg-gray-400 rounded-full"
                />
              </div>
              <span className="text-sm text-gray-600">
                {Array.from(typingUsers).length === 1
                  ? `${Array.from(typingUsers)[0]} is typing...`
                  : `${Array.from(typingUsers).slice(0, 2).join(', ')} ${Array.from(typingUsers).length > 2 ? `and ${Array.from(typingUsers).length - 2} others` : ''} are typing...`
                }
              </span>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Enhanced Input Area */}
        <div className="p-6 border-t border-gray-200/60 bg-white/90 backdrop-blur-sm">
          {/* File preview */}
          {selectedFiles.length > 0 && (
            <div className="mb-4 p-3 bg-gray-50 rounded-xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-gray-700">Attachments ({selectedFiles.length})</span>
                <button
                  onClick={() => setSelectedFiles([])}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="space-y-1">
                {selectedFiles.map((file, index) => (
                  <div key={index} className="flex items-center space-x-2 text-sm text-gray-600">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                    </svg>
                    <span>{file.name}</span>
                    <span className="text-gray-400">({(file.size / 1024).toFixed(1)}KB)</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-end space-x-3">
            <div className="flex-1 relative">
              <textarea
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  handleTyping();
                }}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder={`Message #${activeChannelData.name}${replyingTo ? ' (replying)' : ''}...`}
                className="w-full px-4 py-3 pr-20 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 text-sm bg-white/90 backdrop-blur-sm resize-none min-h-[44px] max-h-32"
                rows="1"
                style={{ height: 'auto' }}
                onInput={(e) => {
                  e.target.style.height = 'auto';
                  e.target.style.height = e.target.scrollHeight + 'px';
                }}
              />

              {/* Input actions */}
              <div className="absolute right-3 bottom-3 flex items-center space-x-1">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  multiple
                  className="hidden"
                />

                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="p-1.5 text-gray-400 hover:text-gray-600 transition-colors rounded-lg hover:bg-gray-100"
                  title="Attach files"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                  </svg>
                </button>

                <button
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 transition-colors rounded-lg hover:bg-gray-100"
                  title="Add emoji"
                >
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
              disabled={!inputValue.trim() && selectedFiles.length === 0}
              className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 disabled:from-gray-400 disabled:to-gray-500 text-white px-6 py-3 rounded-2xl transition-all duration-300 font-semibold shadow-lg disabled:cursor-not-allowed flex items-center space-x-2"
            >
              <span>Send</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </motion.button>
          </div>

          {/* Quick emoji picker */}
          <AnimatePresence>
            {showEmojiPicker && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute bottom-20 right-6 bg-white rounded-2xl shadow-xl border border-gray-200 p-4 z-10"
              >
                <div className="grid grid-cols-5 gap-2">
                  {commonEmojis.map(emoji => (
                    <button
                      key={emoji}
                      onClick={() => {
                        setInputValue(prev => prev + emoji);
                        setShowEmojiPicker(false);
                      }}
                      className="p-2 text-lg hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Enhanced status and hints */}
          <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center space-x-4">
              <span>Press Enter to send, Shift+Enter for new line</span>
              {lastMessageStatus && (
                <span className={`flex items-center space-x-1 ${
                  lastMessageStatus === 'sent' ? 'text-green-600' :
                  lastMessageStatus === 'sending' ? 'text-blue-600' :
                  'text-red-600'
                }`}>
                  {lastMessageStatus === 'sent' && (
                    <>
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      <span>Sent</span>
                    </>
                  )}
                  {lastMessageStatus === 'sending' && (
                    <>
                      <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin"></div>
                      <span>Sending...</span>
                    </>
                  )}
                  {lastMessageStatus === 'failed' && (
                    <>
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                      <span>Failed</span>
                    </>
                  )}
                </span>
              )}
            </div>
            <span>{inputValue.length > 0 && `${inputValue.length} characters`}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ChatSystem;