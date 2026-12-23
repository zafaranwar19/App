# Enterprise React.js Engineering Skill Pack

**Version:** 1.0  
**Prepared:** 2026-12-23  
**Purpose:** Reusable engineering standards and AI-agent instructions for building, reviewing, testing, securing, deploying, and maintaining enterprise React applications.

## Package contents

| File | Purpose |
|---|---|
| `skills.md` | Main skill definition and operating instructions for an AI coding agent |
| `architecture.md` | Architecture principles, boundaries, folder structure, and diagrams |
| `technology-stack.md` | Technology choices, selection criteria, and version policy |
| `coding-standards.md` | Enforceable React, TypeScript, component, and repository conventions |
| `security-checklist.md` | Frontend security controls and backend responsibility boundaries |
| `performance-checklist.md` | Performance engineering, measurement, and optimization practices |
| `testing-strategy.md` | Testing pyramid, tools, examples, and quality gates |
| `ui-accessibility.md` | UI/UX, responsive design, accessibility, and internationalization |
| `deployment-devops.md` | Build, Docker, Nginx, CI/CD, environments, and release strategy |
| `diagrams.md` | Mermaid architecture, sequence, deployment, and CI/CD diagrams |
| `reference-application.md` | Reference implementation blueprint and representative code patterns |
| `code-review-checklist.md` | Pull request and engineering review checklist |
| `production-readiness.md` | Go-live checklist and operational acceptance criteria |
| `best-practices-matrix.md` | Priority-classified engineering recommendations |

## How to use

1. Copy this directory into the root of your frontend repository, or keep it in a central engineering standards repository.
2. Give `skills.md` and the relevant supporting documents to your coding agent.
3. For a new application, start with `technology-stack.md`, `architecture.md`, and `reference-application.md`.
4. For an existing application, ask the agent to inspect the repository first and produce a gap assessment before changing code.
5. Require implementation plans, tests, and review evidence for significant changes.
6. Re-check package compatibility and security advisories before each release.

## Recommended repository placement

```text
your-react-app/
├── docs/
│   └── engineering/
│       ├── architecture.md
│       ├── technology-stack.md
│       ├── coding-standards.md
│       ├── security-checklist.md
│       ├── performance-checklist.md
│       ├── testing-strategy.md
│       ├── ui-accessibility.md
│       ├── deployment-devops.md
│       ├── diagrams.md
│       ├── reference-application.md
│       ├── code-review-checklist.md
│       ├── production-readiness.md
│       └── best-practices-matrix.md
├── skills.md
└── README.md
```

## Version and evidence policy

The version snapshot in `technology-stack.md` is dated 2026-12-23. It is a starting point, not a permanent pin. Use official release notes, package registries, framework documentation, and security advisories to verify versions at implementation time. Commit a lockfile and test the exact dependency set in CI.

## Scope

This pack describes a client-side React application communicating with backend APIs. It does not assume that frontend authorization is a security boundary. Backend services must independently authenticate, authorize, validate, and audit protected operations.
