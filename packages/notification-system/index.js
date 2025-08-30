
<old_str>const NotificationCore = require('./src/core/NotificationCore');
const PushNotifications = require('./src/services/PushNotifications');
const EmailNotifications = require('./src/services/EmailNotifications');
const SMSNotifications = require('./src/services/SMSNotifications');
const InAppNotifications = require('./src/services/InAppNotifications');

module.exports = {
  NotificationCore,
  PushNotifications,
  EmailNotifications,
  SMSNotifications,
  InAppNotifications,
  
  // Factory function
  createNotificationSystem: (config) => new NotificationCore(config),
  
  // Notification types
  TYPES: {
    TASK_ASSIGNED: 'task_assigned',
    TASK_COMPLETED: 'task_completed',
    EXPENSE_ADDED: 'expense_added',
    PAYMENT_DUE: 'payment_due',
    GROUP_INVITE: 'group_invite',
    REMINDER: 'reminder',
    ANNOUNCEMENT: 'announcement'
  },
  
  // Priority levels
  PRIORITY: {
    LOW: 'low',
    MEDIUM: 'medium',
    HIGH: 'high',
    URGENT: 'urgent'
  },
  
  version: require('./package.json').version
};</old_str>
<new_str>const NotificationCore = require('./src/core/NotificationCore');
const PushNotifications = require('./src/services/PushNotifications');
const EmailNotifications = require('./src/services/EmailNotifications');
const SMSNotifications = require('./src/services/SMSNotifications');
const InAppNotifications = require('./src/services/InAppNotifications');

module.exports = {
  NotificationCore,
  PushNotifications,
  EmailNotifications,
  SMSNotifications,
  InAppNotifications,
  
  // Factory function
  createNotificationSystem: (config) => new NotificationCore(config),
  
  // Service factory functions
  createPushService: (config) => new PushNotifications(config),
  createEmailService: (config) => new EmailNotifications(config),
  createSMSService: (config) => new SMSNotifications(config),
  createInAppService: (config) => new InAppNotifications(config),
  
  // Notification types
  TYPES: {
    TASK_ASSIGNED: 'task_assigned',
    TASK_COMPLETED: 'task_completed',
    EXPENSE_ADDED: 'expense_added',
    PAYMENT_DUE: 'payment_due',
    GROUP_INVITE: 'group_invite',
    REMINDER: 'reminder',
    ANNOUNCEMENT: 'announcement'
  },
  
  // Priority levels
  PRIORITY: {
    LOW: 'low',
    MEDIUM: 'medium',
    HIGH: 'high',
    URGENT: 'urgent'
  },
  
  version: require('./package.json').version
};</new_str>
