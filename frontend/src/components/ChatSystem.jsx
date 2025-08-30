
import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  const [searchResults, setSearchResults] = useState([]);
  const [replyingTo, setReplyingTo] = useState(null);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [messageStatus, setMessageStatus] = useState({});
  const [editingMessage, setEditingMessage] = useState(null);
  const [showThreads, setShowThreads] = useState(false);
  const [pinnedMessages, setPinnedMessages] = useState([]);
  const [showMentions, setShowMentions] = useState(false);
  const [mentions, setMentions] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [lastSeen, setLastSeen] = useState({});
  const [showVoiceNote, setShowVoiceNote] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceBlob, setVoiceBlob] = useState(null);
  const [showGifs, setShowGifs] = useState(false);
  const [messageReactions, setMessageReactions] = useState({});
  const [drafts, setDrafts] = useState({});
  const [showFormatting, setShowFormatting] = useState(false);
  
  const messagesEndRef = useRef(null);
  const wsRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const searchInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const messageRefs = useRef({});

  // Enhanced channels with better categorization
  const channels = [
    {
      id: 'general',
      name: 'general',
      icon: '💬',
      description: 'General discussion',
      color: 'text-blue-500',
      bgColor: 'bg-blue-50',
      category: 'public',
      isPrivate: false
    },
    {
      id: 'tasks',
      name: 'tasks',
      icon: '📋',
      description: 'Task coordination',
      color: 'text-green-500',
      bgColor: 'bg-green-50',
      category: 'work',
      isPrivate: false
    },
    {
      id: 'expenses',
      name: 'expenses',
      icon: '💰',
      description: 'Financial discussions',
      color: 'text-purple-500',
      bgColor: 'bg-purple-50',
      category: 'finance',
      isPrivate: false
    },
    {
      id: 'announcements',
      name: 'announcements',
      icon: '📢',
      description: 'Important updates',
      color: 'text-orange-500',
      bgColor: 'bg-orange-50',
      category: 'official',
      isPrivate: false
    },
    {
      id: 'random',
      name: 'random',
      icon: '🎲',
      description: 'Random conversations',
      color: 'text-pink-500',
      bgColor: 'bg-pink-50',
      category: 'social',
      isPrivate: false
    },
    {
      id: 'urgent',
      name: 'urgent',
      icon: '🚨',
      description: 'Urgent matters only',
      color: 'text-red-500',
      bgColor: 'bg-red-50',
      category: 'priority',
      isPrivate: false
    }
  ];

  const emojiCategories = {
    'Recent': ['👍', '❤️', '😂', '😮', '😢', '😡', '🎉', '🔥'],
    'People': ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃', '😉', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗'],
    'Nature': ['🌱', '🌿', '🍀', '🌳', '🌲', '🌴', '🌵', '🌷', '🌸', '🌹', '🌺', '🌻', '🌼', '🌽'],
    'Objects': ['⚽', '🏀', '🏈', '⚾', '🎾', '🏐', '🏉', '🎱', '🏓', '🏸', '🥅', '🎯', '⛳'],
    'Symbols': ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓']
  };

  const formatOptions = [
    { label: 'Bold', syntax: '**text**', icon: 'B', shortcut: 'Ctrl+B' },
    { label: 'Italic', syntax: '*text*', icon: 'I', shortcut: 'Ctrl+I' },
    { label: 'Code', syntax: '`code`', icon: '</>', shortcut: 'Ctrl+Shift+C' },
    { label: 'Quote', syntax: '> quote', icon: '"', shortcut: 'Ctrl+Shift+>' },
    { label: 'List', syntax: '• item', icon: '•', shortcut: 'Ctrl+Shift+8' }
  ];

  // Enhanced initialization
  useEffect(() => {
    if (isOpen) {
      initializeChat();
      connectWebSocket();
      loadGroupMembers();
      loadDrafts();
      loadPinnedMessages();
      markChannelAsRead(activeChannel);
    }

    return () => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.close();
      }
      saveDrafts();
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      initializeChat();
      markChannelAsRead(activeChannel);
    }
  }, [activeChannel]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Enhanced search functionality
  useEffect(() => {
    if (searchQuery.length > 2) {
      performSearch();
    } else {
      setSearchResults([]);
    }
  }, [searchQuery]);

  const initializeChat = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${config.API_BASE_URL}/chat/messages/${activeChannel}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setMessages(data.messages || []);
        updateUnreadCount(activeChannel, 0);
      }
    } catch (error) {
      console.error('Error loading chat messages:', error);
    }
  };

  const connectWebSocket = () => {
    // Use the backend URL for WebSocket connection
    const wsUrl = process.env.NODE_ENV === 'production' 
      ? `wss://${window.location.host}`
      : 'ws://0.0.0.0:5000';

    try {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.close();
      }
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
          if (data.data.senderId !== user.id) {
            showNewMessageNotification(data.data);
          }
        } else {
          updateUnreadCount(data.data.channel, 1);
        }
        break;

      case 'user_typing':
        if (data.data.channel === activeChannel && data.data.userId !== user.id) {
          setTypingUsers(prev => new Set([...prev, data.data.userName]));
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

      case 'message_edited':
        if (data.data.channel === activeChannel) {
          setMessages(prev => prev.map(msg =>
            msg.id === data.data.messageId
              ? { ...msg, text: data.data.newText, edited: true }
              : msg
          ));
        }
        break;

      case 'message_deleted':
        if (data.data.channel === activeChannel) {
          setMessages(prev => prev.filter(msg => msg.id !== data.data.messageId));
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
        setOnlineMembers(prev => new Set([...prev, user.id]));
      }
    } catch (error) {
      console.error('Error loading group members:', error);
    }
  };

  const sendMessage = async () => {
    if (!inputValue.trim() && selectedFiles.length === 0 && !voiceBlob) return;

    const messageData = {
      text: inputValue.trim(),
      sender: user.name,
      senderId: user.id,
      channel: activeChannel,
      timestamp: new Date().toISOString(),
      type: voiceBlob ? 'voice' : selectedFiles.length > 0 ? 'file' : 'text',
      replyTo: replyingTo,
      files: selectedFiles,
      mentions: extractMentions(inputValue)
    };

    const tempId = `temp-${Date.now()}`;
    const tempMessage = { ...messageData, id: tempId, sending: true };

    setMessages(prev => [...prev, tempMessage]);
    setMessageStatus(prev => ({ ...prev, [tempId]: 'sending' }));

    // Clear inputs
    setInputValue('');
    setSelectedFiles([]);
    setReplyingTo(null);
    setVoiceBlob(null);
    saveDraft(activeChannel, '');

    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      
      Object.keys(messageData).forEach(key => {
        if (key === 'files') {
          selectedFiles.forEach(file => formData.append('files', file));
        } else if (key === 'mentions') {
          formData.append('mentions', JSON.stringify(messageData[key]));
        } else {
          formData.append(key, messageData[key]);
        }
      });

      if (voiceBlob) {
        formData.append('voice', voiceBlob, 'voice-note.wav');
      }

      const response = await fetch(`${config.API_BASE_URL}/chat/send`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      if (response.ok) {
        const result = await response.json();
        setMessages(prev => prev.map(msg =>
          msg.id === tempId ? { ...result.message, id: result.message.id } : msg
        ));
        setMessageStatus(prev => ({ ...prev, [result.message.id]: 'sent' }));
        delete messageStatus[tempId];
      } else {
        setMessages(prev => prev.filter(msg => msg.id !== tempId));
        setMessageStatus(prev => ({ ...prev, [tempId]: 'failed' }));
        showErrorMessage('Failed to send message. Please try again.');
      }
    } catch (error) {
      setMessages(prev => prev.filter(msg => msg.id !== tempId));
      setMessageStatus(prev => ({ ...prev, [tempId]: 'failed' }));
      console.error('Error sending message:', error);
    }
  };

  const handleTyping = useCallback(() => {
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

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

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
  }, [user.id, user.name, activeChannel]);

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

  const editMessage = async (messageId, newText) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`${config.API_BASE_URL}/chat/edit`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ messageId, text: newText, channel: activeChannel })
      });
      setEditingMessage(null);
    } catch (error) {
      console.error('Error editing message:', error);
    }
  };

  const deleteMessage = async (messageId) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`${config.API_BASE_URL}/chat/message/${messageId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    } catch (error) {
      console.error('Error deleting message:', error);
    }
  };

  const performSearch = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${config.API_BASE_URL}/chat/search/${activeChannel}?query=${encodeURIComponent(searchQuery)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setSearchResults(data.messages || []);
      }
    } catch (error) {
      console.error('Error searching messages:', error);
    }
  };

  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      
      const chunks = [];
      mediaRecorder.ondataavailable = (event) => {
        chunks.push(event.data);
      };
      
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/wav' });
        setVoiceBlob(blob);
        stream.getTracks().forEach(track => track.stop());
      };
      
      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error starting voice recording:', error);
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Utility functions
  const extractMentions = (text) => {
    const mentionRegex = /@(\w+)/g;
    const mentions = [];
    let match;
    while ((match = mentionRegex.exec(text)) !== null) {
      mentions.push(match[1]);
    }
    return mentions;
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
      'from-indigo-500 to-indigo-600',
      'from-teal-500 to-teal-600',
      'from-red-500 to-red-600'
    ];
    return colors[senderId % colors.length];
  };

  const updateUnreadCount = (channel, increment) => {
    setUnreadCounts(prev => ({
      ...prev,
      [channel]: (prev[channel] || 0) + increment
    }));
  };

  const markChannelAsRead = (channel) => {
    setUnreadCounts(prev => ({ ...prev, [channel]: 0 }));
    setLastSeen(prev => ({ ...prev, [channel]: new Date().toISOString() }));
  };

  const saveDraft = (channel, text) => {
    setDrafts(prev => ({ ...prev, [channel]: text }));
  };

  const loadDrafts = () => {
    const savedDrafts = localStorage.getItem('chatDrafts');
    if (savedDrafts) {
      setDrafts(JSON.parse(savedDrafts));
    }
  };

  const saveDrafts = () => {
    localStorage.setItem('chatDrafts', JSON.stringify(drafts));
  };

  const loadPinnedMessages = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${config.API_BASE_URL}/chat/pinned/${activeChannel}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setPinnedMessages(data.messages || []);
      } else {
        console.log('Pinned messages not available yet');
        setPinnedMessages([]);
      }
    } catch (error) {
      console.error('Error loading pinned messages:', error);
      setPinnedMessages([]);
    }
  };

  const showNewMessageNotification = (message) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(`New message from ${message.sender}`, {
        body: message.text,
        icon: '/favicon.ico'
      });
    }
  };

  const showErrorMessage = (text) => {
    setMessages(prev => [...prev, {
      id: `error-${Date.now()}`,
      text: `❌ ${text}`,
      sender: 'system',
      timestamp: new Date().toISOString(),
      isSystemMessage: true
    }]);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const insertFormatting = (syntax) => {
    const textarea = document.querySelector('textarea');
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = inputValue.substring(start, end);
    
    let formattedText;
    if (syntax.includes('text')) {
      formattedText = syntax.replace('text', selectedText || 'text');
    } else {
      formattedText = syntax + (selectedText || ' ');
    }
    
    const newValue = inputValue.substring(0, start) + formattedText + inputValue.substring(end);
    setInputValue(newValue);
    
    // Restore focus and cursor position
    setTimeout(() => {
      textarea.focus();
      const newCursorPos = start + formattedText.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  // Enhanced Message Component
  const MessageComponent = ({ message, index }) => {
    const [showReactions, setShowReactions] = useState(false);
    const [showMessageMenu, setShowMessageMenu] = useState(false);
    const isOwn = message.senderId === user.id;
    const prevMessage = messages[index - 1];
    const isFirstInGroup = !prevMessage || prevMessage.senderId !== message.senderId ||
      (new Date(message.timestamp) - new Date(prevMessage.timestamp)) > 300000;

    const messageStatus = messageStatus[message.id] || (isOwn ? 'sent' : null);

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`group relative ${isFirstInGroup ? 'mt-6' : 'mt-1'} px-4`}
        ref={el => messageRefs.current[message.id] = el}
      >
        <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} items-start space-x-3`}>
          {/* Enhanced Avatar */}
          {!isOwn && isFirstInGroup && (
            <motion.div 
              whileHover={{ scale: 1.1 }}
              className={`w-10 h-10 bg-gradient-to-br ${getMessageColor(message.senderId)} rounded-2xl flex items-center justify-center shadow-lg cursor-pointer relative`}
            >
              <span className="text-white text-sm font-bold">
                {message.sender?.charAt(0) || 'U'}
              </span>
              {onlineMembers.has(message.senderId) && (
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
              )}
            </motion.div>
          )}

          {!isOwn && !isFirstInGroup && <div className="w-10"></div>}

          <div className={`flex-1 max-w-[75%] ${isOwn ? 'flex justify-end' : ''}`}>
            {/* Enhanced Message Header */}
            {isFirstInGroup && (
              <div className={`flex items-center space-x-3 mb-2 ${isOwn ? 'justify-end' : ''}`}>
                {!isOwn && (
                  <>
                    <span className="text-sm font-bold text-gray-800 hover:text-blue-600 cursor-pointer">
                      {message.sender}
                    </span>
                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                      {formatTime(message.timestamp)}
                    </span>
                  </>
                )}
                {isOwn && (
                  <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                    {formatTime(message.timestamp)}
                  </span>
                )}
              </div>
            )}

            {/* Reply Indicator */}
            {message.replyTo && (
              <motion.div 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="mb-3 pl-4 border-l-3 border-blue-400 bg-blue-50 rounded-r-lg p-2"
              >
                <p className="text-xs text-blue-600 font-medium">
                  Replying to {message.replyTo.sender}
                </p>
                <p className="text-xs text-gray-600 italic truncate">
                  {message.replyTo.text.substring(0, 60)}...
                </p>
              </motion.div>
            )}

            {/* Enhanced Message Content */}
            <motion.div
              whileHover={{ scale: 1.02 }}
              className={`relative p-4 rounded-2xl transition-all duration-300 shadow-sm hover:shadow-md ${
                isOwn
                  ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white'
                  : message.isSystemMessage
                    ? 'bg-gradient-to-r from-gray-100 to-gray-200 text-gray-700 border border-gray-300'
                    : 'bg-white border border-gray-200 text-gray-800'
              } ${message.sending ? 'opacity-70' : ''}`}
              onMouseEnter={() => setShowReactions(true)}
              onMouseLeave={() => {
                setShowReactions(false);
                setShowMessageMenu(false);
              }}
            >
              {/* Message Actions Menu */}
              <div className={`absolute top-2 ${isOwn ? 'left-2' : 'right-2'} opacity-0 group-hover:opacity-100 transition-opacity`}>
                <button
                  onClick={() => setShowMessageMenu(!showMessageMenu)}
                  className={`p-1 rounded-lg hover:bg-black/10 ${isOwn ? 'text-white/70 hover:text-white' : 'text-gray-400 hover:text-gray-600'}`}
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                  </svg>
                </button>
                
                {showMessageMenu && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="absolute top-8 right-0 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-20 min-w-[120px]"
                  >
                    <button
                      onClick={() => setReplyingTo(message)}
                      className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                      </svg>
                      <span>Reply</span>
                    </button>
                    {isOwn && (
                      <>
                        <button
                          onClick={() => setEditingMessage(message.id)}
                          className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => deleteMessage(message.id)}
                          className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center space-x-2"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          <span>Delete</span>
                        </button>
                      </>
                    )}
                    <button
                      className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                      </svg>
                      <span>Save</span>
                    </button>
                  </motion.div>
                )}
              </div>

              {/* Message Content */}
              {editingMessage === message.id ? (
                <div className="space-y-2">
                  <textarea
                    defaultValue={message.text}
                    className="w-full p-2 border border-gray-300 rounded-lg resize-none"
                    rows="2"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        editMessage(message.id, e.target.value);
                      }
                    }}
                  />
                  <div className="flex space-x-2">
                    <button
                      onClick={() => editMessage(message.id, document.querySelector('textarea').value)}
                      className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditingMessage(null)}
                      className="px-3 py-1 bg-gray-500 text-white rounded text-sm hover:bg-gray-600"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-sm whitespace-pre-wrap leading-relaxed">
                    {message.text}
                  </p>
                  {message.edited && (
                    <span className={`text-xs ${isOwn ? 'text-white/70' : 'text-gray-500'} italic`}>
                      (edited)
                    </span>
                  )}
                </div>
              )}

              {/* File Attachments */}
              {message.files && message.files.length > 0 && (
                <div className="mt-3 space-y-2">
                  {message.files.map((file, idx) => (
                    <motion.div 
                      key={idx} 
                      whileHover={{ scale: 1.02 }}
                      className={`p-3 rounded-xl border-2 border-dashed transition-all cursor-pointer ${
                        isOwn ? 'bg-white/20 border-white/30 hover:bg-white/30' : 'bg-gray-50 border-gray-300 hover:bg-gray-100'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-lg ${isOwn ? 'bg-white/20' : 'bg-blue-100'}`}>
                          <svg className={`w-5 h-5 ${isOwn ? 'text-white' : 'text-blue-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                          </svg>
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">{file.name}</p>
                          <p className="text-xs opacity-75">{(file.size / 1024).toFixed(1)} KB</p>
                        </div>
                        <button className={`p-2 rounded-lg hover:bg-black/10 ${isOwn ? 'text-white/70' : 'text-gray-400'}`}>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Voice Message */}
              {message.type === 'voice' && (
                <div className="mt-3">
                  <div className={`flex items-center space-x-3 p-3 rounded-xl ${isOwn ? 'bg-white/20' : 'bg-gray-50'}`}>
                    <button className={`p-2 rounded-full ${isOwn ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-600'}`}>
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                      </svg>
                    </button>
                    <div className="flex-1">
                      <div className={`h-2 rounded-full ${isOwn ? 'bg-white/30' : 'bg-gray-300'}`}>
                        <div className={`h-full w-1/3 rounded-full ${isOwn ? 'bg-white' : 'bg-blue-500'}`}></div>
                      </div>
                      <p className="text-xs mt-1 opacity-75">0:15</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Enhanced Message Reactions */}
              {message.reactions && Object.keys(message.reactions).length > 0 && (
                <div className="flex flex-wrap gap-1 mt-3">
                  {Object.entries(message.reactions).map(([emoji, users]) => (
                    <motion.button
                      key={emoji}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => addReaction(message.id, emoji)}
                      className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs transition-all shadow-sm ${
                        users.includes(user.id)
                          ? 'bg-blue-100 text-blue-800 border border-blue-300 ring-2 ring-blue-200'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200'
                      }`}
                    >
                      <span className="text-sm">{emoji}</span>
                      <span className="font-medium">{users.length}</span>
                    </motion.button>
                  ))}
                </div>
              )}

              {/* Quick Reaction Buttons */}
              <AnimatePresence>
                {showReactions && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.8, y: 10 }}
                    className={`absolute ${isOwn ? 'left-0 -translate-x-full' : 'right-0 translate-x-full'} top-0 flex space-x-1 bg-white rounded-2xl shadow-lg border border-gray-200 p-2 z-10`}
                  >
                    {Object.values(emojiCategories)[0].slice(0, 6).map(emoji => (
                      <motion.button
                        key={emoji}
                        whileHover={{ scale: 1.2 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => addReaction(message.id, emoji)}
                        className="p-2 hover:bg-gray-100 rounded-xl transition-colors text-lg"
                      >
                        {emoji}
                      </motion.button>
                    ))}
                    <button
                      onClick={() => setShowEmojiPicker(true)}
                      className="p-2 hover:bg-gray-100 rounded-xl transition-colors text-gray-500"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Message Status */}
            {isOwn && messageStatus && (
              <div className={`text-xs mt-1 flex items-center space-x-1 ${
                messageStatus === 'sent' ? 'text-green-500' : 
                messageStatus === 'sending' ? 'text-blue-500' : 'text-red-500'
              }`}>
                {messageStatus === 'sent' && (
                  <>
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    <span>Sent</span>
                  </>
                )}
                {messageStatus === 'sending' && (
                  <>
                    <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin"></div>
                    <span>Sending...</span>
                  </>
                )}
                {messageStatus === 'failed' && (
                  <>
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                    <span>Failed</span>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    );
  };

  if (!isOpen) return null;

  const activeChannelData = channels.find(c => c.id === activeChannel);

  // Prevent rendering if essential data is missing
  if (!user || !activeChannelData) {
    return (
      <div className="fixed inset-4 bg-white rounded-3xl shadow-2xl border border-gray-200 z-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading chat system...</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="fixed inset-4 bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-gray-200/60 z-50 flex overflow-hidden"
    >
      {/* Enhanced Sidebar */}
      <div className="w-80 bg-gradient-to-b from-gray-50 to-gray-100 flex flex-col border-r border-gray-200/60">
        {/* Enhanced Header */}
        <div className="p-6 border-b border-gray-200/60">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <motion.div 
                whileHover={{ rotate: 360 }}
                transition={{ duration: 0.5 }}
                className="w-12 h-12 bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg"
              >
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </motion.div>
              <div>
                <h2 className="text-lg font-bold text-gray-800">BroBoard Chat</h2>
                <p className="text-sm text-gray-500 flex items-center space-x-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>{onlineMembers.size} online</span>
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setShowSearch(!showSearch)}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded-xl transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded-xl transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </motion.button>
            </div>
          </div>

          {/* Enhanced Search */}
          <AnimatePresence>
            {showSearch && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="mb-6 overflow-hidden"
              >
                <div className="relative">
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Search messages, files, or people..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 text-sm bg-white/90 backdrop-blur-sm"
                  />
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    >
                      <svg className="h-4 w-4 text-gray-400 hover:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
                
                {/* Search Results */}
                {searchResults.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-3 bg-white rounded-xl shadow-lg border border-gray-200 max-h-60 overflow-y-auto"
                  >
                    {searchResults.map((result, index) => (
                      <div key={index} className="p-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0">
                        <div className="flex items-start space-x-3">
                          <div className={`w-8 h-8 bg-gradient-to-br ${getMessageColor(result.senderId)} rounded-lg flex items-center justify-center`}>
                            <span className="text-white text-xs font-bold">
                              {result.sender?.charAt(0) || 'U'}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900">{result.sender}</p>
                            <p className="text-sm text-gray-600 truncate">{result.text}</p>
                            <p className="text-xs text-gray-400">{formatTime(result.timestamp)}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Enhanced Channels */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wide">Channels</h3>
              <button className="text-xs text-blue-600 hover:text-blue-800 font-medium">
                + Add
              </button>
            </div>
            
            {channels.map(channel => (
              <motion.button
                key={channel.id}
                whileHover={{ x: 4, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveChannel(channel.id)}
                className={`w-full flex items-center space-x-3 p-3 rounded-xl text-left transition-all duration-200 relative ${
                  activeChannel === channel.id
                    ? `${channel.bgColor} ${channel.color} shadow-lg border border-current/20 ring-2 ring-current/10`
                    : 'text-gray-700 hover:bg-white/70 hover:shadow-sm'
                }`}
              >
                <span className="text-lg">{channel.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <p className="font-semibold text-sm"># {channel.name}</p>
                    {channel.isPrivate && (
                      <svg className="w-3 h-3 opacity-60" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </div>
                  <p className={`text-xs truncate ${
                    activeChannel === channel.id ? 'opacity-80' : 'text-gray-500'
                  }`}>
                    {channel.description}
                  </p>
                </div>
                
                {/* Unread Badge */}
                {unreadCounts[channel.id] > 0 && activeChannel !== channel.id && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full min-w-[20px] text-center"
                  >
                    {unreadCounts[channel.id] > 99 ? '99+' : unreadCounts[channel.id]}
                  </motion.div>
                )}
                
                {/* Active Indicator */}
                {activeChannel === channel.id && (
                  <motion.div
                    layoutId="activeChannel"
                    className="absolute left-0 top-1/2 transform -translate-y-1/2 w-1 h-8 bg-current rounded-r-full"
                  />
                )}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Enhanced Members Section */}
        <div className="flex-1 p-6 overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wide">
              Members
            </h3>
            <div className="flex items-center space-x-2">
              <span className="text-xs text-gray-400 bg-gray-200 px-2 py-1 rounded-full">
                {onlineMembers.size}/{groupMembers.length}
              </span>
              <button className="text-xs text-blue-600 hover:text-blue-800 font-medium">
                Invite
              </button>
            </div>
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
                  whileHover={{ x: 4, scale: 1.02 }}
                  className="flex items-center space-x-3 p-3 rounded-xl hover:bg-white/60 transition-all cursor-pointer group"
                >
                  <div className="relative">
                    <motion.div 
                      whileHover={{ scale: 1.1 }}
                      className={`w-10 h-10 bg-gradient-to-br ${getMessageColor(member.id)} rounded-xl flex items-center justify-center shadow-md`}
                    >
                      <span className="text-white text-sm font-bold">
                        {member.name.charAt(0)}
                      </span>
                    </motion.div>
                    <motion.div 
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white shadow-sm ${
                        onlineMembers.has(member.id) ? 'bg-green-500' : 'bg-gray-400'
                      }`}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">{member.name}</p>
                    <p className="text-xs text-gray-500 flex items-center space-x-1">
                      {onlineMembers.has(member.id) ? (
                        <>
                          <span className="text-green-600">●</span>
                          <span>Active now</span>
                        </>
                      ) : (
                        <>
                          <span className="text-gray-400">●</span>
                          <span>Away</span>
                        </>
                      )}
                    </p>
                  </div>
                  {member.id === user.id && (
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium">You</span>
                  )}
                  
                  {/* Member Actions */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity flex space-x-1">
                    <button className="p-1 hover:bg-gray-200 rounded-lg">
                      <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                    </button>
                  </div>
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
              <motion.div 
                whileHover={{ scale: 1.1, rotate: 5 }}
                className={`w-14 h-14 ${activeChannelData.bgColor} rounded-2xl flex items-center justify-center shadow-lg`}
              >
                <span className="text-3xl">{activeChannelData.icon}</span>
              </motion.div>
              <div>
                <div className="flex items-center space-x-3">
                  <h3 className="text-2xl font-bold text-gray-800">
                    #{activeChannelData.name}
                  </h3>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                      {messages.length} messages
                    </span>
                    <span className="text-sm text-green-600 bg-green-100 px-3 py-1 rounded-full flex items-center space-x-1">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span>{onlineMembers.size} online</span>
                    </span>
                  </div>
                </div>
                <p className="text-sm text-gray-600 mt-1">{activeChannelData.description}</p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                className="p-3 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
                title="Call"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setShowThreads(!showThreads)}
                className="p-3 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
                title="Threads"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                className="p-3 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
                title="More options"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                </svg>
              </motion.button>
            </div>
          </div>
        </div>

        {/* Enhanced Messages Area */}
        <div className="flex-1 overflow-y-auto bg-gradient-to-b from-white via-gray-50/30 to-white">
          {/* Reply indicator */}
          <AnimatePresence>
            {replyingTo && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="mx-6 mt-4 p-4 bg-blue-50 border border-blue-200 rounded-xl"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                      </svg>
                      <span className="text-sm text-blue-800 font-medium">Replying to {replyingTo.sender}</span>
                    </div>
                    <p className="text-sm text-blue-600 bg-white/60 p-2 rounded-lg">{replyingTo.text.substring(0, 100)}...</p>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setReplyingTo(null)}
                    className="text-blue-500 hover:text-blue-700 ml-3 p-1"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Pinned Messages */}
          {pinnedMessages.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mx-6 mt-4 bg-yellow-50 border border-yellow-200 rounded-xl p-4"
            >
              <div className="flex items-center space-x-2 mb-2">
                <svg className="w-4 h-4 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
                <span className="text-sm font-medium text-yellow-800">Pinned Messages</span>
              </div>
              <div className="space-y-2">
                {pinnedMessages.slice(0, 2).map((msg, idx) => (
                  <div key={idx} className="text-sm text-yellow-700 bg-white/60 p-2 rounded-lg">
                    <span className="font-medium">{msg.sender}:</span> {msg.text.substring(0, 60)}...
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Messages */}
          <div className="py-4">
            {messages.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center justify-center h-64 text-gray-500"
              >
                <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-700 mb-2">Welcome to #{activeChannelData.name}!</h3>
                <p className="text-center text-gray-500 max-w-md">
                  This is the beginning of your conversation in this channel. Start the discussion by sending your first message.
                </p>
              </motion.div>
            ) : (
              messages.map((message, index) => (
                <MessageComponent key={message.id || index} message={message} index={index} />
              ))
            )}
          </div>

          {/* Enhanced Typing Indicator */}
          {typingUsers.size > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center space-x-3 mx-6 mb-4"
            >
              <div className="flex items-center space-x-2">
                <div className="flex space-x-1">
                  <motion.div
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
                    className="w-2 h-2 bg-blue-500 rounded-full"
                  />
                  <motion.div
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }}
                    className="w-2 h-2 bg-blue-500 rounded-full"
                  />
                  <motion.div
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 0.6, repeat: Infinity, delay: 0.4 }}
                    className="w-2 h-2 bg-blue-500 rounded-full"
                  />
                </div>
                <span className="text-sm text-gray-600 font-medium">
                  {Array.from(typingUsers).length === 1
                    ? `${Array.from(typingUsers)[0]} is typing...`
                    : `${Array.from(typingUsers).slice(0, 2).join(', ')} ${Array.from(typingUsers).length > 2 ? `and ${Array.from(typingUsers).length - 2} others` : ''} are typing...`
                  }
                </span>
              </div>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Enhanced Input Area */}
        <div className="p-6 border-t border-gray-200/60 bg-white/90 backdrop-blur-sm">
          {/* File preview */}
          <AnimatePresence>
            {selectedFiles.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4 p-4 bg-gray-50 rounded-xl border border-gray-200"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-semibold text-gray-700 flex items-center space-x-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                    </svg>
                    <span>Attachments ({selectedFiles.length})</span>
                  </span>
                  <button
                    onClick={() => setSelectedFiles([])}
                    className="text-gray-500 hover:text-gray-700 p-1"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {selectedFiles.map((file, index) => (
                    <motion.div 
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-center space-x-3 p-3 bg-white rounded-lg border border-gray-200"
                    >
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
                        <p className="text-xs text-gray-500">{(file.size / 1024).toFixed(1)} KB</p>
                      </div>
                      <button
                        onClick={() => setSelectedFiles(files => files.filter((_, i) => i !== index))}
                        className="text-gray-400 hover:text-red-500 p-1"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Voice Note Preview */}
          <AnimatePresence>
            {voiceBlob && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4 p-4 bg-purple-50 rounded-xl border border-purple-200"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <svg className="w-5 h-5 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-purple-800">Voice message recorded</p>
                      <p className="text-xs text-purple-600">Ready to send</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setVoiceBlob(null)}
                    className="text-purple-500 hover:text-purple-700 p-1"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Formatting Toolbar */}
          <AnimatePresence>
            {showFormatting && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4 p-3 bg-gray-50 rounded-xl border border-gray-200"
              >
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-medium text-gray-700">Format:</span>
                  {formatOptions.map((option, index) => (
                    <motion.button
                      key={index}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => insertFormatting(option.syntax)}
                      className="px-3 py-1 bg-white border border-gray-300 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                      title={`${option.label} (${option.shortcut})`}
                    >
                      {option.icon}
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-end space-x-3">
            {/* Enhanced Input Field */}
            <div className="flex-1 relative">
              <div className="relative">
                <textarea
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    handleTyping();
                    saveDraft(activeChannel, e.target.value);
                  }}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder={`Message #${activeChannelData.name}${replyingTo ? ' (replying)' : ''}...`}
                  className="w-full px-4 py-4 pr-16 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 text-sm bg-white/90 backdrop-blur-sm resize-none min-h-[56px] max-h-32 transition-all duration-200"
                  rows="1"
                  style={{ height: 'auto' }}
                  onInput={(e) => {
                    e.target.style.height = 'auto';
                    e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px';
                  }}
                />

                {/* Input Actions */}
                <div className="absolute right-4 bottom-4 flex items-center space-x-1">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={(e) => setSelectedFiles(Array.from(e.target.files))}
                    multiple
                    className="hidden"
                  />

                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setShowFormatting(!showFormatting)}
                    className="p-2 text-gray-400 hover:text-gray-600 transition-colors rounded-lg hover:bg-gray-100"
                    title="Text formatting"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2 text-gray-400 hover:text-gray-600 transition-colors rounded-lg hover:bg-gray-100"
                    title="Attach files"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                    </svg>
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    className="p-2 text-gray-400 hover:text-gray-600 transition-colors rounded-lg hover:bg-gray-100"
                    title="Add emoji"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h.01M15 14h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
                    className={`p-2 transition-colors rounded-lg ${
                      isRecording 
                        ? 'text-red-500 bg-red-100 hover:bg-red-200' 
                        : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                    }`}
                    title={isRecording ? "Stop recording" : "Record voice message"}
                  >
                    {isRecording ? (
                      <motion.svg 
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ duration: 1, repeat: Infinity }}
                        className="w-4 h-4" 
                        fill="currentColor" 
                        viewBox="0 0 20 20"
                      >
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" clipRule="evenodd" />
                      </motion.svg>
                    ) : (
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
                      </svg>
                    )}
                  </motion.button>
                </div>
              </div>

              {/* Character count */}
              {inputValue.length > 1800 && (
                <div className="absolute -top-6 right-0 text-xs text-gray-500">
                  {inputValue.length}/2000
                </div>
              )}
            </div>

            {/* Enhanced Send Button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={sendMessage}
              disabled={!inputValue.trim() && selectedFiles.length === 0 && !voiceBlob}
              className={`px-6 py-4 rounded-2xl transition-all duration-300 font-semibold shadow-lg flex items-center space-x-2 ${
                inputValue.trim() || selectedFiles.length > 0 || voiceBlob
                  ? 'bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white shadow-blue-500/25'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              <span>Send</span>
              <motion.svg 
                animate={inputValue.trim() ? { x: [0, 2, 0] } : {}}
                transition={{ duration: 0.5, repeat: Infinity }}
                className="w-4 h-4" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </motion.svg>
            </motion.button>
          </div>

          {/* Enhanced Emoji Picker */}
          <AnimatePresence>
            {showEmojiPicker && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.9 }}
                className="absolute bottom-24 right-6 bg-white rounded-3xl shadow-2xl border border-gray-200 p-6 z-20 w-80"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-gray-800">Emojis</h3>
                  <button
                    onClick={() => setShowEmojiPicker(false)}
                    className="text-gray-500 hover:text-gray-700 p-1"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="space-y-4">
                  {Object.entries(emojiCategories).map(([category, emojis]) => (
                    <div key={category}>
                      <h4 className="text-sm font-semibold text-gray-600 mb-2">{category}</h4>
                      <div className="grid grid-cols-8 gap-1">
                        {emojis.map(emoji => (
                          <motion.button
                            key={emoji}
                            whileHover={{ scale: 1.2 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => {
                              setInputValue(prev => prev + emoji);
                              setShowEmojiPicker(false);
                            }}
                            className="p-2 text-xl hover:bg-gray-100 rounded-lg transition-colors"
                          >
                            {emoji}
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Enhanced Status and Hints */}
          <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center space-x-4">
              <span className="flex items-center space-x-1">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span>Press Enter to send, Shift+Enter for new line</span>
              </span>
              
              <span className="flex items-center space-x-1">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                <span>Use ** for bold, * for italic</span>
              </span>
            </div>
            
            <div className="flex items-center space-x-4">
              {inputValue.length > 0 && (
                <span className={inputValue.length > 1800 ? 'text-orange-500' : ''}>
                  {inputValue.length} characters
                </span>
              )}
              
              {drafts[activeChannel] && !inputValue && (
                <button
                  onClick={() => setInputValue(drafts[activeChannel])}
                  className="text-blue-500 hover:text-blue-600 font-medium"
                >
                  Restore draft
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ChatSystem;
