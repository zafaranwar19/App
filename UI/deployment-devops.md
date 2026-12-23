# Build, Deployment, and DevOps

## 1. Environments

Use separate development, test, staging, and production environments where appropriate. Configuration must be explicit and validated at startup/build time.

- Do not commit secrets.
- Distinguish public build-time configuration from server-side secrets.
- Use the same artifact promoted across environments where the hosting model permits.
- Keep environment-specific API origins and feature flags controlled.
- Document rollback and incident procedures.

## 2. Build pipeline

Recommended quality stages:
1. Install from lockfile.
2. Format check.
3. ESLint.
4. TypeScript typecheck.
5. Unit/component tests.
6. Integration/E2E tests as appropriate.
7. Dependency and secret scanning.
8. Production build.
9. Bundle/performance budget check.
10. Publish immutable artifact.
11. Deploy to staging.
12. Smoke tests.
13. Promote with approval/automated policy.

## 3. Docker example

`Dockerfile`

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run typecheck && npm run lint && npm run test -- --run && npm run build

FROM nginx:1.27-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080
USER nginx
```

Pin base images by supported version and preferably digest in controlled production pipelines. Confirm the selected Nginx image supports the configured non-root port and permissions. Keep build tools out of the runtime image.

`nginx.conf`

```nginx
server {
    listen 8080;
    server_name _;

    root /usr/share/nginx/html;
    index index.html;

    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }

    location = /index.html {
        add_header Cache-Control "no-cache";
    }
}
```

Review security headers, TLS termination, CSP, cache policy, health checks, and container permissions for the actual environment. Never assume this sample is a complete production hardening profile.

## 4. Static asset caching

- Use content-hashed filenames for immutable assets.
- Cache hashed assets for a long duration with `immutable`.
- Revalidate HTML entry points so new deployments become visible.
- Ensure service workers do not pin stale application versions unexpectedly.
- Do not publicly cache personalized API responses.

## 5. CI example outline

```yaml
name: frontend-ci
on:
  pull_request:
  push:
    branches: [main]

jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run format:check
      - run: npm run lint
      - run: npm run typecheck
      - run: npm run test -- --run
      - run: npm run build
```

Pin GitHub Actions to reviewed commit SHAs in hardened production workflows. The version tags above are illustrative and should be reviewed against current action releases and organizational policy.

## 6. Deployment strategies

- **Rolling:** replace instances gradually; simple when compatible versions can coexist.
- **Blue/green:** deploy a parallel environment and switch traffic; supports rapid rollback but needs duplicate capacity.
- **Canary:** expose a small traffic percentage first; useful for risk-managed releases with metrics and automated rollback.
- **Static hosting/CDN:** often simplest for a SPA; use immutable assets and correct SPA fallback behavior.

## 7. Operations

- Add build/version metadata to the application.
- Provide a health/smoke route that does not expose sensitive data.
- Monitor JavaScript errors, failed API calls, Core Web Vitals, and key user journeys.
- Correlate browser errors with backend traces using request IDs.
- Define rollback criteria and owners.
- Ensure source maps are uploaded to monitoring privately and not unintentionally served publicly.
