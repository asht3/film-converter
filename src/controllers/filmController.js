exports.invertNegative = async (req, res, next) => {
  try {
    // Validate request
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    // Get parameters with defaults
    const filmType = req.body.filmType || 'color_negative';
    const autoCorrect = req.body.autoCorrect !== 'false';

    // Process the image - now returns {buffer, format, mimeType}
    const processedResult = await filmProcessor.invertNegative(
      req.file.buffer,
      filmType,
      { 
        autoCorrect,
        quality: req.body.quality || 90 
      }
    );

    // Set appropriate headers based on format
    const extension = processedResult.format;
    const mimeType = processedResult.mimeType;
    
    res.set('Content-Type', mimeType);
    res.set('Content-Disposition', `attachment; filename="restored.${extension}"`);
    
    // Add format info to headers
    res.set('X-Image-Format', extension);
    res.set('X-Processing-Time', `${Date.now() - startTime}ms`);
    
    res.send(processedResult.buffer);

    logger.info(`Processed ${req.file.originalname} -> ${extension}, type: ${filmType}`);

  } catch (error) {
    logger.error(`Processing error: ${error.message}`);
    next(error);
  }
};