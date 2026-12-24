# Motion Implementation Recipes

Use these recipes as implementation starting points, not copy/paste requirements. Keep essential content visible without JavaScript and keep controls usable before, during and after transitions.

## 1. Shared motion tokens

```css
:root {
  --motion-duration-instant: 100ms;
  --motion-duration-fast: 160ms;
  --motion-duration-normal: 280ms;
  --motion-duration-reveal: 520ms;
  --motion-duration-scene: 720ms;
  --motion-ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --motion-ease-enter: cubic-bezier(0.16, 1, 0.3, 1);
  --motion-ease-exit: cubic-bezier(0.4, 0, 1, 1);
  --motion-ease-linear: linear;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

The global rule is a safety net, not the complete reduced-motion design. Remove non-essential loops, parallax, pointer tracking and scrubbed sequences explicitly; provide a composed static state.

## 2. Entrance reveal

```css
.reveal { opacity: 1; transform: none; }
.js .reveal[data-pending="true"] {
  opacity: 0;
  transform: translateY(18px);
}
.js .reveal[data-visible="true"] {
  opacity: 1;
  transform: translateY(0);
  transition:
    opacity var(--motion-duration-reveal) var(--motion-ease-enter),
    transform var(--motion-duration-reveal) var(--motion-ease-enter);
}
@media (prefers-reduced-motion: reduce) {
  .js .reveal[data-pending="true"] { opacity: 1; transform: none; }
}
```

Use IntersectionObserver for one-time reveal triggers. Do not hide essential headings, navigation, prices, form labels or instructions while waiting for an observer.

## 3. Button fill and link underline

```css
.button {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  transition: color var(--motion-duration-fast) var(--motion-ease-standard),
              transform var(--motion-duration-fast) var(--motion-ease-standard);
}
.button::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--color-primary);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform var(--motion-duration-normal) var(--motion-ease-enter);
}
.button:hover::before,
.button:focus-visible::before { transform: scaleX(1); }
.button:active { transform: translateY(1px); }
.button:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }

.link { text-decoration: none; background-image: linear-gradient(currentColor,currentColor); background-repeat:no-repeat; background-size:0 1px; background-position:0 100%; transition:background-size var(--motion-duration-fast) var(--motion-ease-enter); }
.link:hover, .link:focus-visible { background-size:100% 1px; }
```

Do not make hover the only indication of interactivity. Preserve visible keyboard focus and a usable touch state.

## 4. Scroll-driven animation with fallback

```css
.story-visual { transform: none; }
@supports (animation-timeline: view()) {
  .story-visual {
    animation: story-enter linear both;
    animation-timeline: view();
    animation-range: entry 0% cover 45%;
  }
  @keyframes story-enter {
    from { opacity: .35; transform: translateY(24px) scale(.98); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
}
@media (prefers-reduced-motion: reduce) {
  .story-visual { animation: none !important; }
}
```

Feature-detect CSS scroll timelines and preserve ordinary document flow when unsupported. Do not hijack wheel, touch or keyboard scrolling. For a pinned sequence, provide a stacked/mobile layout.

## 5. Route transitions

```js
function navigateWithTransition(updateRoute) {
  if (document.startViewTransition &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.startViewTransition(() => updateRoute());
    return;
  }
  updateRoute();
}
```

Use shared-element names only when the source and destination represent the same object. Always retain a direct navigation fallback and restore focus appropriately.

## 6. Pointer tilt

```js
function attachCardTilt(card) {
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!finePointer || reduced) return () => {};

  function move(event) {
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.setProperty('--tilt-x', String(-y * 3) + 'deg');
    card.style.setProperty('--tilt-y', String(x * 3) + 'deg');
  }
  function reset() {
    card.style.setProperty('--tilt-x', '0deg');
    card.style.setProperty('--tilt-y', '0deg');
  }
  card.addEventListener('pointermove', move);
  card.addEventListener('pointerleave', reset);
  return () => {
    card.removeEventListener('pointermove', move);
    card.removeEventListener('pointerleave', reset);
  };
}
```

```css
.tilt-card { transform: perspective(900px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transition: transform 180ms ease-out; }
```

Use only on non-essential visual surfaces. Keep content readable, avoid large rotation angles, and never require pointer movement to discover content.

## 7. Marquee and ambient loops

```css
.marquee-track { display:flex; width:max-content; animation: marquee 24s linear infinite; }
@keyframes marquee { to { transform: translateX(-50%); } }
.marquee:hover .marquee-track { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) {
  .marquee-track { animation: none; transform: none; width: auto; flex-wrap: wrap; }
}
```

Duplicate only decorative content and ensure screen readers encounter one logical list, not duplicated announcements. Long cycle duration is valid for a loop; record it with `loop: true` in the motion plan. Never fabricate progress percentages.

## 8. Loading and progress

- Use `aria-busy="true"` on the region being updated.
- Announce a concise status with `role="status"` or `aria-live="polite"`.
- Use determinate progress only when a real value is available.
- Use an indeterminate indicator when completion is unknown.
- For reduced motion, keep the status text and show a static track or icon.

## 9. Implementation choice

| Need | Prefer |
|---|---|
| Simple hover/state feedback | CSS transition / keyframes |
| One-time viewport reveal | IntersectionObserver |
| Imperative timeline without framework | Web Animations API |
| Scroll-linked progress | CSS scroll timeline with feature detection; otherwise a non-scrubbed fallback |
| Route continuity | View Transitions API with direct navigation fallback |
| Complex React choreography | Framer Motion or React Spring after checking license/version |
| Spatial scene | Three.js / React Three Fiber only when 3D improves comprehension |

Check the installed package version, browser support and license before choosing a dependency. Do not introduce paid GSAP plugins or premium components under the free-tool requirement.
