const express = require('express');
const router = express.Router();
const filmController = require('../controllers/filmController');
const healthController = require('../controllers/healthController');
const fileUpload = require('../middlewares/fileUpload');
const { apiLimiter, uploadLimiter } = require('../middlewares/rateLimiter');

// Health check endpoints (no rate limiting)
router.get('/health', healthController.getHealth);
router.get('/ready', healthController.getReadiness);
router.get('/live', healthController.getLiveness);

// Film processing endpoints (with rate limiting)
router.post('/invert',
  apiLimiter,
  uploadLimiter,
  fileUpload.single('image'),
  filmController.invertNegative
);

// TODO: multiple files for batch processing
// router.post('/batch-invert',
//   apiLimiter,
//   uploadLimiter,
//   fileUpload.array('images', 10),
//   filmController.batchInvert
// );

// Film profiles endpoint (future feature)
// router.get('/profiles',
//   apiLimiter,
//   filmController.getFilmProfiles
// );

// Add custom film profile (future feature)
// router.post('/profiles',
//   apiLimiter,
//   filmController.addFilmProfile
// );

module.exports = router;