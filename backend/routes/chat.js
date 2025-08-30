
const express = require('express');
const protect = require('../middleware/auth');
const Chat = require('../models/Chat');
const websocketService = require('../services/websocketService');

const router = express.Router();

// @desc    Get chat messages for a channel
// @route   GET /api/chat/messages/:channel
router.get('/messages/:channel', protect, async (req, res) => {
  try {
    const { channel } = req.params;
    const userId = req.user.id;
    
    // Get user's group code
    const User = require('../models/User');
    const user = await User.findById(userId);
    
    if (!user || !user.group_code) {
      return res.status(400).json({
        success: false,
        error: 'User is not in any group'
      });
    }

    const messages = await Chat.getChannelMessages(user.group_code, channel, 50);

    res.json({
      success: true,
      messages: messages || []
    });
  } catch (error) {
    console.error('❌ Get chat messages error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load messages'
    });
  }
});

// @desc    Send a chat message
// @route   POST /api/chat/send
router.post('/send', protect, async (req, res) => {
  try {
    const { text, channel, type = 'text', files = [], replyToId } = req.body;
    const userId = req.user.id;
    
    // Allow empty text if files are present
    if ((!text || !text.trim()) && (!files || files.length === 0)) {
      return res.status(400).json({
        success: false,
        error: 'Message text or files are required'
      });
    }

    // Get user's group code
    const User = require('../models/User');
    const user = await User.findById(userId);
    
    if (!user || !user.group_code) {
      return res.status(400).json({
        success: false,
        error: 'User is not in any group'
      });
    }

    const messageData = {
      text: text ? text.trim() : '',
      sender: user.name,
      senderId: userId,
      channel: channel || 'general',
      groupCode: user.group_code,
      type,
      timestamp: new Date().toISOString(),
      files: files || [],
      replyToId: replyToId || null
    };

    // Save message to database
    const savedMessage = await Chat.createMessage(messageData);

    // Broadcast to group members via WebSocket
    websocketService.notifyGroup(user.group_code, {
      type: 'chat_message',
      data: savedMessage
    }, userId);

    res.json({
      success: true,
      message: savedMessage
    });
  } catch (error) {
    console.error('❌ Send chat message error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send message'
    });
  }
});

// @desc    Delete a chat message
// @route   DELETE /api/chat/message/:messageId
router.delete('/message/:messageId', protect, async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.id;

    const message = await Chat.findById(messageId);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        error: 'Message not found'
      });
    }

    // Check if user owns the message or is admin
    if (message.sender_id !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to delete this message'
      });
    }

    await Chat.deleteById(messageId);

    // Notify group members
    const User = require('../models/User');
    const user = await User.findById(userId);
    
    if (user && user.group_code) {
      websocketService.notifyGroup(user.group_code, {
        type: 'chat_message_deleted',
        data: { messageId }
      }, userId);
    }

    res.json({
      success: true,
      message: 'Message deleted successfully'
    });
  } catch (error) {
    console.error('❌ Delete chat message error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete message'
    });
  }
});

// @desc    Add reaction to message
// @route   POST /api/chat/reaction
router.post('/reaction', protect, async (req, res) => {
  try {
    const { messageId, emoji, channel } = req.body;
    const userId = req.user.id;
    
    if (!messageId || !emoji) {
      return res.status(400).json({
        success: false,
        error: 'Message ID and emoji are required'
      });
    }

    // Get user's group code
    const User = require('../models/User');
    const user = await User.findById(userId);
    
    if (!user || !user.group_code) {
      return res.status(400).json({
        success: false,
        error: 'User is not in any group'
      });
    }

    // Add reaction (this would be implemented in your Chat model)
    const updatedMessage = await Chat.addReaction(messageId, userId, emoji);

    // Broadcast reaction update
    websocketService.notifyGroup(user.group_code, {
      type: 'message_reaction',
      data: {
        messageId,
        reactions: updatedMessage.reactions,
        channel
      }
    }, userId);

    res.json({
      success: true,
      message: 'Reaction added successfully'
    });
  } catch (error) {
    console.error('❌ Add reaction error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add reaction'
    });
  }
});

// @desc    Search messages in channel
// @route   GET /api/chat/search/:channel
router.get('/search/:channel', protect, async (req, res) => {
  try {
    const { channel } = req.params;
    const { query, limit = 20 } = req.query;
    const userId = req.user.id;
    
    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required'
      });
    }

    // Get user's group code
    const User = require('../models/User');
    const user = await User.findById(userId);
    
    if (!user || !user.group_code) {
      return res.status(400).json({
        success: false,
        error: 'User is not in any group'
      });
    }

    const messages = await Chat.searchMessages(user.group_code, channel, query, limit);

    res.json({
      success: true,
      messages: messages || []
    });
  } catch (error) {
    console.error('❌ Search messages error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to search messages'
    });
  }
});

// @desc    Get pinned messages for channel
// @route   GET /api/chat/pinned/:channel
router.get('/pinned/:channel', protect, async (req, res) => {
  try {
    const { channel } = req.params;
    const userId = req.user.id;
    
    // Get user's group code
    const User = require('../models/User');
    const user = await User.findById(userId);
    
    if (!user || !user.group_code) {
      return res.status(400).json({
        success: false,
        error: 'User is not in any group'
      });
    }

    // For now, return empty pinned messages array
    // This can be enhanced later to store actual pinned messages
    const pinnedMessages = [];

    res.json({
      success: true,
      messages: pinnedMessages
    });
  } catch (error) {
    console.error('❌ Get pinned messages error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load pinned messages'
    });
  }
});

// @desc    Get chat channels for group
// @route   GET /api/chat/channels
router.get('/channels', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get user's group code
    const User = require('../models/User');
    const user = await User.findById(userId);
    
    if (!user || !user.group_code) {
      return res.status(400).json({
        success: false,
        error: 'User is not in any group'
      });
    }

    // Return predefined channels for now
    const channels = [
      { id: 'general', name: 'General', icon: '💬', description: 'General discussion' },
      { id: 'tasks', name: 'Tasks', icon: '📋', description: 'Task coordination' },
      { id: 'expenses', name: 'Expenses', icon: '💰', description: 'Financial discussions' },
      { id: 'announcements', name: 'Announcements', icon: '📢', description: 'Important updates' }
    ];

    res.json({
      success: true,
      channels
    });
  } catch (error) {
    console.error('❌ Get chat channels error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load channels'
    });
  }
});

module.exports = router;
