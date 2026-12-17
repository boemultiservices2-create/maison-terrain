import React, { useMemo, useState } from 'react';
import { SlidersHorizontal, RotateCcw } from 'lucide-react';
import type { CategoryFilter, Product } from '../types/store';
import { ProductCard } from './ProductCard';

interface CatalogSectionProps {
  products: Product[];
  activeCategory: CategoryFilter;
  onCategoryChange: (cat: CategoryFilter) => void;
  columns: 2 | 3 | 4;
  hoverZoom: boolean;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

const CATEGORY_TABS: { key: CategoryFilter; label: string }[] = [
  { key: 'all', label: 'Tout' },
  { key: 'clubs', label: 'Maillots de clubs' },
  { key: 'nationals', label: 'Maillots nationaux' },
  { key: 'tshirts', label: 'T-shirts' },
  { key: 'streetwear', label: 'Streetwear' },
  { key: 'new', label: 'Nouveautés' },
  { key: 'promos', label: 'Promotions' },
];

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  products,
  activeCategory,
  onCategoryChange,
  columns,
  hoverZoom,
  onSelectProduct,
  onQuickAdd,
}) => {
  const [selectedSize, setSelectedSize] = useState<string>('ALL');
  const [selectedTeam, setSelectedTeam] = useState<string>('ALL');
  const [maxPrice, setMaxPrice] = useState<number>(200);
  const [onlyInStock, setOnlyInStock] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [showFilters, setShowFilters] = useState<boolean>(false);

  const teams = useMemo(() => {
    const set = new Set(products.map((p) => p.teamOrCollection));
    return ['ALL', ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      if (activeCategory === 'clubs' && p.category !== 'clubs') return false;
      if (activeCategory === 'nationals' && p.category !== 'nationals') return false;
      if (activeCategory === 'tshirts' && p.category !== 'tshirts') return false;
      if (activeCategory === 'streetwear' && p.category !== 'streetwear') return false;
      if (activeCategory === 'new' && !p.isNew) return false;
      if (activeCategory === 'promos' && !(p.promoPrice && p.promoPrice < p.price)) return false;

      if (selectedSize !== 'ALL' && !p.sizes.includes(selectedSize)) return false;
      if (selectedTeam !== 'ALL' && p.teamOrCollection !== selectedTeam) return false;
      if (onlyInStock && p.stock <= 0) return false;
      const effectivePrice = p.promoPrice && p.promoPrice < p.price ? p.promoPrice : p.price;
      if (effectivePrice > maxPrice) return false;
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort(
        (a, b) => (a.promoPrice || a.price) - (b.promoPrice || b.price)
      );
    }
    if (sortBy === 'price-desc') {
      return [...list].sort(
        (a, b) => (b.promoPrice || b.price) - (a.promoPrice || a.price)
      );
    }
    return list;
  }, [products, activeCategory, selectedSize, selectedTeam, onlyInStock, maxPrice, sortBy]);

  const gridColsClass =
    columns === 4
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : columns === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  const resetFilters = () => {
    onCategoryChange('all');
    setSelectedSize('ALL');
    setSelectedTeam('ALL');
    setMaxPrice(200);
    setOnlyInStock(false);
    setSortBy('featured');
  };

  return (
    <div className="space-y-6">
      {/* Category Segmented Tabs + Filter Drawer Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          className="flex items-center gap-1 p-1 rounded-xl overflow-x-auto max-w-full"
          style={{ backgroundColor: 'var(--mt-surface-alt)' }}
        >
          {CATEGORY_TABS.map((tab) => {
            const active = activeCategory === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onCategoryChange(tab.key)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-all ${
                  active ? 'shadow-xs' : 'opacity-70 hover:opacity-100'
                }`}
                style={
                  active
                    ? { backgroundColor: 'var(--mt-surface)', color: 'var(--mt-text)' }
                    : undefined
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0"
            style={{
              borderColor: 'var(--mt-border)',
              backgroundColor: showFilters ? 'var(--mt-surface-alt)' : 'transparent',
            }}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filtres</span>
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc')}
            className="px-3 py-2 text-xs font-medium rounded-lg border bg-transparent"
            style={{ borderColor: 'var(--mt-border)' }}
            aria-label="Trier les produits"
          >
            <option value="featured">Pertinence</option>
            <option value="price-asc">Prix croissant</option>
            <option value="price-desc">Prix décroissant</option>
          </select>
        </div>
      </div>

      {/* Expandable Filter Panel */}
      {showFilters && (
        <div
          className="p-5 rounded-xl border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-end"
          style={{
            backgroundColor: 'var(--mt-surface)',
            borderColor: 'var(--mt-border)',
          }}
        >
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--mt-muted)' }}>
              Club / Collection
            </label>
            <select
              value={selectedTeam}
              onChange={(e) => setSelectedTeam(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border bg-transparent"
              style={{ borderColor: 'var(--mt-border)' }}
            >
              {teams.map((t) => (
                <option key={t} value={t}>
                  {t === 'ALL' ? 'Toutes les collections' : t}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--mt-muted)' }}>
              Taille
            </label>
            <div className="flex flex-wrap gap-1.5">
              {['ALL', 'XS', 'S', 'M', 'L', 'XL', 'XXL'].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className="px-2.5 py-1.5 text-xs font-medium rounded border whitespace-nowrap"
                  style={
                    selectedSize === sz
                      ? {
                          backgroundColor: 'var(--mt-accent)',
                          color: 'var(--mt-accent-text)',
                          borderColor: 'var(--mt-accent)',
                        }
                      : { borderColor: 'var(--mt-border)' }
                  }
                >
                  {sz === 'ALL' ? 'Toutes' : sz}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span style={{ color: 'var(--mt-muted)' }}>Prix max</span>
              <span className="font-semibold tabular-nums">{maxPrice} €</span>
            </div>
            <input
              type="range"
              min={40}
              max={200}
              step={5}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={onlyInStock}
                onChange={(e) => setOnlyInStock(e.target.checked)}
                className="w-4 h-4 accent-blue-600"
              />
              <span>En stock uniquement</span>
            </label>
            <button
              type="button"
              onClick={resetFilters}
              className="flex items-center gap-1 text-xs font-medium underline underline-offset-4"
              style={{ color: 'var(--mt-muted)' }}
            >
              <RotateCcw className="w-3 h-3" />
              <span>Réinitialiser</span>
            </button>
          </div>
        </div>
      )}

      {/* Results count */}
      <div className="text-xs tabular-nums" style={{ color: 'var(--mt-muted)' }}>
        {filteredProducts.length} {filteredProducts.length > 1 ? 'pièces affichées' : 'pièce affichée'}
      </div>

      {/* Grid or Empty State */}
      {filteredProducts.length > 0 ? (
        <div className={`grid ${gridColsClass} gap-6`}>
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              hoverZoom={hoverZoom}
              onSelect={onSelectProduct}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      ) : (
        <div
          className="py-14 px-6 rounded-xl border text-center space-y-3"
          style={{
            backgroundColor: 'var(--mt-surface)',
            borderColor: 'var(--mt-border)',
          }}
        >
          <p className="text-sm font-medium">Aucun article ne correspond à ces filtres.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 text-xs font-semibold rounded-lg"
            style={{
              backgroundColor: 'var(--mt-accent)',
              color: 'var(--mt-accent-text)',
            }}
          >
            Réinitialiser les filtres
          </button>
        </div>
      )}
    </div>
  );
};
