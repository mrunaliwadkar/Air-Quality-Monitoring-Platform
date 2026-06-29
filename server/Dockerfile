FROM node:20-alpine

# Set production env
ENV NODE_ENV=production
ENV PORT=5000

WORKDIR /app

# Copy dependency specifications
COPY package.json ./

# Install only production dependencies
RUN npm install --only=production

# Copy application code
COPY . .

# Expose server port
EXPOSE 5000

# Run Express server
CMD ["node", "src/server.js"]
