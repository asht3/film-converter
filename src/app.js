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

// const express = require('express');
// const cors = require('cors');
// const helmet = require('helmet');
// const apiRoutes = require('./routes/apiRoutes');
// const errorHandler = require('./middlewares/errorHandler');
// const { apiLimiter } = require('./middlewares/rateLimiter');
// require('dotenv').config();

// const app = express();

// // Enable CORS for development
// app.use(cors({
//     origin: true,  // Allow all origins during dev
//     credentials: true
// }));

// // Security
// app.use(helmet());

// // Body parsing
// app.use(express.json());
// app.use(express.urlencoded({ extended: true }));

// // General rate limiting for all requests
// app.use(apiLimiter);

// // API routes
// app.use('/api', apiRoutes);

// // Simple health check
// app.get('/health', (req, res) => {
//     res.json({ status: 'OK', timestamp: new Date().toISOString() });
// });

// app.get('/', (req, res) => {
//     res.json({ 
//         message: 'Film Restorer API',
//         endpoints: {
//             invert: 'POST /api/invert',
//             health: 'GET /health',
//             apiHealth: 'GET /api/health'
//         }
//     });
// });

// // Error handler
// app.use(errorHandler);

// module.exports = app;

const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const apiRoutes = require('./routes/apiRoutes');
const errorHandler = require('./middlewares/errorHandler');
require('dotenv').config();

const app = express();

app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            // Allow images from blob: URLs and data: URLs
            imgSrc: ["'self'", "data:", "blob:"],
            // Allow scripts and event handlers
            scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
            scriptSrcAttr: ["'unsafe-inline'"],  // Allow onclick handlers
            scriptSrcElem: ["'self'"],
            // Allow styles from Google Fonts and inline styles
            styleSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com", "https://fonts.googleapis.com"],
            styleSrcElem: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com"],
            // Allow fonts from Google and CDN
            fontSrc: ["'self'", "https://cdnjs.cloudflare.com", "https://fonts.gstatic.com", "data:"],
            // Allow connections to self (API calls)
            connectSrc: ["'self'", "http://localhost:3000", "ws://localhost:3000"],
            // Allow iframes from same origin
            frameSrc: ["'self'"],
            // Allow object/embed from same origin
            objectSrc: ["'none'"],
            // Media sources
            mediaSrc: ["'self'"],
            // Form actions
            formAction: ["'self'"],
            // Upgrade insecure requests
            upgradeInsecureRequests: []
        }
    },
    // Allow blob URLs and cross-origin resources
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
    crossOriginOpenerPolicy: { policy: "unsafe-none" }
}));

// Enable CORS
app.use(cors());

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, '..')));

// API routes
app.use('/api', apiRoutes);

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'index.html'));
});

// Error handler
app.use(errorHandler);

module.exports = app;