const os = require('os');
const logger = require('../utils/logger');

class HealthController {
  /**
   * Health check endpoint to ensure API/service is operational
   */
  async getHealth(req, res) {
    try {
      const healthInfo = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        service: 'film-restorer-api',
        version: process.env.npm_package_version || '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        
        system: {
          platform: os.platform(),
          arch: os.arch(),
          cpus: os.cpus().length,
          memory: {
            total: Math.round(os.totalmem() / 1024 / 1024) + 'MB',
            free: Math.round(os.freemem() / 1024 / 1024) + 'MB',
            usage: Math.round((1 - os.freemem() / os.totalmem()) * 100) + '%'
          },
          loadAverage: os.loadavg()
        },
        
        process: {
          pid: process.pid,
          memoryUsage: {
            rss: Math.round(process.memoryUsage().rss / 1024 / 1024) + 'MB',
            heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + 'MB',
            heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + 'MB'
          },
          uptime: process.uptime(),
          nodeVersion: process.version
        }
      };

      logger.debug('Health check requested', { ip: req.ip });
      res.status(200).json(healthInfo);
    } catch (error) {
      logger.error('Health check failed', { error: error.message });
      res.status(500).json({
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error.message
      });
    }
  }

  /**
   * Simple readiness probe
   */
  getReadiness(req, res) {
    res.status(200).json({
      ready: true,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Simple liveness probe
   */
  getLiveness(req, res) {
    res.status(200).json({
      alive: true,
      timestamp: new Date().toISOString()
    });
  }
}

module.exports = new HealthController();