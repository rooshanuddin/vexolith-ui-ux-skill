# Vexolith Reference Engine

Local, evidence-first capture of one publicly accessible reference page at a time.

## Requirements

- Node.js 20+
- Playwright 1.66.1 (Apache-2.0)
- Chromium installed through Playwright

## Install

```bash
npm ci --prefix reference-engine
reference-engine/node_modules/.bin/playwright install chromium
```

On Windows PowerShell:

```powershell
npm ci --prefix reference-engine
.\reference-engine\node_modules\.bin\playwright.cmd install chromium
```

This installs open-source software and a local browser binary. It does not require an
AI API, hosted browser service, paid component library, or subscription.

## Capture behavior

The engine captures one URL at a time and stores evidence in:

`.vexolith/references/<reference-slug>/`

Artifacts:
- `viewport.png` — initial viewport/hero composition.
- `full-page.png` — full-page screenshot when under the configured height cap.
- `scroll.webm` — optional scripted scroll recording.
- `report.json` — URL/final URL, title, headings, link/button inventory, image metadata,
  font/color samples, viewport, basic navigation timing, console errors, failed requests,
  and access-wall hints.

The capture is deliberately unauthenticated. It does not log in, bypass a paywall, evade
bot checks, submit forms, crawl links, or download a full site's asset library. A login
wall is recorded as a boundary, not bypassed.

The URL guard rejects embedded credentials, non-HTTP protocols, private/reserved IPs,
localhost, non-standard ports, and hostnames resolving to private or reserved addresses.
Every browser HTTP request is checked again. This is a conservative public-reference
guard, not a hardened multi-tenant network sandbox; do not expose this service to
untrusted remote callers.

The engine checks the site's robots.txt and stops when the target path is disallowed.
If robots.txt cannot be retrieved, its status is recorded as unavailable and the report
retains that uncertainty.

Screenshots and recordings are local analytical evidence. They are not a license to
republish source-site photography, typography, artwork, layout code, or other protected
assets. Extract design principles and create original work.

See `docs/research/README.md` for the capture protocol.

## Local visual audit

Use the separate local-only audit for a page served by the developer's local environment. It captures desktop (1440px), tablet (768px), mobile (390px) and small-mobile (360px) screenshots, with reduced motion enabled on mobile. It reports horizontal overflow, broken images, unnamed links/buttons, duplicate IDs, console errors, failed requests, resource timing and local screenshots.

The audit accepts only localhost, 127.0.0.1 or ::1 and allows requests only to the exact same origin. External requests are blocked and reported. Artifacts are written under .vexolith/audits/<slug>/. Its output is browser evidence requiring manual visual review; it is not a WCAG certification, subjective design score or production-readiness approval.

The MCP tool is vexolith.visual.audit. It requires the same local Playwright/Chromium installation as reference capture.
