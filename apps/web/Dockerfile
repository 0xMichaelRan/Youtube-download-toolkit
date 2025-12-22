# Use Node.js for the build stage
FROM node:22-alpine

# Install pnpm
RUN npm install -g pnpm

# Set work directory
WORKDIR /app

# Copy dependency files
COPY apps/web/package.json apps/web/pnpm-lock.yaml ./

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy the rest of the application code
COPY apps/web/ ./

# Expose the port
EXPOSE 5001

# Run the development server
CMD ["pnpm", "dev", "--host", "0.0.0.0", "--port", "5001"]
