const express = require('express');
const CustomField = require('../models/CustomField');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

// @desc    Get all custom fields for group
// @route   GET /api/custom-fields
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userGroupCode = req.user.group_code;
    
    if (!userGroupCode) {
      return res.status(400).json({
        success: false,
        error: 'User must be in a group to access custom fields'
      });
    }

    const customFields = await CustomField.findByGroupCode(userGroupCode);

    res.json({
      success: true,
      data: customFields
    });
  } catch (error) {
    console.error('Error fetching custom fields:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch custom fields'
    });
  }
});

// @desc    Create a new custom field
// @route   POST /api/custom-fields
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      name,
      fieldType,
      options,
      isRequired,
      defaultValue,
      showInCard,
      isFilterable,
      fieldOrder
    } = req.body;

    const userId = req.user.id;
    const userGroupCode = req.user.group_code;

    if (!name || !fieldType) {
      return res.status(400).json({
        success: false,
        error: 'Name and field type are required'
      });
    }

    if (!userGroupCode) {
      return res.status(400).json({
        success: false,
        error: 'User must be in a group to create custom fields'
      });
    }

    const fieldData = {
      groupCode: userGroupCode,
      name,
      fieldType,
      options,
      isRequired,
      defaultValue,
      showInCard,
      isFilterable,
      fieldOrder,
      createdBy: userId
    };

    const customField = await CustomField.create(fieldData);

    res.status(201).json({
      success: true,
      message: 'Custom field created successfully',
      data: customField
    });
  } catch (error) {
    console.error('Error creating custom field:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create custom field'
    });
  }
});

// @desc    Update a custom field
// @route   PUT /api/custom-fields/:id
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const userId = req.user.id;

    // Check if field exists and user has permission
    const existingField = await CustomField.findById(id);
    if (!existingField) {
      return res.status(404).json({
        success: false,
        error: 'Custom field not found'
      });
    }

    if (existingField.created_by !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this custom field'
      });
    }

    const updatedField = await CustomField.updateById(id, updates);

    res.json({
      success: true,
      message: 'Custom field updated successfully',
      data: updatedField
    });
  } catch (error) {
    console.error('Error updating custom field:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update custom field'
    });
  }
});

// @desc    Delete a custom field
// @route   DELETE /api/custom-fields/:id
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Check if field exists and user has permission
    const existingField = await CustomField.findById(id);
    if (!existingField) {
      return res.status(404).json({
        success: false,
        error: 'Custom field not found'
      });
    }

    if (existingField.created_by !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to delete this custom field'
      });
    }

    await CustomField.deleteById(id);

    res.json({
      success: true,
      message: 'Custom field deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting custom field:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete custom field'
    });
  }
});

// @desc    Set task custom field value
// @route   POST /api/custom-fields/task-values
router.post('/task-values', authenticateToken, async (req, res) => {
  try {
    const { taskId, customFieldId, value } = req.body;

    if (!taskId || !customFieldId) {
      return res.status(400).json({
        success: false,
        error: 'Task ID and custom field ID are required'
      });
    }

    const fieldValue = await CustomField.setTaskFieldValue(taskId, customFieldId, value);

    res.json({
      success: true,
      message: 'Custom field value set successfully',
      data: fieldValue
    });
  } catch (error) {
    console.error('Error setting custom field value:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to set custom field value'
    });
  }
});

// @desc    Get task custom field values
// @route   GET /api/custom-fields/task-values/:taskId
router.get('/task-values/:taskId', authenticateToken, async (req, res) => {
  try {
    const { taskId } = req.params;

    const fieldValues = await CustomField.getTaskFieldValues(taskId);

    res.json({
      success: true,
      data: fieldValues
    });
  } catch (error) {
    console.error('Error fetching task custom field values:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch custom field values'
    });
  }
});

module.exports = router;