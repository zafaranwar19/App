# React Performance Engineering

## 1. Principles

1. Measure before optimizing.
2. Optimize user-perceived outcomes, not isolated microbenchmarks.
3. Reduce unnecessary network, JavaScript, rendering, and layout work.
4. Set budgets and monitor real-user performance.
5. Avoid premature memoization and unnecessary dependencies.

## 2. Rendering

- Understand React render versus browser DOM commit and paint.
- Keep state close to the components that need it.
- Avoid broad context values that change on every render.
- Split large components by meaningful responsibility.
- Use `React.memo`, `useMemo`, and `useCallback` only when they prevent measured expensive work or are needed for stable identity.
- Do not add memoization mechanically; it increases complexity and can obscure data flow.
- Use stable keys for lists.

## 3. Loading and bundle size

- Lazy-load route-level or large optional features.
- Use dynamic imports at natural boundaries.
- Inspect production bundle composition.
- Remove unused dependencies and duplicate libraries.
- Prefer tree-shakeable packages and named imports where supported.
- Compress and cache static assets.
- Avoid shipping large editor/charting/date libraries on the initial route if not needed.
- Use modern image formats and responsive `srcset`/`sizes`.
- Lazy-load below-the-fold images; do not lazy-load the primary LCP image by default.

## 4. Data and network

- Cache server data with explicit stale-time and invalidation policies.
- Debounce high-frequency search input where appropriate.
- Cancel obsolete requests using AbortController or query-library cancellation.
- Paginate large result sets; use cursor pagination when appropriate.
- Avoid N+1 browser request patterns.
- Compress responses and use CDN delivery for static assets.
- Use HTTP caching correctly; do not cache personalized responses publicly.
- Retry only transient failures, with bounded exponential backoff and jitter. Do not retry non-idempotent operations blindly.

## 5. Large lists and expensive work

- Virtualize long lists when DOM size affects responsiveness.
- Use Web Workers for CPU-heavy work that would block the main thread.
- Chunk long tasks and yield to the browser when appropriate.
- Avoid synchronous parsing/transformations of large payloads in render.
- Keep table rendering, sorting, and filtering costs measurable.

## 6. Browser tools

Use:
- Chrome/Edge DevTools Performance panel for main-thread work, layout, paint, and long tasks.
- Network panel for request waterfalls, caching, compression, and payload size.
- Lighthouse for lab diagnostics.
- React DevTools Profiler for component render cost.
- Bundle analyzer for chunk composition.
- Real User Monitoring (RUM) for field performance and device/network variation.

## 7. Core Web Vitals

Track:
- **LCP (Largest Contentful Paint):** loading performance.
- **INP (Interaction to Next Paint):** responsiveness.
- **CLS (Cumulative Layout Shift):** visual stability.

Good field targets at the 75th percentile:
- LCP <= 2.5 seconds.
- INP <= 200 milliseconds.
- CLS <= 0.1.

Segment by mobile/desktop, route, geography, and device class where sample size permits. Lab scores are diagnostic; field data reflects real users.

## 8. Suggested initial budgets

These are starting budgets, not universal guarantees. Establish baselines and adjust to product complexity and target devices.

| Metric | Initial guardrail |
|---|---|
| LCP p75 | <= 2.5 s |
| INP p75 | <= 200 ms |
| CLS p75 | <= 0.1 |
| Initial route JavaScript (compressed) | Aim <= 200–250 KB where practical |
| Main-thread long tasks | Investigate tasks > 50 ms |
| API request timeout | Define by endpoint and user journey; avoid one global arbitrary value |
| Error rate | Define SLO per journey and endpoint |

## 9. Memory leaks

- Clean up event listeners, timers, observers, subscriptions, and sockets.
- Abort requests when the result is no longer needed.
- Avoid retaining detached DOM nodes or large objects in long-lived closures.
- Inspect heap snapshots for repeated navigation leaks.
- Ensure Web Workers and media streams are terminated when no longer needed.

## 10. Performance release checklist

- [ ] Production build inspected.
- [ ] Route chunks and initial JS budget reviewed.
- [ ] LCP/INP/CLS measured on representative devices.
- [ ] Large lists virtualized or otherwise bounded.
- [ ] Images optimized and dimensions reserved.
- [ ] Search/input requests are controlled.
- [ ] Obsolete requests canceled.
- [ ] No repeated expensive renders identified in Profiler.
- [ ] Memory checked across repeated navigation.
- [ ] Field monitoring and regression alerting configured.
