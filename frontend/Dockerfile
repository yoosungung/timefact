# Build stage
FROM node:20-slim AS builder

ARG VITE_API_BASE_URL=http://timefact.didim365.ai
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

WORKDIR /app

# Install pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

# Copy dependency files
COPY package.json pnpm-lock.yaml ./

# Install dependencies
RUN pnpm install --no-frozen-lockfile

# Copy source code
COPY . .

# Build the application
RUN pnpm build --mode production

# Production stage
FROM nginx:alpine

# 기본 백엔드 API 서버 주소 (컨테이너 실행 시 변경 가능)
ENV API_SERVER_URL=http://timefact-backend.ax1.svc.cluster.local:8000

# nginx 템플릿에서 $ 기호를 안전하게 사용하기 위한 헬퍼
ENV NGINX_DOLLAR=$

# envsubst 결과물을 덮어쓸 위치
ENV NGINX_ENVSUBST_OUTPUT_DIR=/etc/nginx/conf.d

# Copy built assets
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy nginx template for reverse proxy support
COPY nginx.conf.template /etc/nginx/templates/default.conf.template

# Expose port
EXPOSE 80

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]
