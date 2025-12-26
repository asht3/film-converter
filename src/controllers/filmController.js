const filmProcessor = require('../services/filmProcessor');
const validationService = require('../services/validationService');
const imageService = require('../services/imageService');
const filmProfiles = require('../utils/filmProfiles');
const logger = require('../utils/logger');

class FilmController {
  /**
   * Process and invert a single negative film image
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @param {Function} next - Express next middleware function
   */
  async invertNegative(req, res, next) {
    const startTime = Date.now();
    
    try {
      // Validate request contains a file
      if (!req.file) {
        return res.status(400).json({ 
          success: false,
          error: 'No image file provided. Please upload an image.' 
        });
      }

      // Log incoming request
      logger.info('Invert request received', {
        filename: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype,
        ip: req.ip
      });

      // Validate and sanitize request parameters
      const params = validationService.validateInvertRequest(req.body);
      
      // Validate the uploaded file
      validationService.validateFile(req.file);
      
      // Process the image - returns {buffer, format, mimeType, size}
      const processedResult = await filmProcessor.invertNegative(
        req.file.buffer,
        params.filmType,
        { 
          autoCorrect: params.autoCorrect,
          quality: params.quality,
          outputFormat: params.outputFormat,
          preserveExif: params.preserveExif,
          cropBorder: params.cropBorder
        }
      );

      // Calculate processing time
      const processingTime = Date.now() - startTime;
      
      // Set response headers
      const headers = {
        'Content-Type': processedResult.mimeType,
        'Content-Disposition': `attachment; filename="restored_${Date.now()}.${processedResult.format}"`,
        'X-Image-Format': processedResult.format,
        'X-Processing-Time': `${processingTime}ms`,
        'X-Input-Size': req.file.size,
        'X-Output-Size': processedResult.size,
        'X-Compression-Ratio': `${(processedResult.size / req.file.size * 100).toFixed(1)}%`,
        'X-Film-Type': params.filmType
      };

      // Send headers
      Object.keys(headers).forEach(key => {
        res.set(key, headers[key]);
      });

      // Send the processed image buffer
      res.send(processedResult.buffer);

      // Log successful processing
      logger.info('Image processed successfully', {
        filename: req.file.originalname,
        originalFormat: req.file.mimetype,
        outputFormat: processedResult.format,
        filmType: params.filmType,
        processingTime: `${processingTime}ms`,
        inputSize: req.file.size,
        outputSize: processedResult.size,
        ip: req.ip
      });

    } catch (error) {
      // Log error with context
      logger.error('Image processing failed', {
        error: error.message,
        filename: req.file?.originalname || 'unknown',
        filmType: req.body?.filmType || 'unknown',
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
        ip: req.ip
      });
      
      // Pass error to error handling middleware
      next(error);
    }
  }

