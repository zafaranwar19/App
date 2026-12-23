# React Frontend Security Checklist

## 1. Security model

The browser is an untrusted environment controlled by the user. Frontend checks improve usability but do not enforce security. Every protected operation, object lookup, and data access must be authorized by the backend.

## 2. Authentication and sessions

- Prefer an established identity provider using OpenID Connect (OIDC) and OAuth 2.0 authorization code flow with PKCE for browser-based public clients.
- Evaluate a Backend-for-Frontend (BFF) pattern: the browser holds a secure session cookie while the BFF manages OAuth tokens server-side.
- Prefer `HttpOnly`, `Secure`, appropriately scoped `SameSite` cookies for session credentials.
- Do not put long-lived access or refresh tokens in `localStorage` or `sessionStorage`.
- Keep access-token lifetime, refresh, revocation, logout, and session rotation policies server-controlled.
- Do not implement custom cryptography or token protocols.
- Validate issuer, audience, signature, expiry, nonce/state, and redirect URI on the trusted server side.
- Clear client-side user/session display state on logout and handle session expiry gracefully.

## 3. Authorization

- Backend must enforce role-based or permission-based access on every protected API.
- Avoid relying on hidden buttons, route guards, or client-side role values.
- Apply object-level authorization to prevent insecure direct object reference (IDOR).
- Use least privilege and deny by default.
- Keep permission names and UI affordances consistent with backend policy.
- Avoid trusting roles or claims supplied by editable browser state.

## 4. XSS and injection

- Render untrusted text as text; React escapes normal interpolated text.
- Avoid `dangerouslySetInnerHTML`.
- If rich HTML is a business requirement, sanitize with a maintained sanitizer and define allowed tags/attributes/protocols.
- Avoid unsafe URL schemes and validate destinations.
- Do not construct executable code from user input.
- Treat API data, URL parameters, local storage, and third-party content as untrusted.
- Use a restrictive Content Security Policy (CSP), preferably with nonces or hashes where appropriate; avoid broad `unsafe-inline` and `unsafe-eval`.
- Add Trusted Types where supported and compatible with the application.

## 5. CSRF and CORS

- If authentication uses cookies, implement CSRF defenses appropriate to the architecture: SameSite cookies, anti-CSRF tokens or a robust double-submit strategy, Origin/Referer validation, and safe HTTP method semantics.
- Do not assume CORS prevents CSRF; CORS controls browser access to responses and is not a general CSRF defense.
- Configure backend CORS with explicit trusted origins, methods, and headers.
- Avoid wildcard origins with credentialed requests.
- Keep CORS configuration on the server or gateway.

## 6. Input, output, and file handling

- Validate user input on client for usability and on server for security.
- Apply server-side length, type, format, and business-rule validation.
- Encode output for the relevant context.
- Upload files using allowlisted extensions, content-type checks, file signature checks, size limits, malware scanning where appropriate, and isolated storage.
- Do not trust a browser-supplied MIME type or filename.
- Use short-lived upload grants or a backend upload endpoint with authorization.
- Do not render uploaded content as active HTML or script.

## 7. Secrets and dependencies

- Treat every `VITE_*` or equivalent bundled environment variable as public.
- Never embed private API keys, database credentials, signing secrets, or privileged service tokens in frontend assets.
- Use server-side secret management.
- Keep dependencies updated and scan direct and transitive dependencies.
- Review package provenance and maintainer health for sensitive dependencies.
- Commit lockfiles and use reproducible CI installs.
- Remove unused dependencies and review post-install scripts.

## 8. Browser security headers

Configure at the edge/server:
- Content-Security-Policy.
- Strict-Transport-Security (HSTS) after HTTPS readiness.
- X-Content-Type-Options: nosniff.
- Referrer-Policy.
- Permissions-Policy.
- Appropriate frame-ancestors policy (prefer CSP `frame-ancestors`).
- Cache-Control rules suitable for authenticated and public resources.

Header values must be tailored to the application. Do not copy a restrictive CSP blindly and break required assets.

## 9. Logging and privacy

- Never log passwords, cookies, authorization headers, access tokens, refresh tokens, or full sensitive request bodies.
- Minimize personal data in telemetry.
- Redact query parameters that may contain sensitive values.
- Define retention, access, and regional processing requirements.
- Avoid exposing stack traces, internal hostnames, or service details to end users.
- Include request/correlation IDs where possible.

## 10. Responsibility matrix

| Control | Frontend | Backend / gateway |
|---|---|---|
| Form usability validation | Yes | Must validate again |
| Display/hide actions by permission | Yes, UX only | Enforce authorization |
| Authentication protocol | Integrate safely | Own validation/session |
| Token/session protection | Follow storage/cookie design | Issue, rotate, revoke |
| CSRF | Send required token/header | Validate defenses |
| CORS | Configure request behavior | Enforce response policy |
| XSS | Safe rendering and CSP compatibility | Safe output and sanitization where applicable |
| Object authorization | No trust decision | Mandatory |
| Rate limiting | Handle 429 and backoff | Enforce limits |
| File validation | Basic UX checks | Authoritative validation/scanning |
| Audit trail | Correlation context | Authoritative audit |

## 11. Release gate

- [ ] No secrets in source maps or built assets.
- [ ] No high/critical unresolved dependency vulnerabilities without approved exception.
- [ ] Authentication and logout flows tested.
- [ ] Authorization tested at API level, including object-level access.
- [ ] CSRF and CORS configuration reviewed.
- [ ] CSP and security headers tested.
- [ ] XSS-sensitive sinks reviewed.
- [ ] File upload policy verified server-side.
- [ ] Sensitive telemetry is redacted.
- [ ] Security exceptions have owner, rationale, expiry, and compensating controls.

## References

- OWASP Frontend Security: https://cheatsheetseries.owasp.org/cheatsheets/Web_Frontend_Security_Cheat_Sheet.html
- OWASP XSS Prevention: https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html
- OWASP CSRF Prevention: https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
- OWASP Cheat Sheet Series: https://cheatsheetseries.owasp.org/
- OAuth 2.0 Security Best Current Practice: https://www.rfc-editor.org/rfc/rfc9700
- OpenID Connect: https://openid.net/developers/how-connect-works/
