'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const {
  createCreativeDirectionSet,
  validateCreativeDirectionSet,
  presentCreativeDirectionSet,
  approveCreativeDirectionSet,
  createRevisedCreativeDirectionSet,
  saveApprovedCreativeDirectionSet,
  savePresentedCreativeDirectionSet,
  loadPresentedCreativeDirectionSet,
  loadApprovedCreativeDirectionSet
} = require('../creative-directions');

async function writeReadyBusinessVisualDNA(root, projectId) {
  const destination = path.join(root, 'docs', 'vexolith', projectId, 'business-visual-dna.json');
  await fs.mkdir(path.dirname(destination), { recursive: true });
  const document = { schemaVersion: 1, projectId, status: 'ready', fixtureOnly: true };
  await fs.writeFile(destination, JSON.stringify(document, null, 2) + '\n', 'utf8');
  return destination;
}

function sampleDirections() {
  return [
    {
      id: 'editorial-kitchen',
      previewPath: 'design/directions/editorial-kitchen.html',
      previewType: 'html',
      previewSha256: 'a'.repeat(64),
      designTokens: { '--color-canvas': '#f7f0e7', '--font-display': 'Editorial Serif' },
      requiredFonts: ['Editorial Serif'],
      requiredSectionIds: ['hero', 'menu', 'booking'],
      requiredAssetPaths: ['assets/signature-dish.webp'],
      requiredInteractionIds: ['reserve'],
      requiredMotionSequenceIds: ['hero-reveal'],
      title: 'Editorial kitchen',
      concept: 'A documentary portrait of the kitchen and its signature dish.',
      visualThesis: 'The craft behind every plate is the central visual story.',
      differentiation: 'Editorial photography, asymmetric composition and restrained motion.',
      audienceFit: 'Guests who value craft, provenance and a relaxed dining experience.',
      heroComposition: 'Oversized editorial type left; signature dish imagery right.',
      typography: 'Expressive serif display paired with highly legible sans-serif body text.',
      composition: 'Asymmetric magazine grid with intentional negative space.',
      sectionNarrative: ['Restaurant identity', 'Signature dish and process', 'Menu', 'Visit and booking'],
      signatureInteraction: 'A scroll-linked ingredient-to-plated-dish reveal.',
      mobileAdaptation: 'One-column story; dish reveal becomes a short, static-friendly sequence.',
      exclusions: ['No floating decorative food', 'No repeated card grids'],
      paletteRoles: { canvas: '#f7f0e7', text: '#241c18', accent: '#9a3929' },
      renderingApproach: { mode: 'threejs-with-pre-rendered-assets', rationale: 'Prepared food imagery makes the transformation controllable and art-directed.', fallback: 'Static dish image and DOM story.' }
    },
    {
      id: 'night-market',
      previewPath: 'design/directions/night-market.html',
      previewType: 'html',
      previewSha256: 'b'.repeat(64),
      designTokens: { '--color-canvas': '#211915', '--font-display': 'Condensed Display' },
      requiredFonts: ['Condensed Display'],
      requiredSectionIds: ['hero', 'menu', 'order'],
      requiredAssetPaths: ['assets/night-market.webp'],
      requiredInteractionIds: ['dish-selector'],
      requiredMotionSequenceIds: ['product-reveal'],
      title: 'Night market',
      concept: 'A lively neighborhood food stall after dark.',
      visualThesis: 'The energy of a busy evening street becomes the restaurant world.',
      differentiation: 'High contrast photography, bold display type and a compact menu-led layout.',
      audienceFit: 'Guests looking for a sociable, lively casual meal.',
      heroComposition: 'Bold vertical headline with a full-bleed atmospheric food photograph.',
      typography: 'Condensed display type with a neutral sans-serif for menu information.',
      composition: 'Dense editorial bands with deliberate shifts in scale.',
      sectionNarrative: ['Atmosphere', 'Popular dishes', 'Full menu', 'Order and directions'],
      signatureInteraction: 'A user-controlled dish selector that updates the menu feature.',
      mobileAdaptation: 'Stacked full-width imagery with tap-first dish selection.',
      exclusions: ['No pale luxury palette', 'No cinematic camera travel'],
      paletteRoles: { canvas: '#211915', text: '#fff3e7', accent: '#e6a044' },
      renderingApproach: { mode: 'live-threejs', rationale: 'A spatial counter scene expresses the evening service atmosphere.', fallback: 'Static counter poster and DOM content.' }
    }
  ];
}

