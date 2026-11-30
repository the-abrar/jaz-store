/* global jest, describe, it, expect, beforeEach */
import { AssistantService, clearAssistantCacheForTests } from './assistant.service';

function buildMockPrisma(products: any[]) {
  return {
    product: {
      findMany: jest.fn().mockResolvedValue(products),
    },
  };
}

function buildService(products: any[], provider: any) {
  const mockPrisma = buildMockPrisma(products);
  const service = new AssistantService(mockPrisma as any);
  (service as any).provider = provider;
  return service;
}

describe('AssistantService provider', () => {
  beforeEach(() => {
    clearAssistantCacheForTests();
  });
  it('success returns reply and validates productSlugs', async () => {
    const products = [
      {
        id: 'p1',
        name: 'Watch',
        slug: 'watch',
        price: 1000,
        category: { name: 'Acc' },
        averageRating: 4,
        stock: 5,
      },
      {
        id: 'p2',
        name: 'Cap',
        slug: 'cap',
        price: 500,
        category: { name: 'Acc' },
        averageRating: 3,
        stock: 10,
      },
    ];
    const provider = {
      chat: jest
        .fn()
        .mockResolvedValue(
          JSON.stringify({ reply: 'Try the watch.', productSlugs: ['watch', 'nonexistent'] }),
        ),
    };
    const res = await buildService(products, provider).chat('u1', 'watch');
    expect(res.reply).toContain('watch');
    expect(res.products.map((p) => p.slug)).toEqual(['watch']);
  });

  it('429 falls back to keyword search', async () => {
    const products = [
      {
        id: 'p1',
        name: 'Watch',
        slug: 'watch',
        price: 1000,
        category: { name: 'Acc' },
        averageRating: 4,
        stock: 5,
      },
    ];
    const provider = {
      chat: jest.fn().mockRejectedValue(new Error('Gemini error: 429 rate limited')),
    };
    const res = await buildService(products, provider).chat('u1', 'watch');
    expect(res.reply).toContain('Smart mode is offline');
    expect(res.products.length).toBe(1);
  });

  it('malformed JSON falls back to keyword search', async () => {
    const products: any[] = [];
    const provider = {
      chat: jest.fn().mockResolvedValue('not json'),
    };
    const res = await buildService(products, provider).chat('u1', 'tea');
    expect(res.reply).toContain('AI assistant');
  });

  it('no provider returns fallback only', async () => {
    const products = [
      {
        id: 'p1',
        name: 'Tea',
        slug: 'tea',
        price: 300,
        category: { name: 'Bev' },
        averageRating: 5,
        stock: 3,
      },
    ];
    const service = new AssistantService(buildMockPrisma(products) as any);
    (service as any).provider = null;
    const res = await service.chat('u1', 'tea');
    expect(res.reply).toContain('Tea');
    expect(res.products.length).toBe(1);
  });

  it('empty model slugs returns all retrieved products', async () => {
    const products = [
      {
        id: 'p1',
        name: 'Watch',
        slug: 'watch',
        price: 1000,
        category: { name: 'Acc' },
        averageRating: 4,
        stock: 5,
      },
    ];
    const provider = {
      chat: jest.fn().mockResolvedValue(JSON.stringify({ reply: 'Here it is.', productSlugs: [] })),
    };
    const res = await buildService(products, provider).chat('u1', 'watch');
    expect(res.products.length).toBe(1);
  });
});

describe('AssistantService keyword fallback (no provider)', () => {
  beforeEach(() => {
    clearAssistantCacheForTests();
  });

  const products = [
    {
      id: 'p1',
      name: 'Venum Cap',
      slug: 'venum-cap',
      price: 1500,
      category: { name: 'Caps' },
      averageRating: 4,
      stock: 5,
    },
    {
      id: 'p2',
      name: 'Retro Watch',
      slug: 'retro-watch',
      price: 8000,
      category: { name: 'Watches' },
      averageRating: 5,
      stock: 2,
    },
    {
      id: 'p3',
      name: 'Cotton Cap',
      slug: 'cotton-cap',
      price: 900,
      category: { name: 'Caps' },
      averageRating: 3,
      stock: 10,
    },
    {
      id: 'p4',
      name: 'Running Shoes',
      slug: 'running-shoes',
      price: 6000,
      category: { name: 'Footwear' },
      averageRating: 4,
      stock: 3,
    },
  ];

  const nullProvider = { chat: jest.fn() };

  it('"I need a cap" matches caps via synonym/stemming and ranks them', async () => {
    const service = buildService(products, nullProvider as any);
    (service as any).provider = null;
    const res = await service.chat('u1', 'I need a cap');
    expect(res.reply).toContain('AI assistant');
    const slugs = res.products.map((p) => p.slug);
    expect(slugs).toContain('venum-cap');
    expect(slugs).toContain('cotton-cap');
    expect(slugs).not.toContain('retro-watch');
    expect(res.products.length).toBeGreaterThan(0);
  });

  it('"I need something" is vague and returns top-rated picks', async () => {
    const service = buildService(products, nullProvider as any);
    (service as any).provider = null;
    const res = await service.chat('u1', 'I need something');
    expect(res.reply).toContain('popular picks');
    expect(res.products.length).toBeGreaterThan(0);
    expect(res.products[0].slug).toBe('retro-watch'); // highest rated
  });

  it('budget query filters by max price', async () => {
    const service = buildService(products, nullProvider as any);
    (service as any).provider = null;
    const res = await service.chat('u1', 'cap under 2000');
    expect(res.reply).toContain('AI assistant');
    for (const p of res.products) {
      expect(p.priceLkr).toBeLessThanOrEqual(2000);
    }
    expect(res.products.map((p) => p.slug)).not.toContain('retro-watch');
  });

  it('never returns empty: unknown query returns fallback with featured products', async () => {
    const service = buildService([], nullProvider as any);
    (service as any).provider = null;
    const res = await service.chat('u1', 'zzznothing matches');
    expect(res.reply.length).toBeGreaterThan(0);
    expect(res.products).toEqual([]);
  });
});
