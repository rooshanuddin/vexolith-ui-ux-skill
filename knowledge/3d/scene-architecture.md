# Vexolith 3D Scene Architecture

Use this guide for every new visual website or product experience. Vexolith requires at least one meaningful, business-specific Three.js scene by default; the brief determines the scene's role and complexity. This guide complements `knowledge/motion/system.md` and does not replace semantic HTML, CSS, SVG or accessible DOM controls.

## 1. Business-purpose and scene-integrity gate

Three.js is mandatory for each new visual website or product experience. Before implementation, answer:
- What does depth, camera motion, geometry or spatial arrangement help the user understand?
- Could a static image, SVG diagram, CSS perspective or short video explain it with less cost?
- What is interactive: camera, object, material, lighting, model state, data layer or DOM overlay?
- What is the expected scene lifetime and how large is the visible area?
- What happens without WebGL, with reduced motion, on touch devices and on low-power hardware?

If a high-fidelity model, camera tour or complex simulation does not materially improve the experience, keep the required Three.js scene simple: use original procedural geometry, a low-cost material study, a compact spatial diagram or a restrained business-specific scene. Do not remove Three.js or replace it with unrelated decoration.

## 2. Choose the renderer

| Project stack / need | Default | Add only when required |
|---|---|---|
| Framework-neutral JavaScript | Three.js | Loaders, controls or custom helpers from official addons |
| React application | Three.js + React Three Fiber | Drei helpers for cameras, controls, GLTF, environments and shadows |
| Svelte application | Threlte | Its optional GLTF, Rapier, Theatre and XR packages |
| Vue or framework-neutral shader | Three.js directly | Avoid introducing an unmaintained wrapper solely for syntax |
| Small custom shader/background | Three.js or a verified low-level WebGL implementation | Avoid a full scene graph if a single plane and shader is sufficient |
| Physics is core to the interaction | React Three Rapier with R3F, or the appropriate engine binding | Do not use physics for decorative float or hover |
| Full spatial interface / XR | React Three UI Kit or framework-native spatial UI | Keep ordinary website navigation and essential content in DOM |

The exact package recommendations and license identifiers are in `knowledge/motion/library-registry.json`. Use `vexolith.3d.stack.recommend` to shortlist a stack before installation.

## 3. React Three Fiber scene skeleton

```tsx
import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";

function ProductModel() {
  const { scene } = useGLTF("/models/product.glb");
  return <primitive object={scene} />;
}

export function ProductScene() {
  return (
    <div className="scene-shell" aria-label="Interactive product model">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 5], fov: 36 }}
        gl={{ antialias: true, alpha: true }}
        fallback={<img src="/images/product-poster.webp" alt="" />}
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.65} />
          <directionalLight position={[3, 5, 4]} intensity={1.2} />
          <ProductModel />
          {/* Self-host a licensed HDRI only when an environment map is required. */}
        </Suspense>
      </Canvas>
    </div>
  );
}
```

This is a starting point, not a copy-paste production scene. Provide a real DOM description and controls outside the canvas. Ensure the poster image is generated/owned or correctly licensed. Add error boundaries and cleanup for the actual app.

## 4. DOM + 3D choreography boundary

- DOM owns headings, body copy, navigation, forms, buttons, focus, status announcements and primary conversion.
- Three.js owns geometry, materials, camera, lights, shaders and spatial interaction.
- Motion or GSAP owns DOM choreography only when needed.
- Theatre Core may own authored camera/object timelines where a visual editor materially improves the sequence.
- Connect the DOM scroll position to a normalized scene progress value; do not capture or replace the browser's wheel/touch scroll.
- Use one shared scene/canvas for a page where possible; avoid mounting one WebGL renderer per card.

## 5. Loading and fallback states

1. Render semantic DOM content and a static poster immediately.
2. Lazy-load the renderer and scene bundle near the scene's viewport.
3. Load compressed GLB/GLTF, textures and environment data only after the scene is needed.
4. Show a short, truthful loading status when the asset is genuinely pending.
5. On load failure, keep the poster and all DOM controls available.
6. On WebGL context loss or unsupported hardware, switch to the poster state and disable scene-only controls.
7. Pause render loops while offscreen and when the page becomes hidden; resume safely when visible.

Do not use an indefinite preloader for purely decorative 3D. A user must not have to wait for WebGL to reach the site's content.

## 6. Asset and performance gate

- Check source, model license, texture license, HDRI/environment license, font license and any external animation asset separately.
- Optimize GLB/GLTF mesh count, texture dimensions, material count and animation clips before runtime.
- Use compressed textures only with a tested supported decode path and fallback.
- Bound device pixel ratio and tune for realistic mobile GPU capacity.
- Limit lights, shadow maps, transparent layers and expensive postprocessing.
- Pause offscreen loops; do not run a permanent 60fps loop for a static scene.
- Handle cleanup/disposal of geometry, materials, textures, render targets, listeners and observers.
- Test WebGL failure, context restoration, mobile orientation, touch rotation, keyboard alternatives and reduced motion.
- Never fetch arbitrary remote 3D assets at runtime from unverified or non-permissively licensed sources.

## 7. Scroll-synchronized camera contract

For a scroll-driven scene:
- Define named camera/object keyframes and a normalized progress interval.
- Map document progress to scene properties in a deterministic, reversible function.
- Preserve native browser scroll and browser history.
- Clamp interpolation at section boundaries and avoid overshoot that creates nausea.
- Use the same state model for reverse scrolling.
- On touch and reduced-motion, replace camera travel with visible static/step states.
- Record actual camera path and motion timing in the project storyboard.

## 8. Required output

A 3D scene plan must name the renderer, framework adapter, helper packages, optional postprocessing/physics, model pipeline, asset licenses, camera path, controls, fallback, reduced-motion behavior, lifecycle cleanup and expected device budget. A package list alone is not an architecture.