test('creative directions require multiple materially different concepts before presentation', () => {
  const doc = createCreativeDirectionSet({
    id: 'restaurant-directions',
    projectId: 'foodies-spot',
    basedOnBusinessVisualDNA: 'docs/vexolith/foodies-spot/business-visual-dna.json',
    basedOnBusinessVisualDNAHash: 'a'.repeat(64),
    directions: sampleDirections()
  });
  const presented = presentCreativeDirectionSet(doc, { now: () => '2026-12-25T12:00:00.000Z' });
  assert.equal(presented.status, 'presented');
  assert.equal(validateCreativeDirectionSet(presented).readyForApproval, true);
});

test('duplicate visual theses fail the materially-different direction gate', () => {
  const directions = sampleDirections();
  directions[1].visualThesis = directions[0].visualThesis;
  const doc = createCreativeDirectionSet({
    projectId: 'foodies-spot',
    basedOnBusinessVisualDNA: 'docs/vexolith/foodies-spot/business-visual-dna.json',
    basedOnBusinessVisualDNAHash: 'a'.repeat(64),
    directions
  });
  const result = validateCreativeDirectionSet(doc);
  assert.equal(result.readyForApproval, false);
  assert.ok(result.readinessGaps.some(item => item.includes('materially different')));
});

test('malformed direction entries are reported without throwing during differentiation checks', () => {
  const doc = createCreativeDirectionSet({
    projectId: 'foodies-spot',
    basedOnBusinessVisualDNA: 'business-visual-dna.json',
    directions: [null, sampleDirections()[0]]
  });
  const result = validateCreativeDirectionSet(doc);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(item => item.includes('directions[0] must be an object')));
});

test('approval requires exact direction/version confirmation and freezes the approved snapshot', () => {
  const doc = presentCreativeDirectionSet(createCreativeDirectionSet({
    id: 'restaurant-directions',
    projectId: 'foodies-spot',
    basedOnBusinessVisualDNA: 'docs/vexolith/foodies-spot/business-visual-dna.json',
    basedOnBusinessVisualDNAHash: 'a'.repeat(64),
    directions: sampleDirections()
  }));
  assert.throws(() => approveCreativeDirectionSet(doc, {
    directionId: 'editorial-kitchen',
    approvedBy: 'owner',
    approvalText: 'yes'
  }), /explicit approval text/);
  const approved = approveCreativeDirectionSet(doc, {
    directionId: 'editorial-kitchen',
    approvedBy: 'owner',
    approvalText: 'I APPROVE VEXOLITH DIRECTION editorial-kitchen VERSION 1',
    proposalSha256: 'a'.repeat(64),
    userMessageReference: 'session-message-17'
  }, { now: () => '2026-12-25T12:05:00.000Z' });
  assert.equal(validateCreativeDirectionSet(approved).approved, true);
  const tampered = structuredClone(approved);
  tampered.directions[0].paletteRoles.accent = '#000000';
  assert.ok(validateCreativeDirectionSet(tampered).errors.some(item => item.includes('frozenHash')));
});

test('approved direction revisions create a new version and preserve the prior hash', () => {
  const presented = presentCreativeDirectionSet(createCreativeDirectionSet({
    id: 'restaurant-directions',
    projectId: 'foodies-spot',
    basedOnBusinessVisualDNA: 'docs/vexolith/foodies-spot/business-visual-dna.json',
    basedOnBusinessVisualDNAHash: 'b'.repeat(64),
    directions: sampleDirections()
  }));
  const approved = approveCreativeDirectionSet(presented, {
    directionId: 'night-market',
    approvedBy: 'owner',
    approvalText: 'I APPROVE VEXOLITH DIRECTION night-market VERSION 1',
    proposalSha256: 'b'.repeat(64),
    userMessageReference: 'test-owner-approval-2'
  });
  const revised = createRevisedCreativeDirectionSet(approved, {
    directions: sampleDirections(),
    basedOnBusinessVisualDNA: 'docs/vexolith/foodies-spot/business-visual-dna.json'
  });
  assert.equal(revised.version, 2);
  assert.equal(revised.status, 'draft');
  assert.deepEqual(revised.supersedes, { version: 1, frozenHash: approved.frozenHash });
  assert.equal(approved.status, 'approved');
});

