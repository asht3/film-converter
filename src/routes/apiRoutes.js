const express = require('express');
const router = express.Router();
const filmController = require('../controllers/filmController');
const fileUpload = require('../middlewares/fileUpload');

// POST /api/invert - Invert negative film
router.post('/invert', 
  fileUpload.single('image'),
  filmController.invertNegative
);

// POST /api/batch-invert - Process multiple images (future feature)
// router.post('/batch-invert',
//   fileUpload.array('images', 10),
//   filmController.batchInvert
// );

module.exports = router;