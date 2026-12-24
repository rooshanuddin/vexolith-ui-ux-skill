# Vexolith Motion and Interaction Catalog

This is a decision catalogue, not a checklist to apply wholesale. The machine-readable source is visual-catalog.json.

## Families
| Family | Included patterns | Use when |
|---|---|---|
| Entrance / exit | fade, directional slide, scale/pop, mask/clip, blur, flip, bounce, stagger | Establish hierarchy or reveal a meaningful state |
| Attention / feedback | pulse, shake | Signal live status or validation |
| Ambient / background | float, marquee, gradient flow, particle field, orbit | Add restrained motion or represent actual data |
| Scroll choreography | parallax, scrub, sticky story, horizontal track | Explain connected content or spatial progression |
| Typography | split text, typewriter, scramble, text fill, number counter | Emphasize short display copy or verified values |
| Hover / focus | underline, fill sweep, lift/press, card tilt, spotlight, image zoom, icon shift, glitch | Confirm affordance and provide pointer feedback |
| Page / route | crossfade, shared-element, curtain, iris, cube | Preserve or intentionally change spatial context |
| Loading / progress | spinner/ring, orbit/dots/bars, skeleton shimmer/pulse, linear/radial/step progress | Communicate a real wait or measured process |
| Timing functions | linear, ease variants, cubic-bezier, spring, bounce, steps | Control acceleration and sequencing consistently |

## Implementation order
Prefer the least complex mechanism that produces the required result:
1. CSS transitions and keyframes for simple state changes.
2. IntersectionObserver for one-time reveal triggers.
3. Web Animations API for imperative timelines without a framework dependency.
4. CSS scroll-driven animations where browser support is verified; otherwise use a tested library or a non-scrubbed fallback.
5. View Transitions API for route/state continuity, with direct-navigation fallback.
6. Framer Motion or React Spring for React orchestration when state complexity warrants it.
7. Three.js / React Three Fiber for actual spatial storytelling, not decoration.

Check installed versions, browser support, license, maintenance and build constraints. Default to free/open-source commercially usable dependencies. Do not add GSAP or another paid/commercially restricted dependency without explicit owner approval.

## Motion tokens
- --motion-duration-instant: 100ms
- --motion-duration-fast: 160ms
- --motion-duration-normal: 280ms
- --motion-duration-reveal: 520ms
- --motion-duration-scene: 720ms
- --motion-ease-standard: cubic-bezier(0.2, 0, 0, 1)
- --motion-ease-enter: cubic-bezier(0.16, 1, 0.3, 1)
- --motion-ease-exit: cubic-bezier(0.4, 0, 1, 1)
- --motion-ease-linear: linear

These are starting points, not universal constants. Long scroll timelines and scene transitions require narrative justification.

## Selection rules
- Every animation has a purpose, trigger, start/end state, duration, easing, interruption behavior and fallback.
- Hover patterns need keyboard-focus and touch equivalents.
- Do not delay navigation, checkout, booking or form feedback.
- Prefer transform and opacity over layout-affecting properties.
- Do not use infinite motion for static content. Pause ambient motion offscreen where practical.
- Preserve native scroll. Avoid scroll hijacking and forced horizontal-only navigation.
- Do not scramble, typewrite or clip essential information.
- Reduced motion must remove non-essential movement, not merely shorten it. Preserve content and state.
- A static fallback is a designed state, not an empty placeholder.
- Limit concurrent motion: one signature sequence plus restrained micro-interactions is usually enough.

Use vexolith.motion.recommend to shortlist patterns by task, trigger, intensity and implementation mechanism. Then create a storyboard and validate it with vexolith.motion.validate. A recommendation is not proof that the effect fits the final composition.

## Full effect taxonomy

The machine catalogue contains **85 selectable patterns**. It is a catalogue of patterns and variants, not a mandate to use them all.

- **Entrance and exit:** fade in/out and directional fades; directional slide in/out; zoom, scale and pop; bounce; X/Y flip; rotate, spin and swirl; roll and light-speed; back, drop and fall; wipe, blinds, curtain, iris, clip-path and blur/unblur.
- **Attention and state feedback:** pulse, heartbeat, bounce, shake X/Y, head shake, wobble, tada, swing, jello, rubber band, float/bob and flash/blink.
- **Hover and focus:** directional/diagonal/radial fill, shutter, border draw, glow, lift/press, magnetic pull; underline slide/grow, strikethrough, text swap/roll, color shift, letter-spacing and highlight sweep; card tilt, spotlight, lift, content reveal and stack fan; image zoom/pan, grayscale/color, blur/sharp, overlay and duotone; arrow shift, plus/close, spin, bounce, morph and icon swap; glitch, liquid/gooey, pixelate and skew.
- **Scroll:** reveal and stagger, parallax, scrub, sticky/pin, horizontal track, progress, word/line fill, navbar shrink/hide, image/video sequence scrub and stacking cards.
- **Page and modal:** crossfade, push, cover, uncover, shared-element morph, circle/iris wipe, curtain/shutter, cube/3D flip and zoom-through.
- **Typography:** typewriter, split characters/words/lines, scramble/cipher, counter/odometer, marquee, gradient text flow, wave/sine letters and rotating words.
- **Loading and backgrounds:** spinner/ring, dual ring, bouncing/pulsing dots, wave bars/equalizer, morphing/orbiting loaders, skeleton shimmer/pulse, determinate/indeterminate bars, circular and step progress, aurora/mesh, particles, floating blobs, starfield, perspective grid and noise/grain.

## Easing reference

| Name | CSS / motion keyword | Behavior | Typical use |
|---|---|---|---|
| Linear | `linear` | Constant velocity | Marquees, continuous loops, progress |
| Ease | `ease` | Slow-fast-slow | General UI |
| Ease-out | `ease-out` | Fast start, soft landing | Entrances |
| Ease-in | `ease-in` | Slow start, faster finish | Exits |
| Ease-in-out | `ease-in-out` | Smooth acceleration and deceleration | State transitions |
| Cubic Bézier | `cubic-bezier(x1,y1,x2,y2)` | Custom curve | Brand motion signature |
| Spring / elastic | Physics parameters | Damped overshoot | Direct manipulation |
| Bounce | Keyframes / spring | Rebound | Playful arrival |
| Steps | `steps(n, jump-term)` | Discrete jumps | Typewriter and sprite frames |

Use `--motion-duration-instant`, `--motion-duration-fast`, `--motion-duration-normal`, `--motion-duration-reveal`, `--motion-duration-scene`, `--motion-ease-standard`, `--motion-ease-enter`, `--motion-ease-exit` and `--motion-ease-linear` rather than arbitrary one-off values.

Ambient loops can have long cycle durations. Mark them as loops in the storyboard and validate them with `loop: true`; non-looping UI transitions remain capped at 2000ms by the core validator.
