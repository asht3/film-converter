// const express = require('express');
// const cors = require('cors');
// const helmet = require('helmet');
// const apiRoutes = require('./routes/apiRoutes');
// const errorHandler = require('./middlewares/errorHandler');
// const {apiLimiter, uploadLimiter} = require('./middlewares/rateLimiter');

// require('dotenv').config();

// const app = express();

// // Security middlewares
// app.use(helmet());
// app.use(cors());
// app.use(apiLimiter);
// app.use('/api/upload', uploadLimiter);


// // Body parsing
// app.use(express.json());
// app.use(express.urlencoded({ extended: true }));

// app.use('/api', apiRoutes);

// // Health check
// app.get('/health', (req, res) => {
//   res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
// });

// app.use(errorHandler);

// module.exports = app;

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const apiRoutes = require('./routes/apiRoutes');
const errorHandler = require('./middlewares/errorHandler');
const { apiLimiter } = require('./middlewares/rateLimiter');
require('dotenv').config();

const app = express();

// Enable CORS for development
app.use(cors({
    origin: true,  // Allow all origins during dev
    credentials: true
}));

// Security
app.use(helmet());

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// General rate limiting for all requests
app.use(apiLimiter);

// API routes
app.use('/api', apiRoutes);

// Simple health check
app.get('/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.get('/', (req, res) => {
    res.json({ 
        message: 'Film Restorer API',
        endpoints: {
            invert: 'POST /api/invert',
            health: 'GET /health',
            apiHealth: 'GET /api/health'
        }
    });
});

// Error handler
app.use(errorHandler);

module.exports = app;