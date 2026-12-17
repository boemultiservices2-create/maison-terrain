import React, { useState } from 'react';
import { ArrowRight, Check, EyeOff, GripVertical, Settings2 } from 'lucide-react';
import { STUDIO_MEDIA_LIBRARY } from '../data/defaultData';
import type {
  CategoryFilter,
  Product,
  StorefrontConfig,
  StoreSection,
  ViewportDevice,
} from '../types/store';
import { CatalogSection } from './CatalogSection';
import { ProductCard } from './ProductCard';

interface StoreSectionsProps {
  config: StorefrontConfig;
  products: Product[];
  device: ViewportDevice;
  activeCategory: CategoryFilter;
  onCategoryChange: (cat: CategoryFilter) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onSubscribeNewsletter: (email: string) => Promise<{ syncedToCloud: boolean }>;
  // Visual editor props
  isEditorMode?: boolean;
  selectedSectionId?: string | null;
  onSelectSection?: (sectionId: string) => void;
  onToggleSectionVisibility?: (sectionId: string) => void;
  onReorderSections?: (fromIndex: number, toIndex: number) => void;
}

const CATEGORY_CARDS: {
  key: CategoryFilter;
  title: string;
  subtitle: string;
  image: string;
}[] = [
  {
    key: 'clubs',
    title: 'Maillots de clubs',
    subtitle: 'Écussons tissés & coupes match',
    image: STUDIO_MEDIA_LIBRARY[2].url,
  },
  {
    key: 'nationals',
    title: 'Maillots nationaux',
    subtitle: 'Sélections & grands tournois',
    image: STUDIO_MEDIA_LIBRARY[3].url,
  },
  {
    key: 'tshirts',
    title: 'T-shirts',
    subtitle: 'Coton peigné lourd 300gsm',
    image: STUDIO_MEDIA_LIBRARY[4].url,
  },
  {
    key: 'streetwear',
    title: 'Streetwear',
    subtitle: 'Silhouettes urbaines & capsules',
    image: STUDIO_MEDIA_LIBRARY[1].url,
  },
  {
    key: 'new',
    title: 'Nouveautés',
    subtitle: 'Derniers drops de la saison',
    image: STUDIO_MEDIA_LIBRARY[5].url,
  },
];

