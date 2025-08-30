
class NotificationCore {
  constructor(config = {}) {
    this.config = {
      enablePush: config.enablePush !== false,
      enableEmail: config.enableEmail !== false,
      enableSMS: config.enableSMS || false,
      enableInApp: config.enableInApp !== false,
      defaultPriority: config.defaultPriority || 'medium',
      batchSize: config.batchSize || 50,
      retryAttempts: config.retryAttempts || 3,
      ...config
    };

    this.providers = new Map();
    this.templates = new Map();
    this.notificationQueue = [];
    this.subscribers = new Map();
    this.deliveryStatus = new Map();
    
    this.isInitialized = false;
    console.log('🔔 NotificationCore initialized');
  }

  async initialize() {
    try {
      console.log('🔔 Initializing Notification Core...');
      
      // Initialize default templates
      this.initializeDefaultTemplates();
      
      // Setup notification providers would go here
      // this.setupPushProvider();
      // this.setupEmailProvider();
      // this.setupSMSProvider();
      
      this.isInitialized = true;
      console.log('✅ Notification Core initialized successfully');
      
      return {
        success: true,
        message: 'Notification system ready',
        providers: Array.from(this.providers.keys())
      };
    } catch (error) {
      console.error('❌ Notification Core initialization failed:', error);
      throw new Error(`Notification initialization failed: ${error.message}`);
    }
  }

  async sendNotification(notification) {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }

      // Validate notification data
      const validationResult = this.validateNotification(notification);
      if (!validationResult.isValid) {
        throw new Error(`Invalid notification: ${validationResult.errors.join(', ')}`);
      }

      // Normalize notification
      const normalizedNotification = this.normalizeNotification(notification);
      
      // Generate unique ID
      normalizedNotification.id = this.generateNotificationId();
      normalizedNotification.createdAt = new Date().toISOString();
      normalizedNotification.status = 'pending';

      // Add to queue
      this.notificationQueue.push(normalizedNotification);

      // Process immediately or queue for batch processing
      if (normalizedNotification.priority === 'urgent') {
        await this.processNotification(normalizedNotification);
      } else {
        // Will be processed in batch
        this.scheduleProcessing();
      }

