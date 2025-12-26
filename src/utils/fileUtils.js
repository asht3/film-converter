const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const logger = require('./logger');

class FileUtils {
  constructor() {
    this.tempDir = path.join(__dirname, '../../temp');
    this.uploadDir = path.join(__dirname, '../../uploads');
  }

  /**
   * Initialize required directories
   */
  async initializeDirectories() {
    const dirs = [this.tempDir, this.uploadDir];
    
    for (const dir of dirs) {
      try {
        await fs.mkdir(dir, { recursive: true });
        logger.debug(`Created directory: ${dir}`);
      } catch (error) {
        logger.error(`Failed to create directory ${dir}: ${error.message}`);
      }
    }
  }

  /**
   * Generate unique filename
   * @param {string} originalName - Original filename
   * @param {string} extension - File extension
   * @returns {string} - Unique filename
   */
  generateUniqueFilename(originalName, extension = 'jpg') {
    const timestamp = Date.now();
    const randomString = crypto.randomBytes(4).toString('hex');
    const safeName = originalName.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 50);
    
    return `${timestamp}_${randomString}_${safeName}.${extension}`;
  }

  /**
   * Get file extension from buffer or filename
   * @param {Buffer|string} input - Buffer or filename
   * @returns {string} - File extension
   */
  getFileExtension(input) {
    if (Buffer.isBuffer(input)) {
      // Simple detection based on magic bytes
      if (input[0] === 0xff && input[1] === 0xd8) return 'jpg';
      if (input[0] === 0x89 && input.toString('ascii', 1, 4) === 'PNG') return 'png';
      if (input.toString('ascii', 0, 4) === 'II' || input.toString('ascii', 0, 4) === 'MM') return 'tiff';
      return 'jpg'; // Default
    }
    
    if (typeof input === 'string') {
      return path.extname(input).toLowerCase().replace('.', '') || 'jpg';
    }
    
    return 'jpg';
  }

  /**
   * Get MIME type from extension
   * @param {string} extension - File extension
   * @returns {string} - MIME type
   */
  getMimeType(extension) {
    const mimeTypes = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      tiff: 'image/tiff',
      tif: 'image/tiff',
      webp: 'image/webp'
    };
    
    return mimeTypes[extension.toLowerCase()] || 'application/octet-stream';
  }

  /**
   * Calculate file hash (for deduplication)
   * @param {Buffer} buffer - File buffer
   * @returns {string} - SHA256 hash
   */
  calculateFileHash(buffer) {
    return crypto.createHash('sha256').update(buffer).digest('hex');
  }

  /**
   * Clean up old files from temp directory
   * @param {number} maxAgeHours - Maximum age in hours
   */
  async cleanupOldFiles(maxAgeHours = 24) {
    try {
      const files = await fs.readdir(this.tempDir);
      const now = Date.now();
      const maxAge = maxAgeHours * 60 * 60 * 1000;
      
      for (const file of files) {
        const filePath = path.join(this.tempDir, file);
        const stats = await fs.stat(filePath);
        
        if (now - stats.mtimeMs > maxAge) {
          await fs.unlink(filePath);
          logger.debug(`Cleaned up old file: ${file}`);
        }
      }
    } catch (error) {
      logger.warn(`Failed to cleanup old files: ${error.message}`);
    }
  }

  /**
   * Get file size in human-readable format
   * @param {number} bytes - File size in bytes
   * @returns {string} - Human-readable size
   */
  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Check if file exists
   * @param {string} filePath - Path to check
   * @returns {Promise<boolean>} - True if exists
   */
  async fileExists(filePath) {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }
}

module.exports = new FileUtils();