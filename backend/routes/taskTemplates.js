const express = require('express');
const TaskTemplate = require('../models/TaskTemplate');
const Task = require('../models/Task');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

// @desc    Get all task templates for group
// @route   GET /api/task-templates
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userGroupCode = req.user.group_code;
    const { scope } = req.query;
    
    if (!userGroupCode) {
      return res.status(400).json({
        success: false,
        error: 'User must be in a group to access templates'
      });
    }

    const templates = await TaskTemplate.findByGroupCode(userGroupCode, scope);

    res.json({
      success: true,
      data: templates
    });
  } catch (error) {
    console.error('Error fetching task templates:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch task templates'
    });
  }
});

// @desc    Get task template by ID
// @route   GET /api/task-templates/:id
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const template = await TaskTemplate.findById(id);
    
    if (!template) {
      return res.status(404).json({
        success: false,
        error: 'Template not found'
      });
    }

    // Check if user has access to this template
    if (template.group_code !== req.user.group_code) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access this template'
      });
    }

    res.json({
      success: true,
      data: template
    });
  } catch (error) {
    console.error('Error fetching task template:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch task template'
    });
  }
});

// @desc    Create a new task template
// @route   POST /api/task-templates
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      name,
      description,
      scope,
      visibility,
      defaultTitle,
      defaultDescription,
      defaultPriority,
      defaultDueTime,
      defaultDueWindowStart,
      defaultDueWindowEnd,
      recurrenceType,
      recurrenceConfig,
      autoAssign,
      customFields
    } = req.body;

    const userId = req.user.id;
    const userGroupCode = req.user.group_code;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Template name is required'
      });
    }

    if (!userGroupCode) {
      return res.status(400).json({
        success: false,
        error: 'User must be in a group to create templates'
      });
    }

    const templateData = {
      name,
      description,
      groupCode: userGroupCode,
      scope,
      visibility,
      defaultTitle,
      defaultDescription,
      defaultPriority,
      defaultDueTime,
      defaultDueWindowStart,
      defaultDueWindowEnd,
      recurrenceType,
      recurrenceConfig,
      autoAssign,
      createdBy: userId,
      customFields
    };

    const template = await TaskTemplate.create(templateData);

    res.status(201).json({
      success: true,
      message: 'Task template created successfully',
      data: template
    });
  } catch (error) {
    console.error('Error creating task template:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create task template'
    });
  }
});

// @desc    Update a task template
// @route   PUT /api/task-templates/:id
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const userId = req.user.id;

    // Check if template exists and user has permission
    const existingTemplate = await TaskTemplate.findById(id);
    if (!existingTemplate) {
      return res.status(404).json({
        success: false,
        error: 'Template not found'
      });
    }

    if (existingTemplate.created_by !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this template'
      });
    }

    // Handle custom fields separately
    if (updates.customFields) {
      await TaskTemplate.setTemplateCustomFields(id, updates.customFields);
      delete updates.customFields;
    }

    const updatedTemplate = await TaskTemplate.updateById(id, updates);

    res.json({
      success: true,
      message: 'Task template updated successfully',
      data: updatedTemplate
    });
  } catch (error) {
    console.error('Error updating task template:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update task template'
    });
  }
});

// @desc    Delete a task template
// @route   DELETE /api/task-templates/:id
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Check if template exists and user has permission
    const existingTemplate = await TaskTemplate.findById(id);
    if (!existingTemplate) {
      return res.status(404).json({
        success: false,
        error: 'Template not found'
      });
    }

    if (existingTemplate.created_by !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to delete this template'
      });
    }

    await TaskTemplate.deleteById(id);

    res.json({
      success: true,
      message: 'Task template deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting task template:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete task template'
    });
  }
});

// @desc    Create task from template
// @route   POST /api/task-templates/:id/create-task
router.post('/:id/create-task', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { customFieldValues, overrides } = req.body;
    const userId = req.user.id;

    const template = await TaskTemplate.findById(id);
    if (!template) {
      return res.status(404).json({
        success: false,
        error: 'Template not found'
      });
    }

    // Check if user has access to this template
    if (template.group_code !== req.user.group_code) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to use this template'
      });
    }

    // Create task from template
    const taskData = {
      title: overrides?.title || template.default_title,
      description: overrides?.description || template.default_description,
      priority: overrides?.priority || template.default_priority,
      dueDate: overrides?.dueDate || null,
      dueTime: overrides?.dueTime || template.default_due_time,
      dueWindowStart: overrides?.dueWindowStart || template.default_due_window_start,
      dueWindowEnd: overrides?.dueWindowEnd || template.default_due_window_end,
      createdBy: userId,
      groupCode: template.group_code,
      parentTemplateId: template.id,
      autoAssigned: template.auto_assign,
      customFieldValues: customFieldValues || []
    };

    const task = await Task.create(taskData);

    // Auto-assign if enabled
    if (template.auto_assign) {
      try {
        const autoAssignResponse = await fetch(`${process.env.API_URL || 'http://localhost:5000'}/api/auto-assign/run`, {
          method: 'POST',
          headers: {
            'Authorization': req.headers.authorization,
            'Content-Type': 'application/json'
          }
        });
      } catch (assignError) {
        console.warn('Auto-assignment failed:', assignError);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Task created from template successfully',
      data: task
    });
  } catch (error) {
    console.error('Error creating task from template:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create task from template'
    });
  }
});

// @desc    Generate recurring tasks from template
// @route   POST /api/task-templates/:id/generate-recurring
router.post('/:id/generate-recurring', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.body;
    const userId = req.user.id;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Start date and end date are required'
      });
    }

    const template = await TaskTemplate.findById(id);
    if (!template) {
      return res.status(404).json({
        success: false,
        error: 'Template not found'
      });
    }

    // Check if user has access to this template
    if (template.group_code !== req.user.group_code) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to use this template'
      });
    }

    const tasks = await TaskTemplate.generateRecurringTasks(id, startDate, endDate);

    // Auto-assign if enabled
    if (template.auto_assign && tasks.length > 0) {
      try {
        const autoAssignResponse = await fetch(`${process.env.API_URL || 'http://localhost:5000'}/api/auto-assign/run`, {
          method: 'POST',
          headers: {
            'Authorization': req.headers.authorization,
            'Content-Type': 'application/json'
          }
        });
      } catch (assignError) {
        console.warn('Auto-assignment failed:', assignError);
      }
    }

    res.json({
      success: true,
      message: `Generated ${tasks.length} recurring tasks`,
      data: tasks
    });
  } catch (error) {
    console.error('Error generating recurring tasks:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate recurring tasks'
    });
  }
});

// @desc    Preview recurring task schedule
// @route   POST /api/task-templates/:id/preview-schedule
router.post('/:id/preview-schedule', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.body;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Start date and end date are required'
      });
    }

    const template = await TaskTemplate.findById(id);
    if (!template) {
      return res.status(404).json({
        success: false,
        error: 'Template not found'
      });
    }

    // Check if user has access to this template
    if (template.group_code !== req.user.group_code) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access this template'
      });
    }

    const instances = TaskTemplate.calculateRecurrenceInstances(
      template.recurrence_type,
      template.recurrence_config,
      startDate,
      endDate
    );

    // Limit preview to first 10 instances
    const preview = instances.slice(0, 10).map(date => ({
      date,
      title: template.default_title,
      priority: template.default_priority
    }));

    res.json({
      success: true,
      data: {
        preview,
        totalInstances: instances.length,
        hasMore: instances.length > 10
      }
    });
  } catch (error) {
    console.error('Error previewing schedule:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to preview schedule'
    });
  }
});

module.exports = router;