test('approval refuses a proposal JSON that changed after presentation', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-proposal-integrity-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await writeReadyBusinessVisualDNA(root, 'foodies-spot');
  await writeReadyBusinessVisualDNA(root, 'foodies-spot');
  const directions = sampleDirections();
  for (const direction of directions) {
    const destination = path.join(root, direction.previewPath);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    const preview = '<!doctype html><title>' + direction.title + '</title>';
    await fs.writeFile(destination, preview, 'utf8');
    direction.previewSha256 = crypto.createHash('sha256').update(preview).digest('hex');
  }
  const proposal = await savePresentedCreativeDirectionSet(root, createCreativeDirectionSet({
    projectId: 'foodies-spot',
    basedOnBusinessVisualDNA: 'docs/vexolith/foodies-spot/business-visual-dna.json',
    directions
  }));
  const proposalPath = path.join(root, proposal.path);
  const edited = structuredClone(proposal.document);
  edited.directions[0].visualThesis = 'A different design was substituted after presentation.';
  await fs.writeFile(proposalPath, JSON.stringify(edited, null, 2) + '\n', 'utf8');
  await assert.rejects(
    loadPresentedCreativeDirectionSet(root, 'foodies-spot', 1, proposal.sha256),
    /changed after presentation/
  );
});

test('approval persistence refuses a modified in-memory direction even when the proposal hash is valid', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-direction-substitution-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await writeReadyBusinessVisualDNA(root, 'foodies-spot');
  const directions = sampleDirections();
  for (const direction of directions) {
    const destination = path.join(root, direction.previewPath);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    const preview = '<!doctype html><title>' + direction.title + '</title>';
    await fs.writeFile(destination, preview, 'utf8');
    direction.previewSha256 = crypto.createHash('sha256').update(preview).digest('hex');
  }
  const proposal = await savePresentedCreativeDirectionSet(root, createCreativeDirectionSet({
    projectId: 'foodies-spot',
    basedOnBusinessVisualDNA: 'docs/vexolith/foodies-spot/business-visual-dna.json',
    directions
  }));
  const substituted = structuredClone(proposal.document);
  substituted.directions[0].designTokens['--color-canvas'] = '#000000';
  const approved = approveCreativeDirectionSet(substituted, {
    directionId: 'editorial-kitchen',
    approvedBy: 'owner',
    approvalText: 'I APPROVE VEXOLITH DIRECTION editorial-kitchen VERSION 1',
    proposalSha256: proposal.sha256,
    userMessageReference: 'test-owner-approval-substitution'
  });
  await assert.rejects(
    saveApprovedCreativeDirectionSet(root, approved),
    /differs from the exact proposal that was presented/
  );
});

test('a changed Business Visual DNA artifact invalidates a previously presented direction', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-direction-dna-tamper-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await writeReadyBusinessVisualDNA(root, 'foodies-spot');
  const directions = sampleDirections();
  for (const direction of directions) {
    const destination = path.join(root, direction.previewPath);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    const preview = '<!doctype html><title>' + direction.title + '</title>';
    await fs.writeFile(destination, preview, 'utf8');
    direction.previewSha256 = crypto.createHash('sha256').update(preview).digest('hex');
  }
  const proposal = await savePresentedCreativeDirectionSet(root, createCreativeDirectionSet({
    projectId: 'foodies-spot',
    basedOnBusinessVisualDNA: 'docs/vexolith/foodies-spot/business-visual-dna.json',
    directions
  }));
  const dnaPath = path.join(root, 'docs', 'vexolith', 'foodies-spot', 'business-visual-dna.json');
  const dna = JSON.parse(await fs.readFile(dnaPath, 'utf8'));
  dna.updatedAt = '2026-12-25T13:00:00.000Z';
  await fs.writeFile(dnaPath, JSON.stringify(dna, null, 2) + '\n', 'utf8');
  await assert.rejects(
    loadPresentedCreativeDirectionSet(root, 'foodies-spot', 1, proposal.sha256),
    /Business Visual DNA changed after creative direction presentation/
  );
});

