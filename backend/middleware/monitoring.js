
const fs = require('fs');
const path = require('path');

class MonitoringService {
  constructor() {
    this.metrics = {
      requests: 0,
      errors: 0,
      responseTime: [],
      activeUsers: new Set(),
      dbQueries: 0,
      aiRequests: 0
    };

    this.logStream = fs.createWriteStream(
      path.join(__dirname, '../logs/app.log'),
      { flags: 'a' }
    );

    // Create logs directory if it doesn't exist
    const logsDir = path.join(__dirname, '../logs');
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
    }
  }

  logRequest(req, res, next) {
    const start = Date.now();
    this.metrics.requests++;
    
    if (req.user) {
      this.metrics.activeUsers.add(req.user.id);
    }

    res.on('finish', () => {
      const duration = Date.now() - start;
      this.metrics.responseTime.push(duration);
      
      // Keep only last 1000 response times
      if (this.metrics.responseTime.length > 1000) {
        this.metrics.responseTime.shift();
      }

      const logEntry = {
        timestamp: new Date().toISOString(),
        method: req.method,
        url: req.originalUrl,
        status: res.statusCode,
        duration,
        userAgent: req.get('User-Agent'),
        ip: req.ip,
        userId: req.user?.id
      };

      this.logStream.write(JSON.stringify(logEntry) + '\n');

      if (res.statusCode >= 400) {
        this.metrics.errors++;
      }
    });

    next();
  }

  logError(error, req = null) {
    const errorLog = {
      timestamp: new Date().toISOString(),
      error: {
        message: error.message,
        stack: error.stack,
        code: error.code
      },
      request: req ? {
        method: req.method,
        url: req.originalUrl,
        userId: req.user?.id
      } : null
    };

    this.logStream.write('ERROR: ' + JSON.stringify(errorLog) + '\n');
    console.error('🚨 Error logged:', error.message);
  }

  getMetrics() {
    const avgResponseTime = this.metrics.responseTime.length > 0
      ? this.metrics.responseTime.reduce((a, b) => a + b, 0) / this.metrics.responseTime.length
      : 0;

    return {
      totalRequests: this.metrics.requests,
      totalErrors: this.metrics.errors,
      errorRate: this.metrics.requests > 0 ? (this.metrics.errors / this.metrics.requests) * 100 : 0,
      avgResponseTime: Math.round(avgResponseTime),
      activeUsers: this.metrics.activeUsers.size,
      dbQueries: this.metrics.dbQueries,
      aiRequests: this.metrics.aiRequests,
      uptime: process.uptime()
    };
  }

  incrementDbQueries() {
    this.metrics.dbQueries++;
  }

  incrementAiRequests() {
    this.metrics.aiRequests++;
  }
}

const monitoring = new MonitoringService();

module.exports = monitoring;
