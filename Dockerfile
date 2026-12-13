
# Dockerfile — small, cache-friendly, non-root image
FROM node:24-alpine

WORKDIR /app

# Install dependencies first
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Copy only required application files
COPY tools ./tools
COPY src ./src

# Build HTML pages
RUN mkdir out && for f in src/*.md; do \
  node tools/build.js "$f" "out/$(basename "$f" .md).html"; \
done

ENV PORT=3000
EXPOSE 3000

USER node

CMD ["node", "tools/server.js"]
