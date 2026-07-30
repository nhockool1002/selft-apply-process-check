FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package definition
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY . .

# Create data directory for SQLite persistence
RUN mkdir -p /app/data

# Environment variables
ENV PORT=3667
ENV NODE_ENV=production

# Expose port
EXPOSE 3667

# Healthcheck
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3667/health || exit 1

# Start server
CMD ["node", "src/server.js"]
