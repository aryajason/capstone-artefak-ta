# Frontend untuk `docker compose up`. Versi Node sama dengan backend.
FROM node:24.21.0-bookworm-slim

WORKDIR /app

# Install package dulu. Jadi package hanya di-install ulang kalau package.json atau package-lock.json berubah.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Alamat backend yang dipanggil oleh browser. Next.js menulis nilai ini ke dalam hasil build, jadi harus diatur
# sebelum npm run build.
ARG NEXT_PUBLIC_API_URL=http://localhost:3000
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN npm run build

EXPOSE 5173

# Host 0.0.0.0 supaya frontend bisa dibuka dari luar container.
CMD ["npx", "next", "start", "-p", "5173", "-H", "0.0.0.0"]
