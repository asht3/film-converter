const filmProcessor = require('../services/filmProcessor');
const validationService = require('../services/validationService');
const logger = require('../utils/logger');

exports.invertNegative = async (req, res, next) => {
  try {
    // Validate request
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    // Get parameters with defaults
    const filmType = req.body.filmType || 'color_negative';
    const autoCorrect = req.body.autoCorrect !== 'false'; // Default true

    const processedImage = await filmProcessor.invertNegative(
      req.file.buffer,
      filmType,
      { autoCorrect }
    );

    // Send response
    res.set('Content-Type', 'image/jpeg');
    res.set('Content-Disposition', 'attachment; filename="restored.jpg"');
    res.send(processedImage);

    logger.info(`Processed image: ${req.file.originalname}, type: ${filmType}`);

  } catch (error) {
    logger.error(`Processing error: ${error.message}`);
    next(error);
  }
};