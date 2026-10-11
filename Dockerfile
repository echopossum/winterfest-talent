# Two images from one file: `app` (production server, no drizzle-kit) and `migrate` (one-off).
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci

FROM deps AS build
# SvelteKit bakes the trusted origin into the build; it must equal the public HTTPS URL.
ARG ORIGIN
ENV ORIGIN=$ORIGIN
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine AS app
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/build ./build
RUN mkdir -p /data/audio && chown node:node /data/audio
USER node
EXPOSE 3000
CMD ["node", "build"]

# Has devDependencies (drizzle-kit) and the migrations; never started automatically.
FROM deps AS migrate
COPY drizzle.config.ts ./
COPY drizzle ./drizzle
COPY src/lib/server/db/schema.ts ./src/lib/server/db/schema.ts
CMD ["npx", "drizzle-kit", "migrate"]