      return {
        success: true,
        notificationId: normalizedNotification.id,
        queued: normalizedNotification.priority !== 'urgent'
      };

    } catch (error) {
      console.error('Send notification error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async sendBulkNotifications(notifications) {
    const results = [];
    
    for (const notification of notifications) {
      const result = await this.sendNotification(notification);
      results.push({
        notification: notification.title || notification.message,
        ...result
      });
    }

    return {
      total: notifications.length,
      successful: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results
    };
  }

  async processNotification(notification) {
    try {
      notification.status = 'processing';
      notification.processedAt = new Date().toISOString();

      const results = [];

      // Determine which channels to use
      const channels = this.determineChannels(notification);

      // Send via each channel
      for (const channel of channels) {
        try {
          const result = await this.sendViaChannel(notification, channel);
          results.push({
            channel,
            success: result.success,
            messageId: result.messageId,
            error: result.error
          });
        } catch (error) {
          results.push({
            channel,
            success: false,
            error: error.message
          });
        }
      }

      // Update status based on results
      const successful = results.filter(r => r.success);
      notification.status = successful.length > 0 ? 'delivered' : 'failed';
      notification.deliveryResults = results;
      notification.completedAt = new Date().toISOString();

      // Store delivery status
      this.deliveryStatus.set(notification.id, {
        ...notification,
        results
      });

      return {
        success: successful.length > 0,
        results,
        notification
      };

    } catch (error) {
      console.error('Process notification error:', error);
      notification.status = 'failed';
      notification.error = error.message;
      
      return {
        success: false,
        error: error.message,
        notification
      };
    }
  }

  async sendViaChannel(notification, channel) {
    // This is a mock implementation - would integrate with actual services
    try {
      console.log(`📤 Sending notification via ${channel}:`, {
        id: notification.id,
        title: notification.title,
        recipient: notification.recipient
      });

      // Simulate delivery delay
      await new Promise(resolve => setTimeout(resolve, 100));

      return {
        success: true,
        messageId: `${channel}_${notification.id}_${Date.now()}`,
        sentAt: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  determineChannels(notification) {
    const channels = [];
    const userPreferences = this.getUserPreferences(notification.recipient);

    // In-app notifications are always enabled
    if (this.config.enableInApp) {
      channels.push('in_app');
    }

    // Check priority and user preferences
    if (notification.priority === 'urgent') {
      if (this.config.enablePush && userPreferences.push !== false) {
        channels.push('push');
      }
      if (this.config.enableSMS && userPreferences.sms === true) {
        channels.push('sms');
      }
    }

    if (notification.priority !== 'low') {
      if (this.config.enablePush && userPreferences.push !== false) {
        channels.push('push');
      }
    }

    if (this.config.enableEmail && userPreferences.email !== false) {
      channels.push('email');
    }

    return [...new Set(channels)]; // Remove duplicates
  }

  getUserPreferences(userId) {
    // This would typically come from a database
    // For now, return default preferences
    return {
      push: true,
      email: true,
      sms: false,
      in_app: true
    };
  }

  validateNotification(notification) {
    const errors = [];

    if (!notification.recipient) {
      errors.push('Recipient is required');
    }

    if (!notification.message && !notification.title) {
      errors.push('Message or title is required');
    }

    if (notification.type && !this.isValidType(notification.type)) {
      errors.push('Invalid notification type');
    }

    if (notification.priority && !this.isValidPriority(notification.priority)) {
      errors.push('Invalid priority level');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  normalizeNotification(notification) {
    return {
      recipient: notification.recipient,
      title: notification.title || 'Notification',
      message: notification.message || '',
      type: notification.type || 'general',
      priority: notification.priority || this.config.defaultPriority,
      data: notification.data || {},
      templateId: notification.templateId,
      scheduledFor: notification.scheduledFor,
      expiresAt: notification.expiresAt,
      channels: notification.channels || [],
      metadata: notification.metadata || {}
    };
  }

  isValidType(type) {
    const validTypes = [
      'task_assigned', 'task_completed', 'expense_added', 'payment_due',
      'group_invite', 'reminder', 'announcement', 'system', 'general'
    ];
    return validTypes.includes(type);
  }

  isValidPriority(priority) {
    const validPriorities = ['low', 'medium', 'high', 'urgent'];
    return validPriorities.includes(priority);
  }

  scheduleProcessing() {
    if (this.processingScheduled) return;
    
    this.processingScheduled = true;
    
    // Process queue in next tick
    process.nextTick(async () => {
      await this.processBatch();
      this.processingScheduled = false;
    });
  }

  async processBatch() {
    if (this.notificationQueue.length === 0) return;

    const batch = this.notificationQueue.splice(0, this.config.batchSize);
    console.log(`📦 Processing batch of ${batch.length} notifications`);

    const promises = batch.map(notification => this.processNotification(notification));
    const results = await Promise.allSettled(promises);

    const successful = results.filter(r => r.status === 'fulfilled' && r.value.success).length;
    const failed = results.length - successful;

    console.log(`📊 Batch processed: ${successful} successful, ${failed} failed`);

    // If there are more notifications, schedule another batch
    if (this.notificationQueue.length > 0) {
      this.scheduleProcessing();
    }
  }

  generateNotificationId() {
    return `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  initializeDefaultTemplates() {
    const defaultTemplates = {
      task_assigned: {
        title: 'New Task Assigned',
        message: 'You have been assigned a new task: {{taskTitle}}',
        priority: 'medium'
      },
      task_completed: {
        title: 'Task Completed',
        message: '{{userName}} completed the task: {{taskTitle}}',
        priority: 'low'
      },
      expense_added: {
        title: 'New Expense Added',
        message: '{{userName}} added an expense: {{expenseDescription}} ({{amount}})',
        priority: 'medium'
      },
      payment_due: {
        title: 'Payment Due',
        message: 'You have a payment due: {{amount}} for {{description}}',
        priority: 'high'
      },
      group_invite: {
        title: 'Group Invitation',
        message: '{{userName}} invited you to join {{groupName}}',
        priority: 'medium'
      },
      reminder: {
        title: 'Reminder',
        message: '{{reminderText}}',
        priority: 'medium'
      }
    };

    for (const [id, template] of Object.entries(defaultTemplates)) {
      this.templates.set(id, template);
    }

    console.log(`📝 Initialized ${Object.keys(defaultTemplates).length} default templates`);
  }

  async subscribe(userId, preferences = {}) {
    this.subscribers.set(userId, {
      userId,
      preferences: {
        push: true,
        email: true,
        sms: false,
        in_app: true,
        ...preferences
      },
      subscribedAt: new Date().toISOString()
    });

    return {
      success: true,
      userId,
      preferences: this.subscribers.get(userId).preferences
    };
  }

  async unsubscribe(userId, channels = []) {
    const subscriber = this.subscribers.get(userId);
    if (!subscriber) {
      return { success: false, error: 'User not found' };
    }

    if (channels.length === 0) {
      // Unsubscribe from all
      this.subscribers.delete(userId);
    } else {
      // Unsubscribe from specific channels
      channels.forEach(channel => {
        subscriber.preferences[channel] = false;
      });
    }

    return {
      success: true,
      userId,
      unsubscribedChannels: channels.length > 0 ? channels : 'all'
    };
  }

  getDeliveryStatus(notificationId) {
    return this.deliveryStatus.get(notificationId) || null;
  }

  getQueueStatus() {
    return {
      queueLength: this.notificationQueue.length,
      processing: this.processingScheduled,
      totalDelivered: this.deliveryStatus.size
    };
  }

  getStats() {
    return {
      initialized: this.isInitialized,
      subscribers: this.subscribers.size,
      queueLength: this.notificationQueue.length,
      totalDelivered: this.deliveryStatus.size,
      templates: this.templates.size,
      config: this.config
    };
  }
}

module.exports = NotificationCore;
