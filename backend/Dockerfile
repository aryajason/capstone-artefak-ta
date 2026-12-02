# Backend untuk `docker compose up`. Setting-nya diambil dari docker-compose.yml, bukan dari backend/.env.
FROM node:24.21.0-bookworm-slim

# Prisma butuh OpenSSL untuk terhubung ke database.
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install package dulu. Jadi package hanya di-install ulang kalau package.json atau package-lock.json berubah.
# Package dev tidak dihapus, karena saat start kita butuh command line tool prisma.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx prisma generate

EXPOSE 3000

# Update database ke versi terbaru, tambahkan test user dan data demo, lalu jalankan server.
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db seed && node src/server.js"]
