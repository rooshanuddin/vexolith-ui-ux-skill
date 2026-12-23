# Reference Research Protocol

Research order is defined in knowledge/reference-priority.yaml:

1. OpenRouter Universe (primary).
2. Awwwards (secondary).
3. Landing Love (third).

A reference capture is not considered visually inspected until the screenshots/recording
have been reviewed and the observations are tied to evidence artifacts. A successful browser
capture creates a record with status captured_unverified; only subsequent agent analysis can
promote individual claims to observed.

Store locally under a project-specific directory, for example:

.vexolith/references/<reference-id>/
  viewport.png
  full-page.png
  scroll.webm
  report.json

Record viewport dimensions, capture timestamp, final URL, redirects, access restrictions,
and the exact interactions attempted. If a personalized or sign-in-gated page is unavailable,
record that boundary rather than attempting to bypass it.

Extract mechanics and design principles, not copied layouts or proprietary assets.
