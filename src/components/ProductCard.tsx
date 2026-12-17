import React, { useState } from 'react';
import { Shirt } from 'lucide-react';
import type { Product } from '../types/store';
import { formatPriceEur, getCategoryLabel } from '../utils/imageCompress';

interface ProductCardProps {
  product: Product;
  hoverZoom?: boolean;
  onSelect: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  hoverZoom = true,
  onSelect,
  onQuickAdd,
}) => {
  const [imgError, setImgError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const primaryImage = product.views?.front || product.images[0];
  const secondaryImage = product.images[1] || product.views?.detail || primaryImage;
  const displayImage = isHovered && secondaryImage !== primaryImage ? secondaryImage : primaryImage;

  const hasPromo = Boolean(product.promoPrice && product.promoPrice < product.price);
  const discountPercent = hasPromo && product.promoPrice
    ? Math.round(((product.price - product.promoPrice) / product.price) * 100)
    : 0;

  return (
    <article
      className="group flex flex-col mt-card-hover rounded-xl overflow-hidden border transition-colors"
      style={{
        backgroundColor: 'var(--mt-surface)',
        borderColor: 'var(--mt-border)',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(product)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(product);
          }
        }}
        className="relative aspect-[4/3] w-full overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{ backgroundColor: 'var(--mt-surface-alt)' }}
      >
        {!imgError && displayImage ? (
          <img
            src={displayImage}
            alt={product.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={`w-full h-full object-cover transition-transform duration-300 ease-out ${
              hoverZoom ? 'group-hover:scale-[1.03]' : ''
            }`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-2">
            <Shirt className="w-8 h-8 opacity-40" />
            <span className="text-xs font-medium opacity-70">{product.name}</span>
          </div>
        )}

        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
          <span
            className="text-[11px] font-medium px-2.5 py-1 rounded backdrop-blur-md"
            style={{
              backgroundColor: 'rgba(17, 17, 19, 0.78)',
              color: '#ffffff',
            }}
          >
            Voir la fiche
          </span>
          {product.stock > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickAdd(product);
              }}
              className="text-[11px] font-semibold px-3 py-1 rounded whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--mt-accent)',
                color: 'var(--mt-accent-text)',
              }}
            >
              Ajout rapide
            </button>
          )}
        </div>
      </div>

      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div className="space-y-1.5">
          <div
            className="flex items-center gap-1.5 text-xs tracking-wide"
            style={{ color: 'var(--mt-muted)' }}
          >
            <span className="truncate">{getCategoryLabel(product.category)}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{product.teamOrCollection}</span>
            {hasPromo && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold tabular-nums" style={{ color: 'var(--mt-accent)' }}>
                  -{discountPercent}%
                </span>
              </>
            )}
          </div>

          <h3
            onClick={() => onSelect(product)}
            className="text-[15px] font-semibold leading-snug cursor-pointer hover:underline underline-offset-4 line-clamp-2"
            style={{ color: 'var(--mt-text)' }}
          >
            {product.name}
          </h3>
        </div>

        <div className="flex items-baseline justify-between gap-2 pt-1 border-t" style={{ borderColor: 'var(--mt-border)' }}>
          <div className="flex items-baseline gap-2 tabular-nums">
            {hasPromo && product.promoPrice ? (
              <>
                <span className="text-[15px] font-semibold" style={{ color: 'var(--mt-accent)' }}>
                  {formatPriceEur(product.promoPrice)}
                </span>
                <span className="text-xs line-through" style={{ color: 'var(--mt-muted)' }}>
                  {formatPriceEur(product.price)}
                </span>
              </>
            ) : (
              <span className="text-[15px] font-semibold" style={{ color: 'var(--mt-text)' }}>
                {formatPriceEur(product.price)}
              </span>
            )}
          </div>

          <span className="text-xs tabular-nums" style={{ color: 'var(--mt-muted)' }}>
            {product.stock > 0
              ? product.customizable
                ? 'Flocage dispo'
                : `${product.stock} en stock`
              : 'Rupture'}
          </span>
        </div>
      </div>
    </article>
  );
};
