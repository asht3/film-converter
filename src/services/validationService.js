const Joi = require('joi');
const logger = require('../utils/logger');

class ValidationService {
  constructor() {
    // Define all film types
    this.filmTypes = [
      'color_negative',
      'bw',
      // 'slide',
      // 'kodak_portra',
      // 'fuji_superia',
      // 'ilford_hp5'
    ];

    // Joi schemas for validation
    this.schemas = {
      invertRequest: Joi.object({
        filmType: Joi.string()
          .valid(...this.filmTypes)
          .default('color_negative')
          .description('Type of film to process'),
        
        autoCorrect: Joi.boolean()
          .default(true)
          .description('Apply automatic color correction'),
        
        preserveExif: Joi.boolean()
          .default(true)
          .description('Preserve EXIF metadata in output'),
        
        quality: Joi.number()
          .min(1)
          .max(100)
          .default(90)
          .when('format', {
                is: Joi.string().valid('png', 'tiff'),
                then: Joi.optional(),
                otherwise: Joi.required()
            }),
        //   .description('Output JPEG quality (1-100)'),

        outputFormat: Joi.string()
        .valid('original', 'jpeg', 'png', 'tiff')
        .default('original')
        .description('Output format (original preserves input format)'),
        
        cropBorder: Joi.boolean()
          .default(false)
          .description('Auto-crop film borders')
      }),

      batchRequest: Joi.object({
        filmType: Joi.string()
          .valid(...this.filmTypes)
          .default('color_negative'),
        
        autoCorrect: Joi.boolean().default(true),
        
        outputFormat: Joi.string()
          .valid('jpeg', 'png', 'tiff')
          .default('jpeg'),
        
        zipOutput: Joi.boolean()
          .default(false)
          .description('Return processed images as a ZIP file')
      }),

      filmProfile: Joi.object({
        name: Joi.string().min(1).max(100).required(),
        matrix: Joi.array()
          .length(3)
          .items(
            Joi.array().length(3).items(Joi.number())
          )
          .required(),
        baseDensity: Joi.number().min(0).max(2).default(0.5),
        description: Joi.string().max(500).optional()
      })
    };
  }

  /**
   * Validate inversion request parameters
   * @param {Object} params - Request parameters
   * @returns {Object} - Validated and sanitized parameters
   */
  validateInvertRequest(params) {
    try {
      const validated = this.schemas.invertRequest.validate(params, {
        stripUnknown: true, // Remove unknown fields
        convert: true      // Convert types where possible
      });

      if (validated.error) {
        const error = new Error('Validation failed');
        error.name = 'ValidationError';
        error.details = validated.error.details;
        throw error;
      }

      logger.debug(`Validated invert request: ${JSON.stringify(validated.value)}`);
      return validated.value;
    } catch (error) {
      logger.error(`Validation error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Validate batch request parameters
   * @param {Object} params - Batch request parameters
   * @returns {Object} - Validated parameters
   */
  validateBatchRequest(params) {
    try {
      const validated = this.schemas.batchRequest.validate(params, {
        stripUnknown: true,
        convert: true
      });

      if (validated.error) {
        const error = new Error('Batch validation failed');
        error.name = 'ValidationError';
        error.details = validated.error.details;
        throw error;
      }

      return validated.value;
    } catch (error) {
      logger.error(`Batch validation error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Validate film profile data
   * @param {Object} profile - Film profile data
   * @returns {Object} - Validated profile
   */
  validateFilmProfile(profile) {
    try {
      const validated = this.schemas.filmProfile.validate(profile, {
        stripUnknown: true,
        convert: true
      });

      if (validated.error) {
        const error = new Error('Film profile validation failed');
        error.name = 'ValidationError';
        error.details = validated.error.details;
        throw error;
      }

      // Additional validation: matrix should produce valid colors
      const matrix = validated.value.matrix;
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          if (Math.abs(matrix[i][j]) > 3) {
            throw new Error(`Matrix value at [${i}][${j}] is too extreme`);
          }
        }
      }

      return validated.value;
    } catch (error) {
      logger.error(`Film profile validation error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Validate file object
   * @param {Object} file - Multer file object
   * @returns {boolean} - True if valid
   */
  validateFile(file) {
    if (!file) {
      throw new Error('No file provided');
    }

    if (!file.buffer || file.buffer.length === 0) {
      throw new Error('File is empty');
    }

    if (file.size > 10 * 1024 * 1024) {
      throw new Error('File size exceeds 10MB limit');
    }

    const allowedMimes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/tiff',
      'image/tif',
      'image/webp'
    ];

    if (!allowedMimes.includes(file.mimetype)) {
      throw new Error(`Unsupported MIME type: ${file.mimetype}`);
    }

    return true;
  }
}

module.exports = new ValidationService();