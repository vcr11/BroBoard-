// Group-based authorization middleware

const checkGroupMembership = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const userId = req.user.id;
    
    if (!groupId) {
      return res.status(400).json({
        error: { type: 'validation_error', message: 'Group ID is required' }
      });
    }
    
    // Check if user is a member of the group
    const result = await global.queryWithRetry(`
      SELECT role, status FROM expense_group_members
      WHERE group_id = $1 AND user_id = $2 AND status = 'active'
    `, [groupId, userId]);
    
    if (result.rows.length === 0) {
      return res.status(403).json({
        error: { type: 'permission_error', message: 'Not a member of this group' }
      });
    }
    
    req.groupMembership = result.rows[0];
    next();
  } catch (error) {
    console.error('Group auth error:', error);
    res.status(500).json({
      error: { type: 'server_error', message: 'Failed to verify group membership' }
    });
  }
};

const requireGroupAdmin = (req, res, next) => {
  if (!req.groupMembership || !['owner', 'admin'].includes(req.groupMembership.role)) {
    return res.status(403).json({
      error: { type: 'permission_error', message: 'Admin access required' }
    });
  }
  next();
};

const requireGroupOwner = (req, res, next) => {
  if (!req.groupMembership || req.groupMembership.role !== 'owner') {
    return res.status(403).json({
      error: { type: 'permission_error', message: 'Owner access required' }
    });
  }
  next();
};

module.exports = {
  checkGroupMembership,
  requireGroupAdmin,
  requireGroupOwner
};