# Stage 1: Build the React Application
FROM node:20-alpine AS build
WORKDIR /app

# Copy package configuration
COPY package.json ./

# Install dependencies (use legacy-peer-deps due to React 19 vs recharts/lucide peer conflicts)
RUN npm install --legacy-peer-deps

# Copy application sources
COPY . .

# Build assets (produces build files in /app/dist)
RUN npm run build

# Stage 2: Serve with Nginx
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
