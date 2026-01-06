const sharp = require('sharp');
const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');

class ImageService {
  constructor() {
    this.supportedFormats = ['jpeg', 'jpg', 'png', 'tiff', 'tif', 'webp'];
    this.maxFileSize = 10 * 1024 * 1024; // 10MB
  }

  /**
   * Validate image buffer
   * @param {Buffer} buffer - Image buffer
   * @returns {Promise<Object>} - Validation result with metadata
   */
  async validateImage(buffer) {
    try {
      // Check buffer size
      if (buffer.length > this.maxFileSize) {
        throw new Error(`File size exceeds ${this.maxFileSize / 1024 / 1024}MB limit`);
      }

      // Get image metadata using sharp
      const metadata = await sharp(buffer).metadata();

      // Check if format is supported
      if (!this.supportedFormats.includes(metadata.format)) {
        throw new Error(`Unsupported image format: ${metadata.format}`);
      }

      // Check dimensions (optional limits)
      if (metadata.width > 10000 || metadata.height > 10000) {
        throw new Error('Image dimensions too large. Maximum is 10000x10000 pixels');
      }

      return {
        valid: true,
        metadata: metadata,
        format: metadata.format,
        width: metadata.width,
        height: metadata.height,
        channels: metadata.channels
      };
    } catch (error) {
      logger.error(`Image validation failed: ${error.message}`);
      return {
        valid: false,
        error: error.message
      };
    }
  }

  /**
   * Convert image to JPEG for consistent output
   * @param {Buffer} buffer - Input image buffer
   * @param {Object} options - Conversion options
   * @returns {Promise<Buffer>} - JPEG buffer
   */
//   async convertToJPEG(buffer, options = {}) {
//     const defaultOptions = {
//       quality: 90,
//       progressive: true,
//       optimizeScans: true,
//       chromaSubsampling: '4:4:4'
//     };

//     const mergedOptions = { ...defaultOptions, ...options };

//     try {
//       const jpegBuffer = await sharp(buffer)
//         .jpeg(mergedOptions)
//         .toBuffer();

//       logger.debug(`Converted image to JPEG, size: ${jpegBuffer.length} bytes`);
//       return jpegBuffer;
//     } catch (error) {
//       logger.error(`JPEG conversion failed: ${error.message}`);
//       throw new Error(`Failed to convert image: ${error.message}`);
//     }
//   }

    async convertToFormat(buffer, targetFormat, options = {}) {
    // Generic conversion method if needed later
    try {
        let pipeline = sharp(buffer);
        
        switch (targetFormat.toLowerCase()) {
        case 'jpeg':
        case 'jpg':
            pipeline = pipeline.jpeg(options);
            break;
        case 'png':
            pipeline = pipeline.png(options);
            break;
        // case 'tiff':
        //     pipeline = pipeline.tiff(options);
        //     break;
        default:
            throw new Error(`Unsupported target format: ${targetFormat}`);
        }
        
        return await pipeline.toBuffer();
    } catch (error) {
        logger.error(`Format conversion failed: ${error.message}`);
        throw error;
    }
    }

  /**
   * Save image to temporary storage
   * @param {Buffer} buffer - Image buffer
   * @param {string} filename - Output filename
   * @returns {Promise<string>} - Path to saved file
   */
  // async saveToTemp(buffer, filename) {
  //   const tempDir = path.join(__dirname, '../../temp');
    
  //   try {
  //     // Create temp directory if it doesn't exist
  //     await fs.mkdir(tempDir, { recursive: true });

  //     const filePath = path.join(tempDir, filename);
  //     await fs.writeFile(filePath, buffer);

  //     logger.debug(`Image saved to temporary storage: ${filePath}`);
  //     return filePath;
  //   } catch (error) {
  //     logger.error(`Failed to save image: ${error.message}`);
  //     throw new Error(`Failed to save image: ${error.message}`);
  //   }
  // }

  /**
   * Clean up temporary files
   * @param {string} filePath - Path to file to delete
   */
  async cleanupTempFile(filePath) {
    try {
      if (filePath && filePath.includes('temp')) {
        await fs.unlink(filePath);
        logger.debug(`Cleaned up temporary file: ${filePath}`);
      }
    } catch (error) {
      // Don't throw error for cleanup failures
      logger.warn(`Failed to cleanup temp file ${filePath}: ${error.message}`);
    }
  }

  /**
   * Extract EXIF data from image
   * @param {Buffer} buffer - Image buffer
   * @returns {Promise<Object>} - EXIF metadata
   */
  async extractExifData(buffer) {
    try {
      const metadata = await sharp(buffer).metadata();
      
      // Return relevant EXIF data
      return {
        make: metadata.make || null,
        model: metadata.model || null,
        exposureTime: metadata.exposure || null,
        fNumber: metadata.fnumber || null,
        iso: metadata.iso || null,
        dateTime: metadata.exif?.DateTimeOriginal || null,
        orientation: metadata.orientation || null
      };
    } catch (error) {
      logger.warn(`Failed to extract EXIF data: ${error.message}`);
      return {};
    }
  }
}

module.exports = new ImageService();