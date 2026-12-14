import { describe, it, expect, beforeEach, vi } from 'vitest';
import pino from 'pino';

// Mock the db module before any imports that use it
vi.mock('@/lib/db', () => ({
  createDbClient: () => ({
    query: {
      characters: { findFirst: vi.fn(), findMany: vi.fn() },
      cells: { findFirst: vi.fn(), findMany: vi.fn() },
      players: { findFirst: vi.fn(), findMany: vi.fn() },
      panels: { findFirst: vi.fn(), findMany: vi.fn() },
    },
    insert: vi.fn(() => ({ values: vi.fn() })),
    update: vi.fn(() => ({ set: vi.fn(() => ({ where: vi.fn() })) })),
    delete: vi.fn(() => ({ where: vi.fn() })),
  }),
}));

vi.mock('@/lib/tokenmix', () => ({
  hasTokenmixKey: () => false,
  callTokenmixLLM: vi.fn(),
  callTokenmixBaseImage: vi.fn(),
}));

vi.mock('@/lib/storage', () => ({
  persistRemoteImageToStorage: vi.fn(),
  canPersistAnchor: () => false,
}));

vi.mock('@/lib/constants', () => ({
  buildFluxPrompt: (s: string) => s,
}));

import { CanonicalAssetRegistry } from './rendering/canonical-asset-registry';
import { SVGComposer } from './rendering/svg-composer';
import { OracleEngine } from './oracle-engine';

function mockLogger() {
  return { info: () => {}, warn: () => {}, error: () => {}, debug: () => {}, child: () => mockLogger() } as any;
}

describe('OracleEngine - SVG determinism', () => {
  let engine: OracleEngine;

  beforeEach(() => {
    engine = new OracleEngine({ logger: mockLogger() });
  });

  it('asset registry is accessible', () => {
    const registry = engine.getAssetRegistry();
    expect(registry).toBeInstanceOf(CanonicalAssetRegistry);
  });

  it('SVG composer is accessible', () => {
    const composer = engine.getSVGComposer();
    expect(composer).toBeInstanceOf(SVGComposer);
  });

  it('marginal cost is correct', () => {
    expect(SVGComposer.getMarginalCost()).toBe(0.001);
  });
});

describe('OracleEngine - CharacterSheet generation contract', () => {
  let engine: OracleEngine;

  beforeEach(() => {
    engine = new OracleEngine({ logger: mockLogger() });
  });

  it('has generateCharacterSheet method', () => {
    expect(typeof engine.generateCharacterSheet).toBe('function');
  });

  it('has generateCharacterSheet returning CharacterSheet shape', async () => {
    // When no LLM is available, falls back to local rules.
    // The local sheet depends on the realm and concept.
    const sheet = await engine.generateCharacterSheet('a swift fox spirit', 'murim');
    expect(sheet).toBeDefined();
    expect(sheet.characterName).toBeTruthy();
    expect(sheet.speciesName).toBeTruthy();
    expect(sheet.terrain).toBeTruthy();
    expect(sheet.cellName).toBeTruthy();
    expect(Array.isArray(sheet.innateTraits)).toBe(true);
    expect(Array.isArray(sheet.actionSuggestions)).toBe(true);
    expect(sheet.panelPrompt).toBeTruthy();
    expect(sheet.narrativeText).toBeTruthy();
  });

  it('local sheet terrain is derived from concept keywords', async () => {
    const mountain = await engine.generateCharacterSheet('a peak ascetic', 'murim');
    expect(mountain.terrain).toBe('mountain');
    const forest = await engine.generateCharacterSheet('a bamboo forest monk', 'murim');
    expect(forest.terrain).toBe('forest');
  });
});