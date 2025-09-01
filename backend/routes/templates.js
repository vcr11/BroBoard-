const express = require('express');
const router = express.Router();
const { pool } = require('../models/database');
const auth = require('../middleware/auth');

// Get default templates (must come before /:id)
router.get('/defaults/:scope', auth, (req, res) => {
  const { scope } = req.params;
  
  const defaultTemplates = {
    week: {
      name: 'Roommate Weekly',
      scope: 'week',
      rules: [
        {
          taskName: 'Take out trash',
          effortHours: 0.5,
          frequency: 'weekly',
          priority: 2,
          timeWindow: { dayOfWeek: [0, 3], afterTime: '19:00' }
        },
        {
          taskName: 'Clean kitchen',
          effortHours: 1.0,
          frequency: 'weekly',
          priority: 2,
          requiresSkillId: 1
        }
      ]
    }
  };
  
  const template = defaultTemplates[scope];
  if (!template) {
    return res.status(404).json({ error: 'Default template not found' });
  }
  
  res.json({ success: true, data: template });
});

// Get templates for group
router.get('/', auth, async (req, res) => {
  try {
    const groupId = req.user.selectedGroupId;
    
    const result = await pool.query(`
      SELECT t.*, u.name as created_by_name,
             COUNT(tr.id) as rule_count
      FROM templates t
      JOIN users u ON t.created_by = u.id
      LEFT JOIN template_rules tr ON t.id = tr.template_id
      WHERE t.group_id = $1 AND t.is_active = true
      GROUP BY t.id, t.group_id, t.name, t.scope, t.config, t.is_active, t.created_by, t.created_at, u.name
      ORDER BY t.created_at DESC
    `, [groupId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (err) {
    console.error('Error fetching templates:', err);
    res.status(500).json({ error: 'Failed to fetch templates' });
  }
});

// Get template with rules
router.get('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const groupId = req.user.selectedGroupId;
    
    // Get template
    const templateResult = await pool.query(`
      SELECT * FROM templates 
      WHERE id = $1 AND group_id = $2
    `, [id, groupId]);
    
    if (templateResult.rows.length === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }
    
    const template = templateResult.rows[0];
    
    // Get rules
    const rulesResult = await pool.query(`
      SELECT tr.*, s.name as skill_name
      FROM template_rules tr
      LEFT JOIN skills s ON tr.requires_skill_id = s.id
      WHERE tr.template_id = $1
      ORDER BY tr.priority DESC, tr.task_name
    `, [id]);
    
    res.json({
      success: true,
      data: {
        ...template,
        rules: rulesResult.rows
      }
    });
  } catch (err) {
    console.error('Error fetching template:', err);
    res.status(500).json({ error: 'Failed to fetch template' });
  }
});

// Create template
router.post('/', auth, async (req, res) => {
  try {
    const { name, scope, rules, config } = req.body;
    const groupId = req.user.selectedGroupId;
    const userId = req.user.id;
    
    if (!name || !scope || !Array.isArray(rules)) {
      return res.status(400).json({ error: 'Name, scope, and rules are required' });
    }
    
    // Insert template
    const templateResult = await pool.query(`
      INSERT INTO templates (group_id, name, scope, config, created_by)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id
    `, [groupId, name, scope, JSON.stringify(config || {}), userId]);
    
    const templateId = templateResult.rows[0].id;
    
    // Insert rules
    if (rules.length > 0) {
      const rulePromises = rules.map(rule => 
        pool.query(`
          INSERT INTO template_rules (
            template_id, task_name, effort_hours, frequency, 
            rotation_group_id, time_window, priority, requires_skill_id, assignees_required
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        `, [
          templateId,
          rule.taskName,
          rule.effortHours,
          rule.frequency || 'oneoff',
          rule.rotationGroupId || null,
          rule.timeWindow ? JSON.stringify(rule.timeWindow) : null,
          rule.priority || 2,
          rule.requiresSkillId || null,
          rule.assigneesRequired || 1
        ])
      );
      
      await Promise.all(rulePromises);
    }
    
    res.json({
      success: true,
      data: { id: templateId }
    });
  } catch (err) {
    console.error('Error creating template:', err);
    res.status(500).json({ error: 'Failed to create template' });
  }
});

// Update template
router.put('/:id', auth, (req, res) => {
  const { id } = req.params;
  const { name, scope, rules, config } = req.body;
  const groupId = req.user.selectedGroupId;
  
  // Update template
  db.run(`
    UPDATE templates 
    SET name = ?, scope = ?, config = ?
    WHERE id = ? AND group_id = ?
  `, [name, scope, JSON.stringify(config || {}), id, groupId], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Failed to update template' });
    }
    
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }
    
    // Delete existing rules
    db.run('DELETE FROM template_rules WHERE template_id = ?', [id], (err) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to update template rules' });
      }
      
      // Insert new rules
      if (!Array.isArray(rules) || rules.length === 0) {
        return res.json({
          success: true,
          message: 'Template updated successfully'
        });
      }
      
      const stmt = db.prepare(`
        INSERT INTO template_rules (
          template_id, task_name, effort_hours, frequency, 
          rotation_group_id, time_window, priority, requires_skill_id, assignees_required
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      let completed = 0;
      const total = rules.length;
      
      rules.forEach(rule => {
        stmt.run([
          id,
          rule.taskName,
          rule.effortHours,
          rule.frequency || 'oneoff',
          rule.rotationGroupId || null,
          rule.timeWindow ? JSON.stringify(rule.timeWindow) : null,
          rule.priority || 2,
          rule.requiresSkillId || null,
          rule.assigneesRequired || 1
        ], (err) => {
          if (err) {
            console.error('Error inserting rule:', err);
          }
          
          completed++;
          if (completed === total) {
            stmt.finalize();
            res.json({
              success: true,
              message: 'Template updated successfully'
            });
          }
        });
      });
    });
  });
});

// Delete template
router.delete('/:id', auth, (req, res) => {
  const { id } = req.params;
  const groupId = req.user.selectedGroupId;
  
  db.run(`
    UPDATE templates 
    SET is_active = 0 
    WHERE id = ? AND group_id = ?
  `, [id, groupId], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Failed to delete template' });
    }
    
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }
    
    res.json({
      success: true,
      message: 'Template deleted successfully'
    });
  });
});

// Get default templates
router.get('/defaults/:scope', auth, (req, res) => {
  const { scope } = req.params;
  
  const defaultTemplates = {
    week: {
      name: 'Roommate Weekly',
      scope: 'week',
      rules: [
        {
          taskName: 'Take out trash',
          effortHours: 0.5,
          frequency: 'weekly',
          priority: 2,
          timeWindow: { dayOfWeek: [0, 3], afterTime: '19:00' }
        },
        {
          taskName: 'Clean kitchen',
          effortHours: 1.0,
          frequency: 'weekly',
          priority: 2,
          requiresSkillId: 1 // cleaning
        },
        {
          taskName: 'Vacuum common areas',
          effortHours: 0.75,
          frequency: 'weekly',
          priority: 1,
          requiresSkillId: 1
        },
        {
          taskName: 'Clean bathroom',
          effortHours: 1.0,
          frequency: 'weekly',
          priority: 2,
          requiresSkillId: 1
        }
      ]
    },
    month: {
      name: 'Monthly Household',
      scope: 'month',
      rules: [
        {
          taskName: 'Pay rent',
          effortHours: 0.5,
          frequency: 'monthly',
          priority: 3,
          requiresSkillId: 4, // finance
          timeWindow: { dayOfMonth: [1, 5] }
        },
        {
          taskName: 'Deep clean refrigerator',
          effortHours: 1.5,
          frequency: 'monthly',
          priority: 1,
          requiresSkillId: 1
        },
        {
          taskName: 'Grocery shopping',
          effortHours: 2.0,
          frequency: 'weekly',
          priority: 2,
          requiresSkillId: 6 // shopping
        }
      ]
    }
  };
  
  const template = defaultTemplates[scope];
  if (!template) {
    return res.status(404).json({ error: 'Default template not found' });
  }
  
  res.json({
    success: true,
    data: template
  });
});

module.exports = router;