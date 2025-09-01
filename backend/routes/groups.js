const express = require('express');
const router = express.Router();

// Utilities
function randomJoinCode(len = 6) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // avoid ambiguous 0,O,1,I
  let out = '';
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

async function createUniqueJoinCode() {
  // Try a few times to avoid rare collision
  for (let i = 0; i < 10; i++) {
    const code = randomJoinCode(6);
    const { rows } = await global.queryWithRetry('SELECT 1 FROM groups WHERE join_code = $1 LIMIT 1', [code]);
    if (rows.length === 0) return code;
  }
  throw new Error('Failed to generate unique join code');
}

function makeInviteLink(code) {
  return `https://broboard.com/join/${code}`;
}

// GET /api/groups -> list groups for current user
router.get('/', async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { rows } = await global.queryWithRetry(
      `SELECT g.group_id, g.group_name, g.join_code, g.group_type, g.created_at,
              gm.role,
              NULL::timestamp AS last_active
         FROM group_members gm
         JOIN groups g ON g.group_id = gm.group_id
        WHERE gm.user_id = $1
        ORDER BY g.created_at DESC`,
      [userId]
    );

    const groups = rows.map(r => ({
      group_id: r.group_id,
      group_name: r.group_name,
      role: r.role,
      join_code: r.join_code,
      invite_link: makeInviteLink(r.join_code),
      group_type: r.group_type,
      created_at: r.created_at,
      last_active: r.last_active,
    }));

    res.json({ success: true, groups });
  } catch (err) {
    next(err);
  }
});

// POST /api/groups -> create group
router.post('/', async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { group_name, group_type } = req.body || {};
    if (!group_name || !String(group_name).trim()) {
      return res.status(400).json({ error: 'group_name is required' });
    }

    // Ensure pgcrypto exists for gen_random_uuid
    await global.queryWithRetry('CREATE EXTENSION IF NOT EXISTS "pgcrypto"');

    const joinCode = await createUniqueJoinCode();

    const insertGroup = await global.queryWithRetry(
      `INSERT INTO groups (group_id, group_name, join_code, created_by, group_type)
       VALUES (gen_random_uuid(), $1, $2, $3, $4)
       RETURNING group_id, join_code, group_name`,
      [group_name.trim(), joinCode, userId, group_type || null]
    );

    const groupId = insertGroup.rows[0].group_id;
    await global.queryWithRetry(
      `INSERT INTO group_members (group_id, user_id, role)
       VALUES ($1, $2, 'admin')
       ON CONFLICT (group_id, user_id) DO NOTHING`,
      [groupId, userId]
    );

    res.status(201).json({
      success: true,
      group_id: groupId,
      group_name: insertGroup.rows[0].group_name,
      join_code: insertGroup.rows[0].join_code,
      invite_link: makeInviteLink(insertGroup.rows[0].join_code)
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/groups/join -> join with join_code
router.post('/join', async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    let { join_code } = req.body || {};
    if (!join_code) return res.status(400).json({ error: 'join_code is required' });

    join_code = String(join_code).trim().toUpperCase();

    const { rows } = await global.queryWithRetry(
      `SELECT group_id, join_code_expires_at FROM groups WHERE join_code = $1 LIMIT 1`,
      [join_code]
    );

    if (rows.length === 0) return res.status(400).json({ error: 'Invalid join code' });

    const grp = rows[0];
    if (grp.join_code_expires_at && new Date(grp.join_code_expires_at) <= new Date()) {
      return res.status(400).json({ error: 'Join code expired' });
    }

    await global.queryWithRetry(
      `INSERT INTO group_members (group_id, user_id, role)
       VALUES ($1, $2, 'member')
       ON CONFLICT (group_id, user_id) DO NOTHING`,
      [grp.group_id, userId]
    );

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// GET /api/groups/:groupId -> get specific group info
router.get('/:groupId', async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { groupId } = req.params;
    if (!groupId) return res.status(400).json({ error: 'Group ID is required' });

    // Verify user is member of this group
    const { rows } = await global.queryWithRetry(
      `SELECT g.group_id, g.group_name, g.group_type, g.join_code, g.created_at,
              gm.role
       FROM groups g
       JOIN group_members gm ON g.group_id = gm.group_id
       WHERE g.group_id = $1 AND gm.user_id = $2
       LIMIT 1`,
      [groupId, userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Group not found or access denied' });
    }

    const group = rows[0];
    res.json({
      success: true,
      group_id: group.group_id,
      group_name: group.group_name,
      group_type: group.group_type,
      role: group.role,
      join_code: group.join_code,
      invite_link: makeInviteLink(group.join_code),
      created_at: group.created_at
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;