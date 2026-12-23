# UI/UX, Accessibility, and Design System Standards

## 1. Default target

Target WCAG 2.2 Level AA unless legal, contractual, or product requirements specify more. Accessibility is a product quality attribute, not a final-stage patch.

## 2. Semantic HTML

- Use native elements (`button`, `a`, `label`, `input`, `nav`, `main`, `header`, `table`) for their intended purposes.
- Use buttons for actions and links for navigation.
- Associate form labels with controls.
- Provide meaningful headings in a logical hierarchy.
- Use ARIA only when native HTML semantics are insufficient.
- Do not use clickable `div` elements when a native button or link is appropriate.

## 3. Keyboard and focus

- All interactive functionality must be keyboard operable.
- Focus order must be logical.
- Focus must be visible.
- Dialogs must manage focus, support Escape where appropriate, and return focus to the invoking control.
- Avoid keyboard traps.
- Support skip navigation for substantial page layouts.
- Do not communicate state using color alone.

## 4. Screen readers and content

- Provide accessible names and descriptions.
- Announce meaningful asynchronous status changes with suitable live regions.
- Use table headers and captions where appropriate.
- Provide alt text for informative images; use empty alt text for decorative images.
- Avoid redundant ARIA labels that conflict with visible labels.

## 5. Visual design and responsive behavior

- Design mobile-first and test small, medium, and large viewports.
- Use responsive layouts rather than fixed-width assumptions.
- Preserve content and functionality at zoom and text scaling.
- Maintain sufficient text and non-text contrast.
- Reserve space for asynchronously loaded images and content to reduce layout shifts.
- Define consistent spacing, typography, color, elevation, and interaction tokens.
- Provide loading, empty, error, success, and disabled states.

## 6. Design system

A design system should include:
- Design tokens.
- Accessible primitives.
- Form controls and validation patterns.
- Navigation and layout patterns.
- Data display patterns.
- Interaction states.
- Usage guidance and examples.
- Versioning and contribution governance.

Storybook is useful when component documentation, visual review, and isolated development provide value. It is not mandatory for every application.

## 7. Internationalization

- Separate user-facing strings from code.
- Use locale-aware date, number, and currency formatting.
- Support text expansion and right-to-left layouts when required.
- Avoid concatenating translated fragments.
- Store timestamps in a consistent representation and format for the user's locale/time zone.
- Ensure translated content remains accessible.

## 8. Accessibility verification

- Automated axe or equivalent checks in component/E2E workflows.
- Keyboard-only testing of critical journeys.
- Screen-reader spot checks using supported platform combinations.
- Contrast checks for text, controls, focus indicators, and states.
- Zoom/reflow checks.
- Manual review of dialogs, menus, tables, validation, and async announcements.

Reference: WCAG 2.2 — https://www.w3.org/TR/WCAG22/
