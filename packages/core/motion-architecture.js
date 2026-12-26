'use strict';

const registry = require('../../knowledge/motion/library-registry.json');
const { recommendMotion } = require('./visual-system');

const FRAMEWORKS = new Set(['auto', 'vanilla', 'react', 'vue', 'svelte']);
const LICENSE_POLICIES = new Set(['permissive-only', 'free-commercial']);
const PRODUCT_KINDS = new Set(['website', 'app', 'component-library', 'template-marketplace', 'agent-tool', 'other']);

function words(value) {
  return (Array.isArray(value) ? value : [value])
    .flatMap(item => String(item || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
}

function validateInputs(input = {}) {
  const framework = String(input.framework || 'auto').toLowerCase();
  const licensePolicy = String(input.licensePolicy || 'free-commercial').toLowerCase();
  const productKind = String(input.productKind || 'website').toLowerCase();
  if (!FRAMEWORKS.has(framework)) throw new TypeError('framework must be auto, vanilla, react, vue, or svelte');
  if (!LICENSE_POLICIES.has(licensePolicy)) throw new TypeError('licensePolicy must be permissive-only or free-commercial');
  if (!PRODUCT_KINDS.has(productKind)) throw new TypeError('productKind is invalid');
  if (input.hasVisualAnimationBuilder !== undefined && typeof input.hasVisualAnimationBuilder !== 'boolean') {
    throw new TypeError('hasVisualAnimationBuilder must be a boolean when supplied');
  }
  return { framework, licensePolicy, productKind, hasVisualAnimationBuilder: input.hasVisualAnimationBuilder === true };
}

function frameworkMatches(library, framework) {
  if (framework === 'auto' || !framework) return true;
  return library.frameworks.includes(framework) || library.frameworks.includes('vanilla');
}

function licenseDecision(library, input) {
  const license = library.license || {};
  if (license.freeCommercial !== true) {
    return { allowed: false, reason: 'Commercial-use permission is not verified in the registry.' };
  }
  if (input.licensePolicy === 'permissive-only' && license.class !== 'permissive') {
    return { allowed: false, reason: 'The current license policy permits only MIT/Apache-style permissive licenses.' };
  }
  if (library.id === 'gsap' && input.hasVisualAnimationBuilder === true) {
    return {
      allowed: false,
      reason: 'The GSAP Standard No Charge License excludes tools that let users create, edit, or manage visual animations in a way that competes with Webflow-style animation builders; obtain prior written permission or choose another engine.'
    };
  }
  if (license.class === 'copyleft') {
    return { allowed: false, reason: 'Copyleft development tooling is excluded from the default install shortlist; review its obligations separately.' };
  }
  if (license.class === 'restricted-commercial') {
    if (input.allowRestrictedComponents !== true) {
      return { allowed: false, reason: 'The Commons Clause permits client-app use but restricts component redistribution and competing library/agent-kit products.' };
    }
    if (['component-library', 'template-marketplace', 'agent-tool'].includes(input.productKind)) {
      return { allowed: false, reason: 'This product type could redistribute or compete with the restricted component source; do not include it.' };
    }
  }
  if (license.class === 'custom-free-commercial' && input.licensePolicy === 'permissive-only') {
    return { allowed: false, reason: 'This library is free for commercial use under a custom license, not a permissive MIT/Apache license.' };
  }
  return {
    allowed: true,
    reason: license.class === 'restricted-commercial'
      ? 'Allowed only for this client-app use case; do not redistribute or package the source as a library.'
      : license.class === 'custom-free-commercial'
        ? 'No-charge commercial use is stated upstream; review the current custom license before installation.'
        : 'Permissive license recorded in the verified registry.'
  };
}

function scoreLibrary(library, requested, framework) {
  const tags = new Set([
    ...(library.capabilities || []),
    ...(library.recommendedFor || []),
    ...(library.frameworks || [])
  ].map(item => String(item).toLowerCase()));
  let score = requested.reduce((total, item) => total + (tags.has(item) ? 3 : 0), 0);
  if (framework !== 'auto' && library.frameworks.includes(framework)) score += 4;
  if (library.license?.class === 'permissive') score += 1;
  return score;
}

function librarySummary(library, reason, score) {
  return {
    id: library.id,
    name: library.name,
    packages: library.packages,
    install: library.install,
    homepage: library.homepage,
    repository: library.repository,
    license: library.license,
    frameworks: library.frameworks,
    capabilities: library.capabilities,
    selectionReason: reason,
    score,
    notes: library.notes
  };
}

function recommendMotionStack(input = {}) {
  const validated = validateInputs(input);
  const requested = [...new Set([
    ...words(input.purpose),
    ...words(input.context),
    ...words(input.features),
    ...words(input.tags)
  ])];
  const rejected = [];
  const ranked = registry.libraries
    .filter(library => frameworkMatches(library, validated.framework))
    .map(library => {
      const license = licenseDecision(library, { ...validated, allowRestrictedComponents: input.allowRestrictedComponents });
      if (!license.allowed) {
        rejected.push({ id: library.id, name: library.name, reason: license.reason, license: library.license });
        return null;
      }
      const score = scoreLibrary(library, requested, validated.framework);
      return { library, score, reason: license.reason };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.library.id.localeCompare(b.library.id));

  const limit = Math.max(1, Math.min(Number(input.limit) || 6, 12));
  const selected = ranked.filter(item => item.score > 0).slice(0, limit);
  const baseline = {
    name: 'Native browser motion',
    packages: [],
    reason: 'CSS transitions/keyframes, IntersectionObserver and the Web Animations API need no additional dependency and remain the default for simple interface motion.'
  };
  return {
    status: 'free-library-shortlist-requires-project-version-and-license-recheck',
    policy: validated,
    baseline,
    recommendations: selected.map(item => librarySummary(item.library, item.reason, item.score)),
    rejected,
    installPolicy: [
      'Do not install every recommendation; select one primary DOM engine and add specialized packages only for a documented need.',
      'Check the existing framework and package versions before choosing a package version.',
      'Recheck the current upstream license and peer dependencies immediately before installation.',
      'Keep paid tiers, premium registries, external APIs and required subscriptions out of the implementation.',
      'Check each animation/model/texture/font/HDRI asset license separately from its player or renderer.'
    ],
    omittedCount: Math.max(0, ranked.filter(item => item.score > 0).length - limit)
  };
}

function recommend3DStack(input = {}) {
  const validated = validateInputs(input);
  const features = new Set(words(input.features));
  const sceneIntent = String(input.sceneIntent || 'product-showcase').toLowerCase();
  const complexity = String(input.complexity || 'moderate').toLowerCase();
  const assetType = String(input.assetType || 'mixed').toLowerCase();
  if (!['low', 'moderate', 'high'].includes(complexity)) throw new TypeError('complexity must be low, moderate, or high');
  if (!['procedural', 'gltf', 'shader', 'mixed'].includes(assetType)) throw new TypeError('assetType must be procedural, gltf, shader, or mixed');

  const ids = [];
  const rationale = [];
  if (sceneIntent === 'shader-background' && complexity === 'low') {
    ids.push('three');
    rationale.push('Use one small Three.js scene for a shader/background. Keep it lighter than a full product scene and preserve a static background fallback.');
  } else if (validated.framework === 'react') {
    ids.push('three', 'react-three-fiber', 'drei');
    rationale.push('React project: use Three.js as the renderer, React Three Fiber as the declarative scene graph, and Drei only for concrete helpers.');
  } else if (validated.framework === 'svelte') {
    ids.push('threlte');
    rationale.push('Svelte project: Threlte provides the Svelte-native declarative integration over Three.js.');
  } else {
    ids.push('three');
    rationale.push('Framework-neutral or non-React project: use Three.js directly rather than adding an unneeded framework adapter.');
  }

  if (assetType === 'gltf' || assetType === 'mixed' || features.has('gltf')) {
    if (validated.framework === 'react') ids.push('gltfjsx');
    rationale.push('GLTF/GLB assets need a verified source license and an optimized model pipeline; gltfjsx is a development-time conversion helper for React scenes.');
  }
  if (features.has('postprocessing') || features.has('bloom') || features.has('depth-of-field')) {
    if (validated.framework === 'react') ids.push('react-three-postprocessing');
    rationale.push('Add postprocessing only for an intentional visual requirement; profile GPU cost and keep effects restrained.');
  }
  if (features.has('physics') || input.physics === true) {
    if (validated.framework === 'react') ids.push('react-three-rapier');
    else rationale.push('A physics requirement exists, but this registry has no framework-matched adapter for the selected stack; research a compatible engine binding before adding it.');
  }
  if (features.has('spatial-ui') || sceneIntent === 'spatial-ui') {
    if (validated.framework === 'react') ids.push('react-three-uikit');
    rationale.push('3D-rendered UI is for genuinely spatial/XR interfaces; normal website navigation, forms and essential content stay in semantic DOM.');
  }
  if (features.has('timeline') || complexity === 'high') {
    ids.push('theatre-core');
    rationale.push('Theatre Core can drive an authored camera/object timeline. Its Studio editor is a separate AGPL development package and is not included in the production stack.');
  }

  const uniqueIds = [...new Set(ids)];
  const selected = uniqueIds.map(id => registry.libraries.find(library => library.id === id)).filter(Boolean);
  const recommendations = selected.map(library => librarySummary(
    library,
    library.id === 'three' ? 'Base 3D engine.' :
      library.id === 'react-three-fiber' ? 'React renderer for Three.js.' :
      library.id === 'drei' ? 'Reusable helper primitives; import only what is used.' :
      'Optional package justified by the requested scene capability.',
    1
  ));
  const packageList = recommendations.flatMap(item => item.packages);
  const installation = recommendations.map(item => item.install).filter(Boolean);
  const warnings = [];
  if (complexity === 'low') warnings.push('Prefer the lightest implementation that satisfies the selected visual medium; do not add a 3D renderer when it does not improve the experience.');
  if (assetType === 'gltf' || assetType === 'mixed') warnings.push('Verify the GLB/GLTF model, textures, material maps and environment/HDRI licenses independently.');
  if (input.reducedMotion !== false) warnings.push('Provide a static scene poster and disable camera travel, pointer parallax and continuous object rotation under reduced motion.');
  warnings.push('Keep headings, labels, navigation, controls and essential product information in semantic DOM outside the canvas.');
  warnings.push('Lazy-load the scene; bound DPR and render resolution; pause offscreen/hidden loops; dispose GPU resources; handle WebGL context loss.');
  warnings.push('Keep native document scrolling. Synchronize camera state from scroll progress rather than capturing wheel/touch events.');

  return {
    status: 'threejs-stack-shortlist-requires-an-approved-live-3d-medium',
    requirement: 'Use this stack only after the creative direction selects live-3d and records its purpose, budget and fallback.',
    input: { framework: validated.framework, sceneIntent, complexity, assetType, features: [...features] },
    architecture: validated.framework === 'react'
      ? 'DOM-first React application with one lazy-loaded React Three Fiber canvas, scene components and accessible DOM controls.'
      : validated.framework === 'svelte'
        ? 'DOM-first Svelte application with one lazy-loaded Threlte scene and accessible DOM controls.'
        : 'DOM-first application with a lazy-loaded Three.js scene module and accessible DOM controls.',
    recommendations,
    packages: [...new Set(packageList)],
    installCommands: [...new Set(installation)],
    rationale,
    warnings,
    fallback: 'Render a meaningful static poster/diagram and keep all primary content and actions usable if WebGL is unavailable, the context is lost, or reduced motion is enabled.'
  };
}

function recommendMotionSystem(input = {}) {
  const personality = [...new Set(words(input.personality || ['precise', 'confident']))].slice(0, 3);
  const intensity = String(input.intensity || 'balanced').toLowerCase();
  const framework = String(input.framework || 'auto').toLowerCase();
  const features = words(input.features);
  const motionShortlist = recommendMotion({
    context: input.context || [],
    purpose: input.purpose || 'product storytelling and interaction feedback',
    vertical: input.vertical || 'custom',
    tags: [...personality, ...features],
    triggers: input.triggers || [],
    intensity,
    framework: input.motionFramework || (framework === 'react' ? 'motion' : 'css'),
    reducedMotion: input.reducedMotion === false ? 'simplified' : 'static',
    limit: input.limit || 8
  });
  const selectedMedium = String(input.visualMedium || 'unselected').toLowerCase();
  const useThree = selectedMedium === 'live-3d';
  const gpuMedium = useThree || selectedMedium === 'webgl-shader';
  const stack = recommendMotionStack({
    framework,
    purpose: input.purpose || '',
    context: input.context || [],
    features: [...features, ...(gpuMedium ? ['3d'] : [])],
    licensePolicy: input.licensePolicy || 'free-commercial',
    productKind: input.productKind || 'website',
    hasVisualAnimationBuilder: input.hasVisualAnimationBuilder === true,
    allowRestrictedComponents: input.allowRestrictedComponents === true,
    limit: 6
  });
  const scene = useThree ? recommend3DStack({
    framework,
    sceneIntent: input.sceneIntent || 'business-specific-experience',
    complexity: input.sceneComplexity || 'moderate',
    assetType: input.assetType || 'procedural',
    features: input.sceneFeatures || [],
    physics: input.physics === true,
    reducedMotion: input.reducedMotion
  }) : null;
  const supportedMedium = ['live-3d','pre-rendered-3d','webgl-shader','video','photography','svg-canvas','dom-css'].includes(selectedMedium);
  const threeDPolicyWarning = !supportedMedium
    ? (input.requires3D === true
      ? 'The legacy requires3D flag cannot select Three.js. Record an evidence-backed visualMedium decision after creative direction approval.'
      : 'Select and justify a visual medium before implementation; Vexolith does not assume Three.js by default.')
    : null;

  const personalityTokens = {
    precise: { distancePx: 8, staggerMs: 40, spring: 'snappy' },
    calm: { distancePx: 12, staggerMs: 90, spring: 'gentle' },
    confident: { distancePx: 16, staggerMs: 60, spring: 'standard' },
    playful: { distancePx: 20, staggerMs: 55, spring: 'standard' },
    cinematic: { distancePx: 24, staggerMs: 80, spring: 'gentle' },
    technical: { distancePx: 10, staggerMs: 45, spring: 'snappy' },
    organic: { distancePx: 18, staggerMs: 80, spring: 'gentle' },
    editorial: { distancePx: 14, staggerMs: 70, spring: 'gentle' }
  };
  const profile = personality.reduce((result, item) => {
    if (personalityTokens[item]) {
      result.distancePx = Math.max(result.distancePx, personalityTokens[item].distancePx);
      result.staggerMs = Math.max(result.staggerMs, personalityTokens[item].staggerMs);
      result.springProfiles.add(personalityTokens[item].spring);
    }
    return result;
  }, { distancePx: 8, staggerMs: 40, springProfiles: new Set() });

  return {
    status: 'motion-system-blueprint-requires-design-review',
    visualMedium: selectedMedium,
    motionPersonality: personality,
    intensity,
    tokens: {
      durationMs: { instant: 100, fast: 160, normal: 280, reveal: 520, scene: 720 },
      easing: {
        standard: 'cubic-bezier(0.2, 0, 0, 1)',
        enter: 'cubic-bezier(0.16, 1, 0.3, 1)',
        exit: 'cubic-bezier(0.4, 0, 1, 1)',
        linear: 'linear'
      },
      staggerMs: profile.staggerMs,
      revealDistancePx: profile.distancePx,
      springProfiles: [...profile.springProfiles]
    },
    motionShortlist,
    libraryStack: stack,
    threeDStack: scene,
    threeDRequirement: { required: useThree, selected: useThree, businessSpecific: useThree, userMustNotRequest: false, reason: useThree ? 'Live Three.js was explicitly selected by the approved visual-medium decision.' : 'Three.js is not required for the selected medium; do not add it as decoration.' },
    policyWarnings: threeDPolicyWarning ? [threeDPolicyWarning] : [],
    choreography: [
      { id: 'page-entry', sequence: 'Short hero entrance; keep headline and primary action immediately available.', trigger: 'load', concurrency: 'low' },
      { id: 'signature-experience', sequence: useThree
        ? 'Render the approved business-specific Three.js scene; synchronize a meaningful model state with the business story and keep essential content in DOM.'
        : 'Implement the approved visual medium (' + selectedMedium + ') only where it advances the story; keep essential content and conversion in semantic DOM.',
        trigger: 'load-or-scroll', concurrency: 'one-signature-sequence' },
      { id: 'section-rhythm', sequence: 'Vary stillness, masks and small reveals; avoid a repeated fade-up on every section.', trigger: 'scroll', concurrency: 'one-section-group' },
      { id: 'micro-feedback', sequence: 'Use consistent hover, focus-visible, press and tap feedback for controls.', trigger: 'hover-focus-press', concurrency: 'immediate' },
      { id: 'route-state', sequence: 'Use a restrained crossfade/shared element only when it preserves context; retain direct navigation fallback.', trigger: 'route-or-state', concurrency: 'low' }
    ],
    accessibility: [
      'Respect prefers-reduced-motion at DOM and renderer layers; remove non-essential movement and loops, not only duration.',
      'Provide touch and keyboard equivalents for pointer/hover interactions.',
      'Keep essential content and primary actions in semantic DOM.',
      'Keep native scrolling and make scrubbed sequences reversible.'
    ],
    performance: [
      'Prefer transform/opacity for DOM motion.',
      'Pause ambient and 3D loops when offscreen or document-hidden.',
      'Lazy-load canvas, animation engines and models.',
      'Bound device-pixel ratio and profile on mobile hardware.',
      'Dispose scene resources and provide a poster fallback for WebGL failure.'
    ],
    decisionRecord: 'Persist this blueprint, selected/rejected libraries, license identifiers, package versions, reference evidence and browser QA artifacts in the project motion decision record.'
  };
}

function listMotionLibraries() {
  return {
    verifiedOn: registry.verifiedOn,
    licensePolicy: registry.policy,
    libraryCount: registry.libraries.length,
    permissiveCount: registry.libraries.filter(item => item.license.class === 'permissive').length,
    libraryIds: registry.libraries.map(item => item.id),
    inspirationSourceIds: registry.inspirationSources.map(item => item.id),
    libraries: registry.libraries.map(item => ({
      id: item.id,
      name: item.name,
      packages: item.packages,
      install: item.install,
      homepage: item.homepage,
      repository: item.repository,
      docs: item.docs,
      frameworks: item.frameworks,
      capabilities: item.capabilities,
      license: item.license,
      recommendedFor: item.recommendedFor,
      notes: item.notes
    })),
    inspirationSources: registry.inspirationSources.map(item => ({
      id: item.id,
      name: item.name,
      url: item.url,
      role: item.role,
      researchMethod: item.researchMethod,
      assetPolicy: item.assetPolicy
    }))
  };
}

module.exports = {
  recommendMotionStack,
  recommend3DStack,
  recommendMotionSystem,
  listMotionLibraries
};
