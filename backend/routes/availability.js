const express = require('express');
const router = express.Router();
const { pool } = require('../models/database');
const auth = require('../middleware/auth');
const { validate, validateAvailability, sanitizeInput } = require('../middleware/validation');

// Get user availability
router.get('/', auth, async (req, res) => {
  const userId = req.user.id;
  
  try {
    const result = await pool.query(`
      SELECT * FROM availability 
      WHERE user_id = $1 
      ORDER BY day_of_week, start_time
    `, [userId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (err) {
    console.error('Error fetching availability:', err);
    res.status(500).json({ error: 'Failed to fetch availability' });
  }
});

// Create/Update availability slots
router.post('/', auth, sanitizeInput, validate(validateAvailability), async (req, res) => {
  const userId = req.user.id;
  const { slots } = req.body;
  
  if (!Array.isArray(slots)) {
    return res.status(400).json({ error: 'Slots must be an array' });
  }
  
  try {
    // Clear existing availability
    await pool.query('DELETE FROM availability WHERE user_id = $1', [userId]);
    
    if (slots.length === 0) {
      return res.json({ success: true, message: 'Availability cleared' });
    }
    
    // Insert new slots
    const insertPromises = slots.map(slot => 
      pool.query(`
        INSERT INTO availability (user_id, day_of_week, start_time, end_time, type)
        VALUES ($1, $2, $3, $4, $5)
      `, [
        userId,
        slot.dayOfWeek,
        slot.startTime,
        slot.endTime,
        slot.type || 'hard'
      ])
    );
    
    await Promise.all(insertPromises);
    
    res.json({
      success: true,
      message: 'Availability updated successfully'
    });
  } catch (err) {
    console.error('Error updating availability:', err);
    res.status(500).json({ error: 'Failed to update availability' });
  }
});

// Add availability exception (vacation, etc.)
router.post('/exceptions', auth, async (req, res) => {
  const userId = req.user.id;
  const { date, startTime, endTime, kind, reason } = req.body;
  
  if (!date || !kind) {
    return res.status(400).json({ error: 'Date and kind are required' });
  }
  
  try {
    const result = await pool.query(`
      INSERT INTO availability_exceptions (user_id, date, start_time, end_time, kind, reason)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id
    `, [userId, date, startTime, endTime, kind, reason]);
    
    res.json({
      success: true,
      data: { id: result.rows[0].id }
    });
  } catch (err) {
    console.error('Error adding availability exception:', err);
    res.status(500).json({ error: 'Failed to add availability exception' });
  }
});

// Get availability exceptions
router.get('/exceptions', auth, async (req, res) => {
  const userId = req.user.id;
  const { startDate, endDate } = req.query;
  
  let query = 'SELECT * FROM availability_exceptions WHERE user_id = $1';
  const params = [userId];
  
  if (startDate && endDate) {
    query += ' AND date BETWEEN $2 AND $3';
    params.push(startDate, endDate);
  }
  
  query += ' ORDER BY date';
  
  try {
    const result = await pool.query(query, params);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (err) {
    console.error('Error fetching availability exceptions:', err);
    res.status(500).json({ error: 'Failed to fetch availability exceptions' });
  }
});

// Delete availability exception
router.delete('/exceptions/:id', auth, async (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;
  
  try {
    const result = await pool.query(`
      DELETE FROM availability_exceptions 
      WHERE id = $1 AND user_id = $2
    `, [id, userId]);
    
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Exception not found' });
    }
    
    res.json({
      success: true,
      message: 'Exception deleted successfully'
    });
  } catch (err) {
    console.error('Error deleting availability exception:', err);
    res.status(500).json({ error: 'Failed to delete availability exception' });
  }
});

// Get group members availability (for assignment planning)
router.get('/group/:groupId', auth, async (req, res) => {
  const { groupId } = req.params;
  const { date } = req.query;
  
  try {
    const result = await pool.query(`
      SELECT u.id, u.name, a.day_of_week, a.start_time, a.end_time, a.type
      FROM users u
      JOIN group_members gm ON u.id = gm.user_id
      LEFT JOIN availability a ON u.id = a.user_id
      WHERE gm.group_id = $1
      ORDER BY u.name, a.day_of_week, a.start_time
    `, [groupId]);
    
    // Group by user
    const userAvailability = {};
    result.rows.forEach(row => {
      if (!userAvailability[row.id]) {
        userAvailability[row.id] = {
          id: row.id,
          name: row.name,
          slots: []
        };
      }
      
      if (row.day_of_week !== null) {
        userAvailability[row.id].slots.push({
          dayOfWeek: row.day_of_week,
          startTime: row.start_time,
          endTime: row.end_time,
          type: row.type
        });
      }
    });
    
    res.json({
      success: true,
      data: Object.values(userAvailability)
    });
  } catch (err) {
    console.error('Error fetching group availability:', err);
    res.status(500).json({ error: 'Failed to fetch group availability' });
  }
});

module.exports = router;