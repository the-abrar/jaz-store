/* global jest, describe, it, expect */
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
      { id: 'p1', name: 'Watch', slug: 'watch', price: 1000, category: { name: 'Acc' }, averageRating: 4, stock: 5 },
      { id: 'p2', name: 'Cap', slug: 'cap', price: 500, category: { name: 'Acc' }, averageRating: 3, stock: 10 },
    ];
    const provider = {
      chat: jest.fn().mockResolvedValue(
        JSON.stringify({ reply: 'Try the watch.', productSlugs: ['watch', 'nonexistent'] }),
      ),
    };
    const res = await buildService(products, provider).chat('u1', 'watch');
    expect(res.reply).toContain('watch');
    expect(res.products.map((p) => p.slug)).toEqual(['watch']);
  });

  it('429 falls back to keyword search', async () => {
    const products = [
      { id: 'p1', name: 'Watch', slug: 'watch', price: 1000, category: { name: 'Acc' }, averageRating: 4, stock: 5 },
    ];
    const provider = {
      chat: jest.fn().mockRejectedValue(new Error('Gemini error: 429 rate limited')),
    };
    const res = await buildService(products, provider).chat('u1', 'watch');
    expect(res.reply).toContain('AI is busy');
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
      { id: 'p1', name: 'Tea', slug: 'tea', price: 300, category: { name: 'Bev' }, averageRating: 5, stock: 3 },
    ];
    const service = new AssistantService(buildMockPrisma(products) as any);
    (service as any).provider = null;
    const res = await service.chat('u1', 'tea');
    expect(res.reply).toContain('Tea');
    expect(res.products.length).toBe(1);
  });

  it('empty model slugs returns all retrieved products', async () => {
    const products = [
      { id: 'p1', name: 'Watch', slug: 'watch', price: 1000, category: { name: 'Acc' }, averageRating: 4, stock: 5 },
    ];
    const provider = {
      chat: jest.fn().mockResolvedValue(JSON.stringify({ reply: 'Here it is.', productSlugs: [] })),
    };
    const res = await buildService(products, provider).chat('u1', 'watch');
    expect(res.products.length).toBe(1);
  });
});
