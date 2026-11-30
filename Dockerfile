# 1. Base Image
FROM node:20-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install dependencies based on package.json
COPY package.json package-lock.json* ./
RUN npm install --legacy-peer-deps

# 2. Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Next.js collects completely anonymous telemetry data about general usage.
# Learn more here: https://nextjs.org/telemetry
# Uncomment the following line in case you want to disable telemetry during the build.
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# Client-side environment variables needed at build time
ARG NEXT_PUBLIC_AUTH_URL
ARG NEXT_PUBLIC_CRM_API_URL
ARG NEXT_PUBLIC_STOCK_API_URL
ARG NEXT_PUBLIC_PAYMENT_API_URL
ARG NEXT_PUBLIC_ONBOARDING_API_URL
ARG NEXT_PUBLIC_XIRR_AUTH_KEY
ARG NEXT_PUBLIC_PAYMENT_AUTH_KEY

ENV NEXT_PUBLIC_AUTH_URL=$NEXT_PUBLIC_AUTH_URL \
    NEXT_PUBLIC_CRM_API_URL=$NEXT_PUBLIC_CRM_API_URL \
    NEXT_PUBLIC_STOCK_API_URL=$NEXT_PUBLIC_STOCK_API_URL \
    NEXT_PUBLIC_PAYMENT_API_URL=$NEXT_PUBLIC_PAYMENT_API_URL \
    NEXT_PUBLIC_ONBOARDING_API_URL=$NEXT_PUBLIC_ONBOARDING_API_URL \
    NEXT_PUBLIC_XIRR_AUTH_KEY=$NEXT_PUBLIC_XIRR_AUTH_KEY \
    NEXT_PUBLIC_PAYMENT_AUTH_KEY=$NEXT_PUBLIC_PAYMENT_AUTH_KEY

RUN npm run build

# 3. Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public

# Set the correct permission for prerender cache
RUN mkdir .next
RUN chown nextjs:nodejs .next

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