export const StoreSections: React.FC<StoreSectionsProps> = ({
  config,
  products,
  device,
  activeCategory,
  onCategoryChange,
  onSelectProduct,
  onQuickAdd,
  onSubscribeNewsletter,
  isEditorMode = false,
  selectedSectionId = null,
  onSelectSection,
  onToggleSectionVisibility,
  onReorderSections,
}) => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'loading' | 'done'>('idle');
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterStatus('loading');
    await onSubscribeNewsletter(newsletterEmail.trim());
    setNewsletterStatus('done');
    setNewsletterEmail('');
  };

  const getGridClass = (cols: 2 | 3 | 4) => {
    if (device === 'mobile') {
      return cols === 2 ? 'grid-cols-2' : 'grid-cols-1';
    }
    if (cols === 4) return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
    if (cols === 2) return 'grid-cols-1 sm:grid-cols-2';
    return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
  };

  const getTitleSizeClass = (scale: 'sm' | 'md' | 'lg', isHero: boolean) => {
    if (isHero) {
      if (device === 'mobile') return 'text-3xl leading-tight';
      if (scale === 'sm') return 'text-3xl md:text-4xl leading-tight';
      if (scale === 'lg') return 'text-4xl md:text-6xl leading-[1.06]';
      return 'text-4xl md:text-5xl leading-[1.08]';
    }
    if (device === 'mobile') return 'text-2xl leading-snug';
    if (scale === 'sm') return 'text-xl md:text-2xl';
    if (scale === 'lg') return 'text-3xl md:text-4xl';
    return 'text-2xl md:text-3xl';
  };

  const scrollToCatalogAndFilter = (cat?: CategoryFilter) => {
    if (cat) onCategoryChange(cat);
    const el = document.getElementById('store-section-catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderSectionContent = (section: StoreSection) => {
    const devSettings = device === 'mobile' ? section.mobile : section.desktop;
    const alignClass = devSettings.alignment === 'center' ? 'text-center items-center mx-auto' : 'text-left items-start';

    switch (section.type) {
      case 'hero':
      case 'customBanner': {
        const minHeightClass =
          devSettings.height === 'immersive'
            ? device === 'mobile'
              ? 'min-h-[440px]'
              : 'min-h-[600px]'
            : devSettings.height === 'compact'
            ? 'min-h-[340px]'
            : 'min-h-[480px]';

        const overlayAlpha = (section.overlayOpacity ?? 50) / 100;

        return (
          <section className={`relative w-full ${minHeightClass} flex items-end overflow-hidden`}>
            {section.mediaType === 'video' && section.mediaUrl ? (
              <video
                src={section.mediaUrl}
                autoPlay
                loop
                muted
                playsInline
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <img
                src={section.mediaUrl || STUDIO_MEDIA_LIBRARY[0].url}
                alt={section.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
            )}

            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(to top, rgba(12,12,14,${Math.min(0.92, overlayAlpha + 0.3)}) 0%, rgba(12,12,14,${overlayAlpha}) 50%, rgba(12,12,14,0.22) 100%)`,
              }}
            />

            <div className="relative z-10 w-full max-w-[1280px] mx-auto px-5 sm:px-8 py-12 md:py-16">
              <div className={`max-w-2xl flex flex-col gap-4 text-white ${alignClass}`}>
                {section.eyebrow && (
                  <span className="text-xs font-semibold tracking-[0.14em] uppercase text-white/80">
                    {section.eyebrow}
                  </span>
                )}
                <h1
                  className={`font-display font-bold tracking-tight text-balance ${getTitleSizeClass(
                    devSettings.titleScale,
                    true
                  )}`}
                >
                  {section.title}
                </h1>
                {section.subtitle && (
                  <p className="text-sm md:text-base text-white/85 leading-relaxed max-w-xl">
                    {section.subtitle}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {section.ctaLabel && (
                    <button
                      type="button"
                      onClick={() => scrollToCatalogAndFilter(section.ctaTargetCategory || 'all')}
                      className="px-6 py-3 rounded-lg text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
                      style={{
                        backgroundColor: 'var(--mt-accent)',
                        color: 'var(--mt-accent-text)',
                      }}
                    >
                      <span>{section.ctaLabel}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                  {section.secondaryCtaLabel && (
                    <button
                      type="button"
                      onClick={() => scrollToCatalogAndFilter('new')}
                      className="px-5 py-3 rounded-lg text-sm font-semibold border border-white/35 bg-black/25 backdrop-blur-xs text-white hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
                    >
                      {section.secondaryCtaLabel}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        );
      }

      case 'categories': {
        return (
          <section className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 md:py-16 space-y-8">
            <div className={`flex flex-col gap-2 ${alignClass}`}>
              {section.eyebrow && (
                <span className="text-xs font-medium tracking-wider uppercase" style={{ color: 'var(--mt-muted)' }}>
                  {section.eyebrow}
                </span>
              )}
              <h2 className={`font-display font-bold tracking-tight text-balance ${getTitleSizeClass(devSettings.titleScale, false)}`}>
                {section.title}
              </h2>
              {section.subtitle && (
                <p className="text-sm max-w-xl" style={{ color: 'var(--mt-muted)' }}>
                  {section.subtitle}
                </p>
              )}
            </div>

            <div className={`grid gap-4 ${device === 'mobile' ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-5'}`}>
              {CATEGORY_CARDS.map((card) => (
                <button
                  key={card.key}
                  type="button"
                  onClick={() => scrollToCatalogAndFilter(card.key)}
                  className="group relative aspect-[4/5] rounded-xl overflow-hidden text-left border transition-all mt-card-hover"
                  style={{ borderColor: 'var(--mt-border)' }}
                >
                  <img
                    src={card.image}
                    alt={card.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4 text-white space-y-0.5">
                    <div className="font-display text-sm sm:text-base font-bold leading-snug">
                      {card.title}
                    </div>
                    <div className="text-[11px] text-white/75 line-clamp-1">{card.subtitle}</div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        );
      }

      case 'bestSellers': {
        const selected = products.filter((p) => config.bestSellerIds?.includes(p.id));
        const items = selected.length > 0 ? selected : products.filter((p) => p.isBestSeller).slice(0, 3);

        return (
          <section className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 md:py-16 space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className={`flex flex-col gap-1.5 ${alignClass}`}>
                {section.eyebrow && (
                  <span className="text-xs font-medium tracking-wider uppercase" style={{ color: 'var(--mt-muted)' }}>
                    {section.eyebrow}
                  </span>
                )}
                <h2 className={`font-display font-bold tracking-tight ${getTitleSizeClass(devSettings.titleScale, false)}`}>
                  {section.title}
                </h2>
                {section.subtitle && (
                  <p className="text-sm max-w-xl" style={{ color: 'var(--mt-muted)' }}>
                    {section.subtitle}
                  </p>
                )}
              </div>

              {section.ctaLabel && (
                <button
                  type="button"
                  onClick={() => scrollToCatalogAndFilter(section.ctaTargetCategory || 'all')}
                  className="text-xs font-semibold inline-flex items-center gap-1.5 underline underline-offset-4 whitespace-nowrap shrink-0"
                  style={{ color: 'var(--mt-accent)' }}
                >
                  <span>{section.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className={`grid gap-6 ${getGridClass(devSettings.columns)}`}>
              {items.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  hoverZoom={config.animations.hoverZoom}
                  onSelect={onSelectProduct}
                  onQuickAdd={onQuickAdd}
                />
              ))}
            </div>
          </section>
        );
      }

      case 'latestCollections': {
        const selected = products.filter((p) => config.latestCollectionIds?.includes(p.id));
        const items = selected.length > 0 ? selected : products.filter((p) => p.isNew).slice(0, 3);

        return (
          <section className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 md:py-16 space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className={`flex flex-col gap-1.5 ${alignClass}`}>
                {section.eyebrow && (
                  <span className="text-xs font-medium tracking-wider uppercase" style={{ color: 'var(--mt-muted)' }}>
                    {section.eyebrow}
                  </span>
                )}
                <h2 className={`font-display font-bold tracking-tight ${getTitleSizeClass(devSettings.titleScale, false)}`}>
                  {section.title}
                </h2>
                {section.subtitle && (
                  <p className="text-sm max-w-xl" style={{ color: 'var(--mt-muted)' }}>
                    {section.subtitle}
                  </p>
                )}
              </div>

              {section.ctaLabel && (
                <button
                  type="button"
                  onClick={() => scrollToCatalogAndFilter(section.ctaTargetCategory || 'new')}
                  className="text-xs font-semibold inline-flex items-center gap-1.5 underline underline-offset-4 whitespace-nowrap shrink-0"
                  style={{ color: 'var(--mt-accent)' }}
                >
                  <span>{section.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className={`grid gap-6 ${getGridClass(devSettings.columns)}`}>
              {items.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  hoverZoom={config.animations.hoverZoom}
                  onSelect={onSelectProduct}
                  onQuickAdd={onQuickAdd}
                />
              ))}
            </div>
          </section>
        );
      }

      case 'campaign': {
        const minH =
          devSettings.height === 'immersive'
            ? device === 'mobile'
              ? 'min-h-[380px]'
              : 'min-h-[520px]'
            : 'min-h-[400px]';
        const overlayAlpha = (section.overlayOpacity ?? 48) / 100;

        return (
          <section className={`relative w-full ${minH} flex items-center overflow-hidden my-4`}>
            {section.mediaType === 'video' && section.mediaUrl ? (
              <video
                src={section.mediaUrl}
                autoPlay
                loop
                muted
                playsInline
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <img
                src={section.mediaUrl || STUDIO_MEDIA_LIBRARY[1].url}
                alt={section.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(to right, rgba(12,12,14,${Math.min(0.9, overlayAlpha + 0.3)}) 0%, rgba(12,12,14,${overlayAlpha}) 60%, rgba(12,12,14,0.2) 100%)`,
              }}
            />

            <div className="relative z-10 w-full max-w-[1280px] mx-auto px-5 sm:px-8 py-14">
              <div className={`max-w-xl flex flex-col gap-3.5 text-white ${alignClass}`}>
                {section.eyebrow && (
                  <span className="text-xs font-semibold tracking-[0.14em] uppercase text-white/80">
                    {section.eyebrow}
                  </span>
                )}
                <h2 className={`font-display font-bold tracking-tight text-balance ${getTitleSizeClass(devSettings.titleScale, false)}`}>
                  {section.title}
                </h2>
                {section.subtitle && (
                  <p className="text-sm md:text-base text-white/85 leading-relaxed">
                    {section.subtitle}
                  </p>
                )}
                {section.ctaLabel && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => scrollToCatalogAndFilter(section.ctaTargetCategory || 'streetwear')}
                      className="px-5 py-2.5 rounded-lg text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
                      style={{
                        backgroundColor: 'var(--mt-accent)',
                        color: 'var(--mt-accent-text)',
                      }}
                    >
                      <span>{section.ctaLabel}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      }

      case 'catalog': {
        return (
          <section
            id="store-section-catalog"
            className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 md:py-16 space-y-8"
          >
            <div className={`flex flex-col gap-1.5 ${alignClass}`}>
              {section.eyebrow && (
                <span className="text-xs font-medium tracking-wider uppercase" style={{ color: 'var(--mt-muted)' }}>
                  {section.eyebrow}
                </span>
              )}
              <h2 className={`font-display font-bold tracking-tight ${getTitleSizeClass(devSettings.titleScale, false)}`}>
                {section.title}
              </h2>
              {section.subtitle && (
                <p className="text-sm max-w-xl" style={{ color: 'var(--mt-muted)' }}>
                  {section.subtitle}
                </p>
              )}
            </div>

            <CatalogSection
              products={products}
              activeCategory={activeCategory}
              onCategoryChange={onCategoryChange}
              columns={device === 'mobile' ? 2 : devSettings.columns}
              hoverZoom={config.animations.hoverZoom}
              onSelectProduct={onSelectProduct}
              onQuickAdd={onQuickAdd}
            />
          </section>
        );
      }

      case 'promotions': {
        const promoProducts = products.filter((p) => p.promoPrice && p.promoPrice < p.price);
        return (
          <section
            className="py-12 md:py-16 border-y"
            style={{
              backgroundColor: 'var(--mt-surface-alt)',
              borderColor: 'var(--mt-border)',
            }}
          >
            <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className={`flex flex-col gap-1.5 ${alignClass}`}>
                  {section.eyebrow && (
                    <span className="text-xs font-medium tracking-wider uppercase" style={{ color: 'var(--mt-accent)' }}>
                      {section.eyebrow}
                    </span>
                  )}
                  <h2 className={`font-display font-bold tracking-tight ${getTitleSizeClass(devSettings.titleScale, false)}`}>
                    {section.title}
                  </h2>
                  {section.subtitle && (
                    <p className="text-sm max-w-xl" style={{ color: 'var(--mt-muted)' }}>
                      {section.subtitle}
                    </p>
                  )}
                </div>

                {section.ctaLabel && (
                  <button
                    type="button"
                    onClick={() => scrollToCatalogAndFilter('promos')}
                    className="text-xs font-semibold inline-flex items-center gap-1.5 underline underline-offset-4 whitespace-nowrap"
                    style={{ color: 'var(--mt-accent)' }}
                  >
                    <span>{section.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className={`grid gap-6 ${getGridClass(devSettings.columns)}`}>
                {promoProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    hoverZoom={config.animations.hoverZoom}
                    onSelect={onSelectProduct}
                    onQuickAdd={onQuickAdd}
                  />
                ))}
              </div>
            </div>
          </section>
        );
      }

      case 'newsletterFooter': {
        return (
          <footer
            className="border-t pt-14 pb-10"
            style={{
              backgroundColor: 'var(--mt-surface)',
              borderColor: 'var(--mt-border)',
            }}
          >
            <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-12">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
                <div className="md:col-span-6 space-y-3">
                  {section.eyebrow && (
                    <span className="text-xs font-medium tracking-wider uppercase" style={{ color: 'var(--mt-muted)' }}>
                      {section.eyebrow}
                    </span>
                  )}
                  <h2 className="font-display text-2xl font-bold tracking-tight">
                    {section.title}
                  </h2>
                  {section.subtitle && (
                    <p className="text-sm max-w-md" style={{ color: 'var(--mt-muted)' }}>
                      {section.subtitle}
                    </p>
                  )}

                  {newsletterStatus === 'done' ? (
                    <div
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold border"
                      style={{
                        borderColor: 'var(--mt-border)',
                        backgroundColor: 'var(--mt-surface-alt)',
                      }}
                    >
                      <Check className="w-4 h-4" style={{ color: 'var(--mt-accent)' }} />
                      <span>Inscription confirmée. Bienvenue au vestiaire.</span>
                    </div>
                  ) : (
                    <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-2.5 max-w-md pt-1">
                      <input
                        type="email"
                        required
                        value={newsletterEmail}
                        onChange={(e) => setNewsletterEmail(e.target.value)}
                        placeholder="votre@email.com"
                        className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border bg-transparent"
                        style={{ borderColor: 'var(--mt-border)' }}
                      />
                      <button
                        type="submit"
                        disabled={newsletterStatus === 'loading'}
                        className="px-5 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0"
                        style={{
                          backgroundColor: 'var(--mt-accent)',
                          color: 'var(--mt-accent-text)',
                        }}
                      >
                        {section.ctaLabel || 'S’inscrire'}
                      </button>
                    </form>
                  )}
                </div>

                <div className="md:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-6 text-xs">
                  <div className="space-y-2.5">
                    <div className="font-semibold uppercase tracking-wider" style={{ color: 'var(--mt-muted)' }}>
                      Collections
                    </div>
                    <ul className="space-y-2">
                      <li>
                        <button type="button" onClick={() => scrollToCatalogAndFilter('clubs')} className="hover:underline">
                          Maillots de clubs
                        </button>
                      </li>
                      <li>
                        <button type="button" onClick={() => scrollToCatalogAndFilter('nationals')} className="hover:underline">
                          Maillots nationaux
                        </button>
                      </li>
                      <li>
                        <button type="button" onClick={() => scrollToCatalogAndFilter('tshirts')} className="hover:underline">
                          T-shirts Heavyweight
                        </button>
                      </li>
                      <li>
                        <button type="button" onClick={() => scrollToCatalogAndFilter('streetwear')} className="hover:underline">
                          Capsules Streetwear
                        </button>
                      </li>
                    </ul>
                  </div>

                  <div className="space-y-2.5">
                    <div className="font-semibold uppercase tracking-wider" style={{ color: 'var(--mt-muted)' }}>
                      Atelier
                    </div>
                    <ul className="space-y-2" style={{ color: 'var(--mt-muted)' }}>
                      <li>Flocage officiel sur mesure</li>
                      <li>Expédition Europe 24/48h</li>
                      <li>Retours sous 30 jours</li>
                      <li>Paiement sécurisé</li>
                    </ul>
                  </div>

                  <div className="space-y-2.5">
                    <div className="font-semibold uppercase tracking-wider" style={{ color: 'var(--mt-muted)' }}>
                      Maison
                    </div>
                    <ul className="space-y-2" style={{ color: 'var(--mt-muted)' }}>
                      <li>Paris · Milan · Londres</li>
                      <li>contact@maisonterrain.fr</li>
                      <li>Code privilège : TERRAIN15</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div
                className="pt-6 border-t flex flex-wrap items-center justify-between gap-4 text-xs"
                style={{ borderColor: 'var(--mt-border)', color: 'var(--mt-muted)' }}
              >
                <span>© {new Date().getFullYear()} {config.brandName}. Tous droits réservés.</span>
                <span>Maillots authentiques &amp; vestiaire urbain</span>
              </div>
            </div>
          </footer>
        );
      }

      default:
        return null;
    }
  };

  return (
    <main className="w-full">
      {config.sections.map((section, idx) => {
        const devVisible = device === 'mobile' ? section.mobile.visible : section.desktop.visible;
        const isVisible = section.visible && devVisible;

        if (!isVisible && !isEditorMode) return null;

        const isSelected = isEditorMode && selectedSectionId === section.id;

        if (!isEditorMode) {
          return (
            <div key={section.id} className={config.animations.smoothReveal ? 'mt-anim-enter' : ''}>
              {renderSectionContent(section)}
            </div>
          );
        }

        // Editor Mode: Wrap with direct click selection, drag-and-drop, and hidden state indicator
        return (
          <div
            key={section.id}
            draggable
            onDragStart={() => setDraggedIdx(idx)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (draggedIdx !== null && draggedIdx !== idx && onReorderSections) {
                onReorderSections(draggedIdx, idx);
              }
              setDraggedIdx(null);
            }}
            onClick={(e) => {
              e.stopPropagation();
              onSelectSection?.(section.id);
            }}
            className={`relative group cursor-pointer transition-all ${
              isSelected
                ? 'ring-2 ring-blue-600 ring-inset'
                : 'hover:ring-2 hover:ring-blue-400/60 hover:ring-inset'
            } ${!isVisible ? 'opacity-40 grayscale' : ''}`}
          >
            {/* Floating Editor Section Controls */}
            <div
              className={`absolute top-2.5 right-3 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold shadow-md transition-opacity ${
                isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              }`}
              style={{
                backgroundColor: isSelected ? '#2563eb' : 'rgba(24,24,27,0.88)',
                color: '#ffffff',
              }}
            >
              <GripVertical className="w-3.5 h-3.5 cursor-grab" />
              <span>{section.label}</span>
              {!isVisible && <EyeOff className="w-3 h-3 ml-1" />}
              {onToggleSectionVisibility && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleSectionVisibility(section.id);
                  }}
                  title={section.visible ? 'Masquer la section' : 'Afficher la section'}
                  className="ml-1 px-1.5 py-0.5 rounded bg-white/15 hover:bg-white/25"
                >
                  {section.visible ? 'Masquer' : 'Afficher'}
                </button>
              )}
              <Settings2 className="w-3 h-3 ml-0.5" />
            </div>

            {renderSectionContent(section)}
          </div>
        );
      })}
    </main>
  );
};
