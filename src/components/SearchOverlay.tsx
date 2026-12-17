import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { Product } from '../types/store';
import { formatPriceEur, getCategoryLabel } from '../utils/imageCompress';

interface SearchOverlayProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
}

export const SearchOverlay: React.FC<SearchOverlayProps> = ({
  open,
  products,
  onClose,
  onSelectProduct,
}) => {
  const [queryText, setQueryText] = useState('');

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.teamOrCollection.toLowerCase().includes(q) ||
        p.edition.toLowerCase().includes(q) ||
        getCategoryLabel(p.category).toLowerCase().includes(q)
    );
  }, [products, queryText]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 bg-black/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'var(--mt-surface)',
          borderColor: 'var(--mt-border)',
          color: 'var(--mt-text)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center gap-3 px-4 py-3.5 border-b"
          style={{ borderColor: 'var(--mt-border)' }}
        >
          <Search className="w-4 h-4 shrink-0 opacity-60" />
          <input
            type="text"
            autoFocus
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Rechercher un maillot, une sélection, un T-shirt..."
            className="flex-1 text-sm bg-transparent focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y" style={{ borderColor: 'var(--mt-border)' }}>
          {results.length === 0 ? (
            <div className="p-8 text-center text-xs" style={{ color: 'var(--mt-muted)' }}>
              Aucun article trouvé pour « {queryText} ».
            </div>
          ) : (
            results.map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => {
                  onSelectProduct(product);
                  onClose();
                }}
                className="w-full flex items-center gap-4 px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              >
                <img
                  src={product.views?.front || product.images[0]}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="w-14 h-12 rounded-md object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate">{product.name}</div>
                  <div className="text-xs truncate" style={{ color: 'var(--mt-muted)' }}>
                    {getCategoryLabel(product.category)} · {product.teamOrCollection}
                  </div>
                </div>
                <div className="text-xs font-bold tabular-nums shrink-0">
                  {formatPriceEur(product.promoPrice || product.price)}
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
