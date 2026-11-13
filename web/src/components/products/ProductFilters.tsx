'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useCallback, useState } from 'react';
import { Filter, LayoutGrid, SortAsc } from 'lucide-react';

interface ProductFiltersProps {
  categories: Array<{ name: string; slug: string }>;
  onChange: (filters: {
    search: string;
    category: string;
    minPrice: string;
    maxPrice: string;
    inStock: boolean;
    sort: string;
    minRating: number;
  }) => void;
}

export function ProductFilters({ categories, onChange }: ProductFiltersProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState('newest');
  const [minRating, setMinRating] = useState(0);

  const handleChange = useCallback(() => {
    onChange({ search, category, minPrice, maxPrice, inStock, sort, minRating });
  }, [search, category, minPrice, maxPrice, inStock, sort, minRating, onChange]);

  return (
    <Card className="sticky top-6 w-full max-w-md">
      <div className="space-y-6 p-6">
        <div className="flex items-center gap-2">
          <Filter className="text-accent h-5 w-5" />
          <h2 className="text-text text-sm font-semibold uppercase tracking-wider">Filters</h2>
        </div>

        <div className="space-y-3">
          <label className="text-muted block text-xs font-medium">Search</label>
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              handleChange();
            }}
            placeholder="Search products"
            className="h-9 text-sm"
          />
        </div>

        <div className="space-y-2">
          <label className="text-muted block text-xs font-medium">Category</label>
          <div className="space-y-1">
            <button
              onClick={() => {
                setCategory('all');
                handleChange();
              }}
              className={cn(
                'flex w-full items-center justify-between rounded-md px-3 py-1.5 text-sm transition-colors',
                category === 'all'
                  ? 'bg-accent text-white'
                  : 'text-muted hover:bg-white/5 hover:text-white',
              )}
            >
              <span>All categories</span>
              {category === 'all' && <span className="bg-accent h-3 w-3 rounded-full" />}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.slug}
                onClick={() => {
                  setCategory(cat.slug);
                  handleChange();
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-md px-3 py-1.5 text-sm transition-colors',
                  category === cat.slug
                    ? 'bg-accent text-white'
                    : 'text-muted hover:bg-white/5 hover:text-white',
                )}
              >
                <span>{cat.name}</span>
                {category === cat.slug && <span className="bg-accent h-3 w-3 rounded-full" />}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-muted block flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={inStock}
              onChange={() => {
                setInStock(!inStock);
                handleChange();
              }}
              className="accent-accent focus:ring-accent rounded text-white"
            />
            In stock only
          </label>
        </div>

        <div className="space-y-2">
          <label className="text-muted block text-xs font-medium">Minimum Rating</label>
          <div className="flex gap-1">
            {[4, 3, 2, 1].map((star) => (
              <button
                key={star}
                onClick={() => {
                  setMinRating(star);
                  handleChange();
                }}
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-md text-xs transition-colors',
                  minRating >= star
                    ? 'bg-accent text-white'
                    : 'text-muted hover:bg-white/5 hover:text-white',
                )}
              >
                {star}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="mb-1 flex items-center justify-between">
            <label className="text-muted text-xs font-medium">Price range</label>
            <span className="text-muted text-xs">
              ${minPrice || '0'} – ${maxPrice || '∞'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value);
                handleChange();
              }}
              type="number"
              placeholder="Min"
              className="h-9 text-sm"
            />
            <Input
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                handleChange();
              }}
              type="number"
              placeholder="Max"
              className="h-9 text-sm"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-muted block text-xs font-medium">Sort by</label>
          <div className="space-y-1">
            {[
              { id: 'newest', label: 'Newest' },
              { id: 'priceAsc', label: 'Price: low to high' },
              { id: 'priceDesc', label: 'Price: high to low' },
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => {
                  setSort(opt.id);
                  handleChange();
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-md px-3 py-1.5 text-sm transition-colors',
                  sort === opt.id
                    ? 'bg-accent text-white'
                    : 'text-muted hover:bg-white/5 hover:text-white',
                )}
              >
                <span>{opt.label}</span>
                {sort === opt.id && <SortAsc className="h-4 w-4" />}
              </button>
            ))}
          </div>
        </div>

        <Button
          onClick={() => {
            setSearch('');
            setCategory('all');
            setMinPrice('');
            setMaxPrice('');
            setInStock(false);
            setSort('newest');
            setMinRating(0);
            handleChange();
          }}
          variant="outline"
          className="w-full"
        >
          <LayoutGrid className="mr-2 h-4 w-4" /> Reset
        </Button>
      </div>
    </Card>
  );
}
