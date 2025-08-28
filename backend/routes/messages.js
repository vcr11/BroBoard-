
const express = require('express');
const Message = require('../models/Message');
const protect = require('../middleware/auth');

const router = express.Router();

// @desc    Send a message
// @route   POST /api/messages
router.post('/', protect, async (req, res) => {
  try {
    const { receiverId, content, messageType, relatedId, relatedType } = req.body;
    const senderId = req.user._id || req.user.id;

    const messageData = {
      senderId,
      receiverId,
      groupCode: req.user.group_code,
      content,
      messageType: messageType || 'direct',
      relatedId,
      relatedType
    };

    const message = await Message.create(messageData);

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: message
    });
  } catch (error) {
    console.error('❌ Send message error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send message'
    });
  }
});

// @desc    Get group messages
// @route   GET /api/messages/group
router.get('/group', protect, async (req, res) => {
  try {
    const messages = await Message.findByGroupCode(req.user.group_code);

    res.json({
      success: true,
      messages
    });
  } catch (error) {
    console.error('❌ Get messages error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve messages'
    });
  }
});

// @desc    Get messages for a specific task/expense
// @route   GET /api/messages/:relatedType/:relatedId
router.get('/:relatedType/:relatedId', protect, async (req, res) => {
  try {
    const { relatedType, relatedId } = req.params;
    const messages = await Message.findByRelated(relatedId, relatedType);

    res.json({
      success: true,
      messages
    });
  } catch (error) {
    console.error('❌ Get related messages error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve messages'
    });
  }
});

// @desc    Mark message as read
// @route   PUT /api/messages/:id/read
router.put('/:id/read', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;

    const message = await Message.markAsRead(id, userId);

    res.json({
      success: true,
      message: 'Message marked as read',
      data: message
    });
  } catch (error) {
    console.error('❌ Mark message as read error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to mark message as read'
    });
  }
});

module.exports = router;
