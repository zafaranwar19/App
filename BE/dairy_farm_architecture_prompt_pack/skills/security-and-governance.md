# Skill: Security, Privacy and Data Governance

## Threat modelling
Use STRIDE or equivalent across user, browser, edge, API, compute, database, queue, object storage, CI/CD and operator paths.

## Identity and authorization
- Federate with an enterprise identity provider where required.
- Enforce MFA for privileged access.
- Use least privilege and short-lived workload credentials.
- Enforce authorization server-side for every operation and object.
- Model store, store-network, market and role scope explicitly.
- Prevent broken object-level authorization (BOLA/IDOR).
- Separate manager, approver, administrator, service and support roles.

## Data protection
- Classify every data element.
- Minimize personal data.
- Encrypt in transit and at rest.
- Define KMS key ownership, policies, rotation and recovery.
- Keep secrets out of source, logs, images and environment dumps.
- Redact tokens and sensitive payloads from logs/traces.
- Define retention, archival, legal hold and deletion.

## API and file safety
- Validate input at transport and domain layers.
- Use allowlists and bounded payload/file sizes.
- Protect against injection, mass assignment, replay and abuse.
- Scan/validate uploaded files; isolate parsing; defend against archive bombs and malformed content.
- Use rate limits and request quotas by user/store/client.
- Validate content type and actual file signature, not filename alone.

## Supply chain and operations
- SAST, DAST, dependency and container scanning
- IaC scanning and policy checks
- SBOM and signed build artifacts where feasible
- Patch/vulnerability SLAs
- Controlled break-glass access with audit
- CloudTrail and security monitoring
- Backup immutability and restricted deletion rights

## Required outputs
Threat register, data classification matrix, role/resource/action matrix, trust-boundary diagram, security controls, residual risks and security test plan. Do not claim regulatory compliance without confirming applicability and evidence.
