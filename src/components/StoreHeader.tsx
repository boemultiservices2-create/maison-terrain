import React, { useState } from 'react';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import type { CategoryFilter, ViewportDevice } from '../types/store';

interface StoreHeaderProps {
  brandName: string;
  logoUrl?: string;
  cartCount: number;
  isEditorMode?: boolean;
  previewDevice?: ViewportDevice;
  onNavigateCategory: (cat: CategoryFilter) => void;
  onOpenSearch: () => void;
  onOpenAccount: () => void;
  onOpenCart: () => void;
  onSelectHeaderInEditor?: () => void;
}

const NAV_ITEMS: { label: string; category: CategoryFilter }[] = [
  { label: 'Clubs', category: 'clubs' },
  { label: 'Sélections', category: 'nationals' },
  { label: 'T-shirts', category: 'tshirts' },
  { label: 'Streetwear', category: 'streetwear' },
  { label: 'Promotions', category: 'promos' },
];

export const StoreHeader: React.FC<StoreHeaderProps> = ({
  brandName,
  logoUrl,
  cartCount,
  isEditorMode = false,
  previewDevice = 'desktop',
  onNavigateCategory,
  onOpenSearch,
  onOpenAccount,
  onOpenCart,
  onSelectHeaderInEditor,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isSimulatedMobile = previewDevice === 'mobile';

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md transition-colors"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--mt-bg) 90%, transparent)',
        borderColor: 'var(--mt-border)',
        color: 'var(--mt-text)',
      }}
      onClick={(e) => {
        if (isEditorMode && onSelectHeaderInEditor) {
          e.stopPropagation();
          onSelectHeaderInEditor();
        }
      }}
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark or Custom Logo */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            if (isEditorMode && onSelectHeaderInEditor) {
              onSelectHeaderInEditor();
            } else {
              onNavigateCategory('all');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2"
        >
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={brandName}
              referrerPolicy="no-referrer"
              className="h-7 w-auto max-w-[140px] object-contain"
            />
          ) : null}
          <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
            {brandName}
          </span>
        </a>

        {/* Zone 2: 5 Single-Line Navigation Links */}
        {!isSimulatedMobile && (
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.category}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigateCategory(item.category);
                }}
                className="whitespace-nowrap shrink-0 opacity-80 hover:opacity-100 hover:underline underline-offset-4 transition-opacity"
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}

        {/* Zone 3: Search, Account & Cart Action Cluster */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenSearch();
            }}
            aria-label="Rechercher un produit"
            className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenAccount();
            }}
            aria-label="Compte client et espace propriétaire"
            className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <User className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenCart();
            }}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--mt-accent)',
              color: 'var(--mt-accent-text)',
            }}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Panier</span>
            <span className="tabular-nums">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMobileMenuOpen((v) => !v);
            }}
            aria-label="Menu mobile"
            className={`${isSimulatedMobile ? 'inline-flex' : 'md:hidden inline-flex'} p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10`}
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Nav */}
      {mobileMenuOpen && (
        <div
          className={`${isSimulatedMobile ? 'block' : 'md:hidden'} border-t px-4 py-3 space-y-1`}
          style={{
            backgroundColor: 'var(--mt-surface)',
            borderColor: 'var(--mt-border)',
          }}
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item.category}
              type="button"
              onClick={() => {
                onNavigateCategory(item.category);
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
};
