# Vexolith — Product Landing Page Motion Storyboard

**Status:** Implementation specification. Motion is not a release gate unless enabled; all content remains readable without animation.

## 1. Hero architecture signal

- Trigger: page load.
- Start: all architecture nodes visible as a stable diagram.
- End: a low-amplitude highlight travels through the Brief → Evidence → Design → Verify → Release path.
- Duration: 900ms maximum; one-shot, no perpetual loop.
- DOM relationship: all nodes have text labels, accessible names and stable structure.
- Reduced motion: render the final highlighted state without transition.
- Mobile: diagram becomes a vertical flow; no horizontal overflow.
- Fallback: diagram is static HTML/SVG.

## 2. Capability reveal

- Trigger: each section enters viewport.
- Start: content is already present in DOM.
- End: subtle opacity/translate reveal for headings or code panels only.
- Duration: 350–500ms.
- Reduced motion: no transform, immediate visibility.
- Mobile: no scroll-linked pinning or horizontal-only content.

## 3. System architecture exploration

- Trigger: click or keyboard activation of a layer (Skill, Shared Core, Evidence Engine, MCP, Release/Distribution).
- Result: selected layer receives a visual emphasis and the matching explanation panel updates.
- No hover-only states.
- Focus and selected state are clearly represented in DOM.
- Reduced motion: selection swaps instantly.
- Fallback: all layer descriptions visible in a stacked list.

## 4. Code tabs

- Trigger: click or keyboard activation of a package tab.
- Result: update the visible installation snippet and aria-selected state.
- No animation required; copy button provides feedback.
- The selected snippet must match a real package build or documented install procedure.

## 5. Scroll and motion safety

- Preserve native scroll.
- Do not use page-wide pinned scenes.
- No WebGL on the first implementation.
- No autoplay video.
- No continuous particle system or animated background canvas.
- Observe prefers-reduced-motion and disable non-essential transforms.