test('presentation refuses preview files whose contents no longer match their recorded digest', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-preview-tamper-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await writeReadyBusinessVisualDNA(root, 'foodies-spot');
  const directions = sampleDirections();
  for (const direction of directions) {
    const destination = path.join(root, direction.previewPath);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    const preview = '<!doctype html><title>' + direction.title + '</title>';
    await fs.writeFile(destination, preview, 'utf8');
  }
  await fs.writeFile(path.join(root, directions[0].previewPath), '<!doctype html><title>altered</title>', 'utf8');
  const document = createCreativeDirectionSet({
    projectId: 'foodies-spot',
    basedOnBusinessVisualDNA: 'docs/vexolith/foodies-spot/business-visual-dna.json',
    directions
  });
  await assert.rejects(savePresentedCreativeDirectionSet(root, document), /SHA-256 mismatch/);
});

test('presentation must be persisted before approval and approved direction can be reloaded by version', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-proposal-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await writeReadyBusinessVisualDNA(root, 'foodies-spot');
  const directions = sampleDirections();
  for (const direction of directions) {
    const destination = path.join(root, direction.previewPath);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    const preview = '<!doctype html><title>' + direction.title + '</title>';
    await fs.writeFile(destination, preview, 'utf8');
    direction.previewSha256 = crypto.createHash('sha256').update(preview).digest('hex');
  }
  const proposal = await savePresentedCreativeDirectionSet(root, createCreativeDirectionSet({
    id: 'restaurant-directions',
    projectId: 'foodies-spot',
    basedOnBusinessVisualDNA: 'docs/vexolith/foodies-spot/business-visual-dna.json',
    directions
  }));
  assert.equal(proposal.document.status, 'presented');
  const loadedProposal = await loadPresentedCreativeDirectionSet(root, 'foodies-spot', 1, proposal.sha256);
  const approved = approveCreativeDirectionSet(loadedProposal, {
    directionId: 'editorial-kitchen',
    approvedBy: 'owner',
    approvalText: 'I APPROVE VEXOLITH DIRECTION editorial-kitchen VERSION 1',
    proposalSha256: proposal.sha256,
    userMessageReference: 'test-owner-approval-1'
  });
  await saveApprovedCreativeDirectionSet(root, approved);
  const reloaded = await loadApprovedCreativeDirectionSet(root, 'foodies-spot', 1);
  assert.equal(reloaded.frozenHash, approved.frozenHash);
  assert.equal(reloaded.selectedDirectionId, 'editorial-kitchen');
});

test('approved creative direction artifacts are persisted versioned and never overwritten', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-direction-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await writeReadyBusinessVisualDNA(root, 'foodies-spot');
  const directions = sampleDirections();
  for (const direction of directions) {
    const destination = path.join(root, direction.previewPath);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    const preview = '<!doctype html><title>' + direction.title + '</title>';
    await fs.writeFile(destination, preview, 'utf8');
    direction.previewSha256 = crypto.createHash('sha256').update(preview).digest('hex');
  }
  const proposal = await savePresentedCreativeDirectionSet(root, createCreativeDirectionSet({
    projectId: 'foodies-spot',
    basedOnBusinessVisualDNA: 'docs/vexolith/foodies-spot/business-visual-dna.json',
    directions
  }));
  const approved = approveCreativeDirectionSet(proposal.document, {
    directionId: 'editorial-kitchen',
    approvedBy: 'owner',
    approvalText: 'I APPROVE VEXOLITH DIRECTION editorial-kitchen VERSION 1',
    proposalSha256: proposal.sha256,
    userMessageReference: 'test-owner-approval-4'
  });
  const saved = await saveApprovedCreativeDirectionSet(root, approved);
  assert.equal(saved.path, 'docs/vexolith/foodies-spot/creative-directions-v1.json');
  await assert.rejects(saveApprovedCreativeDirectionSet(root, approved), { code: 'EEXIST' });
});
