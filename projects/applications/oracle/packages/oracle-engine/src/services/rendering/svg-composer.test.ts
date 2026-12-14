import { describe, it, expect, beforeEach } from 'vitest';
import pino from 'pino';
import { CanonicalAssetRegistry, hashSeed, mulberry32 } from './canonical-asset-registry';
import { SVGComposer, type ComposerInput } from './svg-composer';

function mockLogger() {
  return { info: () => {}, warn: () => {}, error: () => {}, debug: () => {}, child: () => mockLogger() } as any;
}

describe('CanonicalAssetRegistry', () => {
  let registry: CanonicalAssetRegistry;

  beforeEach(() => {
    registry = new CanonicalAssetRegistry(mockLogger(), 1024 * 1024);
  });

  describe('seeded PRNG', () => {
    it('produces identical sequences for the same seed', () => {
      const a = mulberry32(hashSeed('test-1'));
      const b = mulberry32(hashSeed('test-1'));
      for (let i = 0; i < 100; i++) {
        expect(a()).toBe(b());
      }
    });

    it('produces different sequences for different seeds', () => {
      const a = mulberry32(hashSeed('test-1'));
      const b = mulberry32(hashSeed('test-2'));
      let same = true;
      for (let i = 0; i < 20; i++) {
        if (a() !== b()) { same = false; break; }
      }
      expect(same).toBe(false);
    });
  });

  describe('generatePoseVariant', () => {
    it('is deterministic — same inputs produce byte-identical output', () => {
      const a = registry.generatePoseVariant('char-1', 'idle_front', 'murim', {
        species: 'Human', traits: ['swift'], appearanceDescription: 'A tall warrior',
      });
      const b = registry.generatePoseVariant('char-1', 'idle_front', 'murim', {
        species: 'Human', traits: ['swift'], appearanceDescription: 'A tall warrior',
      });
      expect(a).toBe(b);
    });

    it('different characterIds produce different SVGs', () => {
      const a = registry.generatePoseVariant('char-a', 'idle_front', 'murim', {
        species: 'Human', traits: ['strong'], appearanceDescription: 'A broad figure',
      });
      const b = registry.generatePoseVariant('char-b', 'idle_front', 'murim', {
        species: 'Human', traits: ['strong'], appearanceDescription: 'A broad figure',
      });
      expect(a).not.toBe(b);
    });

    it('different poses produce different output', () => {
      const idle = registry.generatePoseVariant('char-1', 'idle_front', 'murim');
      const slash = registry.generatePoseVariant('char-1', 'slash_high', 'murim');
      expect(idle).not.toBe(slash);
    });

    it('different traits produce different appearance', () => {
      const a = registry.generatePoseVariant('char-1', 'idle_front', 'murim', {
        appearanceDescription: 'scarred warrior with a long beard',
      });
      const b = registry.generatePoseVariant('char-1', 'idle_front', 'murim', {
        appearanceDescription: 'a glowing spirit with horns',
      });
      expect(a).not.toBe(b);
    });

    it('includes SVG XML structure', () => {
      const svg = registry.generatePoseVariant('char-1', 'idle_front', 'murim');
      expect(svg).toContain('<svg');
      expect(svg).toContain('</svg>');
      expect(svg).toContain('viewBox="0 0 200 300"');
    });
  });

  describe('generateEquipmentOverlay', () => {
    it('different categories produce different shapes', () => {
      const sword = registry.generateEquipmentOverlay('eq-1', 'weapon', 'murim', {
        category: 'sword', rarity: 'common', itemName: 'Iron Blade',
      });
      const staff = registry.generateEquipmentOverlay('eq-2', 'weapon', 'murim', {
        category: 'staff', rarity: 'common', itemName: 'Wooden Staff',
      });
      expect(sword).not.toBe(staff);
    });

    it('different rarities produce different detail', () => {
      const common = registry.generateEquipmentOverlay('eq-1', 'weapon', 'murim', {
        category: 'sword', rarity: 'common',
      });
      const legendary = registry.generateEquipmentOverlay('eq-1', 'weapon', 'murim', {
        category: 'sword', rarity: 'legendary',
      });
      expect(common).not.toBe(legendary);
    });
  });

  describe('generateLocationBackground', () => {
    it('produces 3-layer depth SVG', () => {
      const bg = registry.generateLocationBackground('loc-1', 'murim', 'forest', 'morning');
      expect(bg).toContain('<svg');
      expect(bg).toContain('</svg>');
      expect(bg).toContain('200');
    });

    it('day vs night are different', () => {
      const day = registry.generateLocationBackground('loc-1', 'murim', 'plains', 'morning');
      const night = registry.generateLocationBackground('loc-1', 'murim', 'plains', 'midnight');
      expect(day).not.toBe(night);
    });
  });

  describe('cache', () => {
    it('returns cached result on second call', () => {
      const first = registry.generatePoseVariant('char-c', 'cast', 'murim');
      const second = registry.generatePoseVariant('char-c', 'cast', 'murim');
      expect(second).toBe(first);
      expect(registry.getStats().entries).toBeGreaterThanOrEqual(1);
    });

    it('invalidate removes specific character entries', () => {
      registry.generatePoseVariant('char-d', 'idle_front', 'murim');
      registry.generatePoseVariant('char-d', 'slash_high', 'murim');
      expect(registry.getStats().entries).toBeGreaterThanOrEqual(2);
      registry.invalidateCharacter('char-d');
      expect(registry.getStats().entries).toBe(0);
    });
  });
});

