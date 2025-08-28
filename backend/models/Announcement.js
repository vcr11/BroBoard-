
class Announcement {
  static async create(announcementData) {
    try {
      const { title, content, createdBy, groupCode, priority, expiresAt } = announcementData;

      const query = `
        INSERT INTO announcements (title, content, created_by, group_code, priority, expires_at, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, NOW())
        RETURNING *
      `;

      const values = [title, content, createdBy, groupCode, priority || 'normal', expiresAt];
      const result = await global.pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('Error in Announcement.create:', error);
      throw error;
    }
  }

  static async findByGroupCode(groupCode) {
    try {
      const query = `
        SELECT a.*, u.name as created_by_name
        FROM announcements a
        LEFT JOIN users u ON a.created_by = u.id
        WHERE a.group_code = $1 AND (a.expires_at IS NULL OR a.expires_at > NOW())
        ORDER BY a.priority DESC, a.created_at DESC
      `;
      const result = await global.pool.query(query, [groupCode]);
      return result.rows;
    } catch (error) {
      console.error('Error in Announcement.findByGroupCode:', error);
      throw error;
    }
  }

  static async deleteById(id) {
    try {
      const query = 'DELETE FROM announcements WHERE id = $1 RETURNING *';
      const result = await global.pool.query(query, [id]);
      return result.rows[0];
    } catch (error) {
      console.error('Error in Announcement.deleteById:', error);
      throw error;
    }
  }
}

module.exports = Announcement;
