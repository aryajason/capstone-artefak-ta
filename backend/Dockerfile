# The backend for `docker compose up`. Settings come from docker-compose.yml, not from backend/.env.
FROM node:24.21.0-bookworm-slim

# Prisma needs OpenSSL to talk to the database.
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Packages first, so they're only reinstalled when package.json or package-lock.json changes.
# The dev packages stay: the startup needs the prisma command line tool.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx prisma generate

EXPOSE 3000

# Bring the database up to date, add the test users and demo data, then start the server.
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db seed && node src/server.js"]
