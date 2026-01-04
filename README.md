# Negative Film Restorer

A basic REST API for inverting and restoring scanned negative film images. This service provides color correction and uses restoration algorithms to convert film negatives into images.

## Overview

The Film Restorer processes scanned negative film images using color correction matrices. It supports various film types and preserves original image formats during processing.

## Key Features

- **Film-Specific Processing**: Custom color matrices for different film types
- **Format Preservation**: Maintains original image format (JPEG, PNG)
- **No Storage Policy**: Images are processed in memory and not stored
- **Other Features**: Includes logging, rate limiting, and error handling

## Technology Stack

- **Runtime**: Node.js (v16+)
- **Framework**: Express.js
- **Image Processing**: Sharp (libvips)
- **Validation**: Joi
- **Logging**: Winston
- **Security**: Helmet, CORS, rate limiting

## Quick Start

### Prerequisites

- Node.js 16.x or higher
- npm 7.x or higher

### Installation

1. Clone the repository:
```bash
git clone https://github.com/asht3/negative-film-restorer.git
cd negative-film-restorer
```
2. Install dependencies: Docker or Docker Desktop
3. Start the development server by typing the following commands in the terminal:
```
# Start with hot reload
docker-compose up

# Start in background
docker-compose up -d

# Rebuild and start
docker-compose up --build
```
Check if service is running
```
docker-compose ps
```
Health test can be run with this command:
```
curl http://localhost:3000/health
```
Stop the container wit this command:
```
docker stop film-restorer
```

## Supported Film Types
1. color_negative: Generic C-41 process color negative
2. bw: Black and white negative film

## Image Format Support
- JPEG/JPG
- PNG

## Output Formats
- Same as input (default)

## Implemented Security Features
- Rate limiting (100 requests/15 minutes)
- File type validation
- File size limits (10MB)
- CORS configuration
- Security headers (Helmet)
- Input sanitization
- Memory-based processing (no disk storage)

## Security Considerations
- Images are processed in memory and not persisted
- No user authentication required for MVP
- File uploads are validated before processing
- Request rate limiting prevents abuse

## Memory Usage
- Processes images in memory buffers
- Automatic cleanup of temporary files
- No database overhead

## Common Error Responses

| Status Code | Error                          | Description                          |
|-------------|--------------------------------|--------------------------------------|
| 400         | No image file provided         | Missing required file parameter      |
| 400         | Invalid file upload            | Unsupported file type or format     |
| 413         | File too large                | Exceeds 10MB size limit             |
| 415         | Unsupported image format       | File type not supported              |
| 429         | Too many requests              | Rate limit exceeded                  |
| 500         | Internal server error          | Processing failed                    |

## Future Improvements in Color Negative Film Processing

The current focus is on achieving a more balanced color rendition, especially for films that exhibit cooler tones, such as Portra 400. The goal is to develop methods that ensure restored images reflect a more natural color palette across the spectrum. 