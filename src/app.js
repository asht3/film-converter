const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const apiRoutes = require('./routes/apiRoutes');
const errorHandler = require('./middlewares/errorHandler');
// const rateLimiter = require('./middlewares/rateLimiter');
const {apiLimiter, uploadLimiter} = require('./middlewares/rateLimiter');

require('dotenv').config();

const app = express();

// Security middlewares
app.use(helmet());
app.use(cors());
// app.use(rateLimiter);
app.use(apiLimiter);
app.use('/api/upload', uploadLimiter);


// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api', apiRoutes);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.use(errorHandler);

module.exports = app;