  /**
   * Process multiple images in batch
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @param {Function} next - Express next middleware function
   */
  async batchInvert(req, res, next) {
    const startTime = Date.now();
    
    try {
      // Validate request contains files
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ 
          success: false,
          error: 'No image files provided. Please upload at least one image.' 
        });
      }

      // Validate batch size
      if (req.files.length > 10) {
        return res.status(400).json({
          success: false,
          error: 'Too many files. Maximum batch size is 10 images.'
        });
      }

      // Validate and sanitize request parameters
      const params = validationService.validateBatchRequest(req.body);
      
      logger.info('Batch invert request received', {
        fileCount: req.files.length,
        filmType: params.filmType,
        outputFormat: params.outputFormat,
        ip: req.ip
      });

      // Process each image
      const results = [];
      const successfulProcesses = [];
      
      for (const [index, file] of req.files.entries()) {
        try {
          // Validate individual file
          validationService.validateFile(file);
          
          // Process the image
          const processedResult = await filmProcessor.invertNegative(
            file.buffer,
            params.filmType,
            { 
              autoCorrect: params.autoCorrect,
              outputFormat: params.outputFormat,
              quality: params.quality || 90
            }
          );
          
          // Store successful result
          successfulProcesses.push({
            originalName: file.originalname,
            buffer: processedResult.buffer,
            format: processedResult.format,
            mimeType: processedResult.mimeType,
            size: processedResult.size
          });
          
          results.push({
            filename: file.originalname,
            success: true,
            size: processedResult.size,
            format: processedResult.format,
            processingTime: 'completed'
          });
          
          logger.debug(`Processed file ${index + 1}/${req.files.length}`, {
            filename: file.originalname,
            status: 'success'
          });
          
        } catch (fileError) {
          // Log individual file failure but continue processing others
          results.push({
            filename: file.originalname,
            success: false,
            error: fileError.message,
            processingTime: 'failed'
          });
          
          logger.warn(`Failed to process file ${index + 1}/${req.files.length}`, {
            filename: file.originalname,
            error: fileError.message
          });
        }
      }

      const totalProcessingTime = Date.now() - startTime;
      const successfulCount = results.filter(r => r.success).length;
      const failedCount = results.filter(r => !r.success).length;

      // For now, return summary (future: implement ZIP file creation)
      const response = {
        success: true,
        summary: {
          total: req.files.length,
          successful: successfulCount,
          failed: failedCount,
          processingTime: `${totalProcessingTime}ms`,
          averageTimePerImage: `${Math.round(totalProcessingTime / req.files.length)}ms`
        },
        results: results,
        downloadOptions: {
          note: 'Batch download not yet implemented. Each file was processed individually.',
          suggestion: 'Future versions will provide ZIP download option.'
        }
      };

      res.status(200).json(response);

      logger.info('Batch processing completed', {
        total: req.files.length,
        successful: successfulCount,
        failed: failedCount,
        processingTime: `${totalProcessingTime}ms`,
        ip: req.ip
      });

    } catch (error) {
      logger.error('Batch processing failed', {
        error: error.message,
        fileCount: req.files?.length || 0,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
        ip: req.ip
      });
      
      next(error);
    }
  }

  /**
   * Get all available film profiles
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @param {Function} next - Express next middleware function
   */
  async getFilmProfiles(req, res, next) {
    try {
      const profiles = filmProfiles.getAllProfiles();
      
      // Add usage statistics (could be expanded with real stats from database)
      const profilesWithStats = profiles.map(profile => ({
        ...profile,
        usage: {
          example: 'This is example data',
          recommendedFor: this.getRecommendedUse(profile.id)
        }
      }));

      const response = {
        success: true,
        count: profiles.length,
        profiles: profilesWithStats,
        defaultProfile: 'color_negative',
        note: 'Profiles contain color correction matrices specific to film types'
      };

      res.status(200).json(response);

      logger.debug('Film profiles requested', {
        profileCount: profiles.length,
        ip: req.ip
      });

    } catch (error) {
      logger.error('Failed to retrieve film profiles', {
        error: error.message,
        ip: req.ip
      });
      
      next(error);
    }
  }

  /**
   * Add a custom film profile (future feature - demo only)
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @param {Function} next - Express next middleware function
   */
  async addFilmProfile(req, res, next) {
    try {
      // Validate profile data
      const profileData = validationService.validateFilmProfile(req.body);
      
      // Generate a unique ID for the custom profile
      const profileId = `custom_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // In a real application, you would save this to a database
      // For demo purposes, we'll return the validated data with a mock response
      const mockSavedProfile = {
        id: profileId,
        ...profileData,
        isCustom: true,
        createdAt: new Date().toISOString(),
        createdBy: req.ip // In real app, this would be user ID
      };

      const response = {
        success: true,
        message: 'Film profile validated successfully',
        note: 'In a production environment, this profile would be saved to a database.',
        profile: mockSavedProfile,
        nextSteps: [
          'Store in database for future use',
          'Validate color matrix with test images',
          'Add to user profile if user system is implemented'
        ]
      };

      res.status(201).json(response);

      logger.info('Custom film profile created (demo)', {
        profileId: profileId,
        profileName: profileData.name,
        ip: req.ip
      });

    } catch (error) {
      logger.error('Failed to create film profile', {
        error: error.message,
        ip: req.ip
      });
      
      next(error);
    }
  }

  /**
   * Process an image with advanced options (future feature)
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @param {Function} next - Express next middleware function
   */
  async advancedInvert(req, res, next) {
    try {
      // This demonstrates how to add future features
      // Currently returns a placeholder response
      
      const response = {
        success: true,
        message: 'Advanced features are not yet implemented',
        availableSoon: [
          'Manual color curve adjustments',
          'Dust and scratch removal',
          'Film grain simulation',
          'Vignette correction',
          'Perspective correction'
        ],
        apiEndpoint: '/api/advanced/invert',
        status: 'planned'
      };

      res.status(200).json(response);

      logger.debug('Advanced invert endpoint accessed', {
        ip: req.ip,
        featuresRequested: req.body?.features || []
      });

    } catch (error) {
      next(error);
    }
  }

  /**
   * Helper method to get recommended use for film profiles
   * @param {string} profileId - Film profile ID
   * @returns {string} Recommended use description
   */
  getRecommendedUse(profileId) {
    const recommendations = {
      color_negative: 'Most color negative films (Kodak, Fuji, etc.)',
      bw: 'Black and white negative films',
      slide: 'Slide films (E-6 process)',
      kodak_portra: 'Kodak Portra films (160, 400, 800)',
      fuji_superia: 'Fuji Superia films',
      ilford_hp5: 'Ilford HP5 Plus black and white film'
    };
    
    return recommendations[profileId] || 'General use';
  }

  /**
   * Validate image before processing (optional pre-check)
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @param {Function} next - Express next middleware function
   */
  async validateImage(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: 'No image file provided'
        });
      }

      // Validate the file
      validationService.validateFile(req.file);
      
      // Get image metadata
      const validation = await imageService.validateImage(req.file.buffer);
      
      if (!validation.valid) {
        return res.status(400).json({
          success: false,
          error: 'Invalid image',
          details: validation.error
        });
      }

      const response = {
        success: true,
        validation: {
          isValid: true,
          format: validation.format,
          width: validation.width,
          height: validation.height,
          channels: validation.channels,
          size: req.file.size,
          estimatedProcessingTime: this.estimateProcessingTime(validation)
        },
        compatibleProfiles: this.getCompatibleProfiles(validation.format),
        recommendations: this.getValidationRecommendations(validation)
      };

      res.status(200).json(response);

      logger.debug('Image validation successful', {
        filename: req.file.originalname,
        format: validation.format,
        dimensions: `${validation.width}x${validation.height}`,
        ip: req.ip
      });

    } catch (error) {
      logger.error('Image validation failed', {
        error: error.message,
        filename: req.file?.originalname || 'unknown',
        ip: req.ip
      });
      
      next(error);
    }
  }

  /**
   * Estimate processing time based on image characteristics
   * @param {Object} metadata - Image metadata
   * @returns {string} Estimated time
   */
  estimateProcessingTime(metadata) {
    const megapixels = (metadata.width * metadata.height) / 1000000;
    
    if (megapixels < 2) return 'Less than 1 second';
    if (megapixels < 8) return '1-3 seconds';
    if (megapixels < 20) return '3-10 seconds';
    return '10+ seconds';
  }

  /**
   * Get compatible film profiles for a given image format
   * @param {string} format - Image format
   * @returns {Array} List of compatible profiles
   */
  getCompatibleProfiles(format) {
    const allProfiles = filmProfiles.getAllProfiles();
    
    // All profiles are compatible with all formats
    // This could be expanded with format-specific recommendations
    return allProfiles.map(profile => profile.id);
  }

  /**
   * Get validation recommendations based on image characteristics
   * @param {Object} validation - Validation results
   * @returns {Array} List of recommendations
   */
  getValidationRecommendations(validation) {
    const recommendations = [];
    
    if (validation.width > 4000 || validation.height > 4000) {
      recommendations.push({
        type: 'warning',
        message: 'Large image detected. Processing may be slower.',
        suggestion: 'Consider resizing to under 4000px on the longest side.'
      });
    }
    
    if (validation.channels === 1) {
      recommendations.push({
        type: 'info',
        message: 'Grayscale image detected.',
        suggestion: 'Use Black & White film profile for best results.'
      });
    }
    
    if (validation.format === 'tiff' || validation.format === 'tif') {
      recommendations.push({
        type: 'info',
        message: 'TIFF format preserves maximum quality.',
        suggestion: 'Output will also be TIFF to maintain quality.'
      });
    }
    
    return recommendations;
  }
}

module.exports = new FilmController();