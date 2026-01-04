FROM node:18-alpine

# Install dependencies for Sharp
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    vips-dev \
    && rm -rf /var/cache/apk/*

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source
COPY . .

# Install nodemon globally for hot reload
RUN npm install -g nodemon

# Expose port
EXPOSE 3000

# Start with nodemon for development
CMD ["nodemon", "src/server.js"]