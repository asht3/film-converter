const sharp = require('sharp');
const filmProfiles = require('../utils/filmProfiles');
const logger = require('../utils/logger');

class FilmProcessor {
  /**
   * Invert a negative film image
   * @param {Buffer} imageBuffer - Input image buffer
   * @param {string} filmType - Type of film (color_negative, bw, slide)
   * @param {Object} options - Processing options
   * @returns {Buffer} Processed image buffer
   */
  async invertNegative(imageBuffer, filmType = 'color_negative', options = {}) {
    try {
      // Get film profile
      const profile = filmProfiles.getProfile(filmType);
      
      // Load image with sharp
      let pipeline = sharp(imageBuffer)
        .ensureAlpha() // Ensure alpha channel exists
        .raw(); // Work with raw pixel data

      // Get image metadata
      const metadata = await pipeline.metadata();
      const originalFormat = metadata.format;
      
      // Apply inversion based on film type
      let processedBuffer;
      
      if (filmType === 'color_negative') {
        processedBuffer = await this.processColorNegative(pipeline, metadata, profile);
      } else if (filmType === 'bw') {
        processedBuffer = await this.processBlackWhite(pipeline, metadata);
      } else if (filmType === 'slide') {
        processedBuffer = await this.processSlide(pipeline, metadata);
      }

      // Auto color correction (if enabled)
      if (options.autoCorrect && filmType === 'color_negative') {
        processedBuffer = await this.autoColorCorrect(processedBuffer, metadata);
      }

      const finalImage = sharp(processedBuffer, {
        raw: {
          width: metadata.width,
          height: metadata.height,
          channels: 4
        }
      });

      // Apply format-specific settings based on original format
      let outputBuffer;
      switch (originalFormat) {
        case 'jpeg':
        case 'jpg':
          outputBuffer = await finalImage
            .jpeg({ 
              quality: options.quality || 90,
              progressive: true 
            })
            .toBuffer();
          break;
          
        case 'png':
          outputBuffer = await finalImage
            .png({ 
              compressionLevel: 9,
              adaptiveFiltering: true 
            })
            .toBuffer();
          break;
        // TODO: implement TIFF handling
        // case 'tiff':
        // case 'tif':
        //   outputBuffer = await finalImage
        //     .tiff({ 
        //       compression: 'lzw',
        //       quality: 100 
        //     })
        //     .toBuffer();
        //   break;
          
        default:
          // Fallback to JPEG for unknown formats
          outputBuffer = await finalImage
            .jpeg({ quality: 90 })
            .toBuffer();
      }
      
      return {
        buffer: outputBuffer,
        format: originalFormat,
        mimeType: this.getMimeType(originalFormat)
      };

      // Convert back to JPEG (REMOVE FOR NOW)
      // const finalImage = sharp(processedBuffer, {
      //   raw: {
      //     width: metadata.width,
      //     height: metadata.height,
      //     channels: 4 // RGBA
      //   }
      // }).jpeg({ quality: 90 });

      // return await finalImage.toBuffer();

    } catch (error) {
      logger.error(`Processing failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get MIME type based on image format
   */
  getMimeType(format) {
    const mimeTypes = {
      jpeg: 'image/jpeg',
      jpg: 'image/jpeg',
      png: 'image/png',
      tiff: 'image/tiff',
      tif: 'image/tiff',
      webp: 'image/webp'
    };
    return mimeTypes[format] || 'image/jpeg';
  }

  /**
   * Process color negative film (C-41 process)
   */
  async processColorNegative(pipeline, metadata, profile) {
    const { width, height } = metadata;
    
    // Get pixel data
    const rawBuffer = await pipeline.toBuffer();
    
    // Create new buffer for processed image
    const processedBuffer = Buffer.alloc(rawBuffer.length);
    
    // Process each pixel
    for (let i = 0; i < rawBuffer.length; i += 4) {
      const r = rawBuffer[i];
      const g = rawBuffer[i + 1];
      const b = rawBuffer[i + 2];
      const a = rawBuffer[i + 3];
      
      // Invert colors
      let invertedR = 255 - r;
      let invertedG = 255 - g;
      let invertedB = 255 - b;
      
      // Apply film-specific color correction matrix
      // Compensate for orange mask in color negatives
      const correctedR = Math.min(255, Math.max(0,
        profile.matrix[0][0] * invertedR +
        profile.matrix[0][1] * invertedG +
        profile.matrix[0][2] * invertedB
      ));
      
      const correctedG = Math.min(255, Math.max(0,
        profile.matrix[1][0] * invertedR +
        profile.matrix[1][1] * invertedG +
        profile.matrix[1][2] * invertedB
      ));
      
      const correctedB = Math.min(255, Math.max(0,
        profile.matrix[2][0] * invertedR +
        profile.matrix[2][1] * invertedG +
        profile.matrix[2][2] * invertedB
      ));
      
      // Store processed pixel
      processedBuffer[i] = correctedR;
      processedBuffer[i + 1] = correctedG;
      processedBuffer[i + 2] = correctedB;
      processedBuffer[i + 3] = a; // Preserve alpha
    }
    
    return processedBuffer;
  }

  /**
   * Process black and white negative
   */
  async processBlackWhite(pipeline, metadata) {
    const rawBuffer = await pipeline.toBuffer();
    const processedBuffer = Buffer.alloc(rawBuffer.length);
    
    for (let i = 0; i < rawBuffer.length; i += 4) {
      // Convert to grayscale, then invert
      const gray = 0.299 * rawBuffer[i] + 
                   0.587 * rawBuffer[i + 1] + 
                   0.114 * rawBuffer[i + 2];
      
      const inverted = 255 - gray;
      
      processedBuffer[i] = inverted;     // R
      processedBuffer[i + 1] = inverted; // G
      processedBuffer[i + 2] = inverted; // B
      processedBuffer[i + 3] = rawBuffer[i + 3]; // A
    }
    
    return processedBuffer;
  }

  /**
   * Auto color correction for color negatives
   */
  async autoColorCorrect(buffer, metadata) {
    // Simple auto-white balance using gray world assumption
    let totalR = 0, totalG = 0, totalB = 0;
    const pixelCount = metadata.width * metadata.height;
    
    for (let i = 0; i < buffer.length; i += 4) {
      totalR += buffer[i];
      totalG += buffer[i + 1];
      totalB += buffer[i + 2];
    }
    
    const avgR = totalR / pixelCount;
    const avgG = totalG / pixelCount;
    const avgB = totalB / pixelCount;
    
    // Calculate gain factors
    const grayValue = (avgR + avgG + avgB) / 3;
    const gainR = grayValue / avgR;
    const gainG = grayValue / avgG;
    const gainB = grayValue / avgB;
    
    // Apply gains
    for (let i = 0; i < buffer.length; i += 4) {
      buffer[i] = Math.min(255, buffer[i] * gainR);
      buffer[i + 1] = Math.min(255, buffer[i + 1] * gainG);
      buffer[i + 2] = Math.min(255, buffer[i + 2] * gainB);
    }
    
    return buffer;
  }
}

module.exports = new FilmProcessor();