describe('SVGComposer', () => {
  let registry: CanonicalAssetRegistry;
  let composer: SVGComposer;

  beforeEach(() => {
    registry = new CanonicalAssetRegistry(mockLogger(), 1024 * 1024);
    composer = new SVGComposer(mockLogger(), registry);
  });

  it('composes a valid panel with caption', () => {
    const input: ComposerInput = {
      characterId: 'test-char',
      realm: 'murim',
      pose: 'idle_front',
      equipment: [{ id: 'sword-1', slot: 'weapon', category: 'sword', rarity: 'common' }],
      locationId: 'test-loc',
      terrain: 'forest',
      timeOfDay: 'morning',
      traits: ['swift', 'focused'],
      species: 'Wandering Sword Saint',
      appearanceDescription: 'A lean warrior with a topknot and scar',
      caption: 'The warrior steps into the misty bamboo grove.',
      width: 768,
      height: 1024,
      liveTrace: true,
    };
    const output = composer.compose(input);
    expect(output.imageUrl).toMatch(/^data:image\/svg\+xml;base64,/);
    expect(output.layersUsed).toBeGreaterThanOrEqual(4);
    expect(output.generationTime).toBeGreaterThanOrEqual(0);
    expect(output.provider).toBe('svg-composer');
  });

  it('is deterministic — same inputs produce identical output', () => {
    const input: ComposerInput = {
      characterId: 'det-char',
      realm: 'murim',
      pose: 'idle_front',
      equipment: [],
      locationId: 'det-loc',
      terrain: 'plains',
      timeOfDay: 'afternoon',
      traits: ['calm'],
      width: 768,
      height: 1024,
      liveTrace: true,
    };
    const a = composer.compose(input);
    const b = composer.compose(input);
    expect(a.imageUrl).toBe(b.imageUrl);
    expect(a.layersUsed).toBe(b.layersUsed);
  });

  it('different character IDs produce different panel images', () => {
    const base: Omit<ComposerInput, 'characterId'> = {
      realm: 'murim', pose: 'idle_front', equipment: [],
      locationId: 'det-loc', terrain: 'plains', timeOfDay: 'afternoon',
      traits: [], width: 768, height: 1024, liveTrace: true,
    };
    const a = composer.compose({ ...base, characterId: 'char-x' });
    const b = composer.compose({ ...base, characterId: 'char-y' });
    expect(a.imageUrl).not.toBe(b.imageUrl);
  });

  it('different equipment categories change the panel', () => {
    const base: Omit<ComposerInput, 'equipment'> = {
      characterId: 'eq-char', realm: 'murim', pose: 'idle_front',
      locationId: 'loc', terrain: 'plains', timeOfDay: 'morning',
      traits: [], width: 768, height: 1024, liveTrace: true,
    };
    const sword = composer.compose({ ...base, equipment: [{ id: 's1', slot: 'weapon', category: 'sword' }] });
    const staff = composer.compose({ ...base, equipment: [{ id: 's1', slot: 'weapon', category: 'staff' }] });
    expect(sword.imageUrl).not.toBe(staff.imageUrl);
  });

  it('marginal cost is correct', () => {
    expect(SVGComposer.getMarginalCost()).toBe(0.001);
  });
});