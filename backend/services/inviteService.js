const crypto = require('crypto');

class InviteService {
  constructor(pool) {
    this.pool = pool;
  }

  // Generate secure invite token
  generateInviteToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  // Normalize email/phone
  normalizeContact(emailOrPhone) {
    const contact = emailOrPhone.trim().toLowerCase();
    
    // Basic email validation
    if (contact.includes('@')) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(contact)) {
        throw new Error('Invalid email format');
      }
      return { type: 'email', value: contact };
    }
    
    // Basic phone validation (remove non-digits, check length)
    const phone = contact.replace(/\D/g, '');
    if (phone.length >= 10 && phone.length <= 15) {
      return { type: 'phone', value: phone };
    }
    
    throw new Error('Invalid email or phone format');
  }

  // Create group invite
  async createInvite(groupId, inviterUserId, emailOrPhone, role = 'member') {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const contact = this.normalizeContact(emailOrPhone);
      
      // Check if user already exists and is a member
      let existingUserQuery;
      if (contact.type === 'email') {
        existingUserQuery = 'SELECT id FROM users WHERE email = $1';
      } else {
        existingUserQuery = 'SELECT id FROM users WHERE phone = $1';
      }
      
      const existingUserResult = await client.query(existingUserQuery, [contact.value]);
      
      if (existingUserResult.rows.length > 0) {
        const existingUserId = existingUserResult.rows[0].id;
        
        // Check if already a member
        const memberResult = await client.query(`
          SELECT role FROM group_roles
          WHERE group_id = $1 AND user_id = $2
        `, [groupId, existingUserId]);
        
        if (memberResult.rows.length > 0) {
          throw new Error('User is already a member of this group');
        }
      }
      
      // Check for existing pending invite
      const existingInviteResult = await client.query(`
        SELECT id, status FROM group_invites
        WHERE group_id = $1 AND email_or_phone = $2 AND status = 'pending'
      `, [groupId, contact.value]);
      
      if (existingInviteResult.rows.length > 0) {
        throw new Error('Pending invite already exists for this contact');
      }
      
      // Create invite
      const token = this.generateInviteToken();
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
      
      const inviteResult = await client.query(`
        INSERT INTO group_invites (
          group_id, inviter_user_id, email_or_phone, token, expires_at
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
      `, [groupId, inviterUserId, contact.value, token, expiresAt]);
      
      const invite = inviteResult.rows[0];
      
      // Get group and inviter details for notification
      const detailsResult = await client.query(`
        SELECT 
          eg.name as group_name,
          u.name as inviter_name
        FROM expense_groups eg, users u
        WHERE eg.id = $1 AND u.id = $2
      `, [groupId, inviterUserId]);
      
      const details = detailsResult.rows[0];
      
      await client.query('COMMIT');
      
      return {
        invite,
        joinUrl: `${process.env.FRONTEND_URL}/join/${token}`,
        groupName: details.group_name,
        inviterName: details.inviter_name,
        contactType: contact.type
      };
      
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Accept invite
  async acceptInvite(token, userId) {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Get invite
      const inviteResult = await client.query(`
        SELECT * FROM group_invites
        WHERE token = $1 AND status = 'pending' AND expires_at > NOW()
      `, [token]);
      
      if (inviteResult.rows.length === 0) {
        throw new Error('Invalid or expired invite');
      }
      
      const invite = inviteResult.rows[0];
      
      // Check if user is already a member
      const memberResult = await client.query(`
        SELECT role FROM group_roles
        WHERE group_id = $1 AND user_id = $2
      `, [invite.group_id, userId]);
      
      if (memberResult.rows.length > 0) {
        throw new Error('Already a member of this group');
      }
      
      // Add user to group
      await client.query(`
        INSERT INTO group_roles (group_id, user_id, role)
        VALUES ($1, $2, 'member')
      `, [invite.group_id, userId]);
      
      // Update invite status
      await client.query(`
        UPDATE group_invites
        SET status = 'accepted', accepted_user_id = $1
        WHERE id = $2
      `, [userId, invite.id]);
      
      // Get group details
      const groupResult = await client.query(`
        SELECT name FROM expense_groups WHERE id = $1
      `, [invite.group_id]);
      
      await client.query('COMMIT');
      
      return {
        groupId: invite.group_id,
        groupName: groupResult.rows[0].name,
        role: 'member'
      };
      
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Revoke invite
  async revokeInvite(inviteId, userId, groupId) {
    const client = await this.pool.connect();
    
    try {
      // Verify permissions (inviter or group admin)
      const inviteResult = await client.query(`
        SELECT gi.*, gr.role
        FROM group_invites gi
        LEFT JOIN group_roles gr ON gi.group_id = gr.group_id AND gr.user_id = $1
        WHERE gi.id = $2 AND gi.group_id = $3 AND gi.status = 'pending'
      `, [userId, inviteId, groupId]);
      
      if (inviteResult.rows.length === 0) {
        throw new Error('Invite not found');
      }
      
      const invite = inviteResult.rows[0];
      const isInviter = invite.inviter_user_id === userId;
      const isAdmin = ['owner', 'admin'].includes(invite.role);
      
      if (!isInviter && !isAdmin) {
        throw new Error('Permission denied');
      }
      
      // Revoke invite
      await client.query(`
        UPDATE group_invites
        SET status = 'revoked'
        WHERE id = $1
      `, [inviteId]);
      
      return { success: true };
      
    } finally {
      client.release();
    }
  }

  // List group invites
  async listGroupInvites(groupId, userId) {
    const client = await this.pool.connect();
    
    try {
      // Verify user is admin
      const roleResult = await client.query(`
        SELECT role FROM group_roles
        WHERE group_id = $1 AND user_id = $2
      `, [groupId, userId]);
      
      if (roleResult.rows.length === 0 || !['owner', 'admin'].includes(roleResult.rows[0].role)) {
        throw new Error('Permission denied');
      }
      
      // Get invites
      const invitesResult = await client.query(`
        SELECT 
          gi.*,
          inviter.name as inviter_name,
          accepted.name as accepted_user_name
        FROM group_invites gi
        JOIN users inviter ON gi.inviter_user_id = inviter.id
        LEFT JOIN users accepted ON gi.accepted_user_id = accepted.id
        WHERE gi.group_id = $1
        ORDER BY gi.created_at DESC
      `, [groupId]);
      
      return invitesResult.rows;
      
    } finally {
      client.release();
    }
  }

  // Cleanup expired invites (cron job)
  async cleanupExpiredInvites() {
    const client = await this.pool.connect();
    
    try {
      const result = await client.query(`
        UPDATE group_invites
        SET status = 'expired'
        WHERE status = 'pending' AND expires_at < NOW()
      `);
      
      console.log(`🧹 Expired ${result.rowCount} old invites`);
      return result.rowCount;
      
    } finally {
      client.release();
    }
  }
}

module.exports = InviteService;