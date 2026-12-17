import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Paintbrush } from 'lucide-react';
import { AccountModal } from './components/AccountModal';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProductDetailModal } from './components/ProductDetailModal';
import { ProductManagerModal } from './components/ProductManagerModal';
import { SearchOverlay } from './components/SearchOverlay';
import { StoreHeader } from './components/StoreHeader';
import { StoreSections } from './components/StoreSections';
import { VisualEditor } from './components/VisualEditor';
import { DEFAULT_PRODUCTS, DEFAULT_STOREFRONT_CONFIG } from './data/defaultData';
import {
  auth,
  deleteProductInDb,
  fetchDraftStorefront,
  fetchProducts,
  fetchPublishedStorefront,
  isUserAdmin,
  publishStorefront,
  saveDraftStorefront,
  seedCatalogToFirestore,
  subscribeNewsletterInDb,
  upsertProductInDb,
} from './lib/firebase';
import type {
  CartItem,
  CategoryFilter,
  Order,
  Product,
  StorefrontConfig,
} from './types/store';

function AppContent() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [publishedConfig, setPublishedConfig] = useState<StorefrontConfig>(DEFAULT_STOREFRONT_CONFIG);
  const [draftConfig, setDraftConfig] = useState<StorefrontConfig>(DEFAULT_STOREFRONT_CONFIG);
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);

  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isProductManagerOpen, setIsProductManagerOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('mt_cart_v1');
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [localOrders, setLocalOrders] = useState<Order[]>([]);
  const [viewportDevice, setViewportDevice] = useState<'desktop' | 'mobile'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'mobile' : 'desktop'
  );

  // Track responsive window size for public storefront
  useEffect(() => {
    const onResize = () => {
      setViewportDevice(window.innerWidth < 768 ? 'mobile' : 'desktop');
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Load initial published storefront + products
  useEffect(() => {
    let active = true;
    (async () => {
      const [pub, prods] = await Promise.all([fetchPublishedStorefront(), fetchProducts()]);
      if (!active) return;
      setPublishedConfig(pub);
      setDraftConfig(pub);
      setProducts(prods);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Auth listener + admin draft hydration
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (isUserAdmin(user)) {
        const draft = await fetchDraftStorefront();
        if (draft) {
          setDraftConfig(draft);
        }
        // Seed initial products to Firestore if none exist remotely yet
        await seedCatalogToFirestore(products);
      }
    });
    return unsub;
  }, []);

  // Persist cart locally
  useEffect(() => {
    try {
      localStorage.setItem('mt_cart_v1', JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  // Apply active published theme CSS variables to document root
  const activePublicVars = useMemo(() => {
    const animDuration =
      publishedConfig.animations.intensity === 'none'
        ? '0ms'
        : publishedConfig.animations.intensity === 'subtle'
        ? '200ms'
        : publishedConfig.animations.intensity === 'dynamic'
        ? '340ms'
        : '480ms';

    return {
      '--mt-bg': publishedConfig.theme.backgroundColor,
      '--mt-surface': publishedConfig.theme.surfaceColor,
      '--mt-surface-alt': publishedConfig.theme.surfaceAltColor,
      '--mt-text': publishedConfig.theme.textColor,
      '--mt-muted': publishedConfig.theme.mutedColor,
      '--mt-border':
        publishedConfig.theme.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(17,17,19,0.09)',
      '--mt-accent': publishedConfig.theme.accentColor,
      '--mt-accent-text': publishedConfig.theme.accentTextColor,
      '--mt-font-display': `'${publishedConfig.typography.displayFont}', sans-serif`,
      '--mt-font-body': `'${publishedConfig.typography.bodyFont}', sans-serif`,
      '--mt-anim-duration': animDuration,
      '--mt-anim-lift':
        publishedConfig.animations.intensity === 'none'
          ? '0px'
          : publishedConfig.animations.intensity === 'immersive'
          ? '-5px'
          : '-2px',
    } as React.CSSProperties;
  }, [publishedConfig]);

  useEffect(() => {
    if (publishedConfig.theme.mode === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [publishedConfig.theme.mode]);

  const handleAddToCart = (item: CartItem, openCheckoutAfter: boolean) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.cartItemId === item.cartItemId);
      if (existing) {
        return prev.map((i) =>
          i.cartItemId === item.cartItemId ? { ...i, quantity: i.quantity + item.quantity } : i
        );
      }
      return [...prev, item];
    });
    if (openCheckoutAfter) {
      setIsCartOpen(true);
    } else {
      setIsCartOpen(true);
    }
  };

  const handleQuickAdd = (product: Product) => {
    const basePrice =
      product.promoPrice && product.promoPrice < product.price
        ? product.promoPrice
        : product.price;
    const defaultSize = product.sizes[1] || product.sizes[0] || 'M';
    const defaultColor = product.colors[0] || { name: 'Standard', hex: '#18181b' };
    handleAddToCart(
      {
        cartItemId: `${product.id}_${defaultSize}_${defaultColor.name}__`,
        productId: product.id,
        name: product.name,
        image: product.views?.front || product.images[0],
        category: product.category,
        unitPrice: basePrice,
        size: defaultSize,
        color: defaultColor,
        quantity: 1,
        customizationFee: 0,
      },
      false
    );
  };

  const handleNavigateCategory = (cat: CategoryFilter) => {
    setActiveCategory(cat);
    const el = document.getElementById('store-section-catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSaveProduct = async (product: Product, isNew: boolean) => {
    await upsertProductInDb(product, isNew);
    setProducts((prev) =>
      isNew
        ? [product, ...prev.filter((p) => p.id !== product.id)]
        : prev.map((p) => (p.id === product.id ? product : p))
    );
  };

  const handleDeleteProduct = async (productId: string) => {
    await deleteProductInDb(productId);
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div
      id="top"
      style={{
        ...activePublicVars,
        backgroundColor: 'var(--mt-bg)',
        color: 'var(--mt-text)',
        fontFamily: 'var(--mt-font-body)',
      }}
      className="min-h-screen flex flex-col"
    >
      {/* Public Storefront */}
      <StoreHeader
        brandName={publishedConfig.brandName}
        logoUrl={publishedConfig.logoUrl}
        cartCount={cartCount}
        onNavigateCategory={handleNavigateCategory}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenAccount={() => setIsAccountOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <StoreSections
        config={publishedConfig}
        products={products}
        device={viewportDevice}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        onSelectProduct={setSelectedProduct}
        onQuickAdd={handleQuickAdd}
        onSubscribeNewsletter={subscribeNewsletterInDb}
      />

      {/* Owner Floating Studio Dock */}
      {!isEditorOpen && (
        <button
          type="button"
          onClick={() => setIsEditorOpen(true)}
          className="fixed bottom-5 right-5 z-30 px-4 py-2.5 rounded-xl bg-zinc-900 text-white border border-zinc-700 shadow-xl text-xs font-semibold flex items-center gap-2 hover:bg-zinc-800 transition-transform hover:-translate-y-0.5 whitespace-nowrap"
        >
          <Paintbrush className="w-3.5 h-3.5" />
          <span>Éditeur Visuel</span>
        </button>
      )}

      {/* Visual Editor Workspace */}
      {isEditorOpen && (
        <VisualEditor
          draftConfig={draftConfig}
          publishedConfig={publishedConfig}
          products={products}
          currentUser={currentUser}
          onChangeDraft={setDraftConfig}
          onSaveDraft={() => saveDraftStorefront(draftConfig)}
          onPublish={async () => {
            const res = await publishStorefront(draftConfig);
            setPublishedConfig(structuredClone(draftConfig));
            return res;
          }}
          onOpenProductManager={() => setIsProductManagerOpen(true)}
          onExitEditor={() => setIsEditorOpen(false)}
        />
      )}

      {/* Modals & Drawers */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={isCartOpen}
        items={cart}
        currentUser={currentUser}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={(cartItemId, delta) => {
          setCart((prev) =>
            prev
              .map((i) =>
                i.cartItemId === cartItemId
                  ? { ...i, quantity: Math.max(0, i.quantity + delta) }
                  : i
              )
              .filter((i) => i.quantity > 0)
          );
        }}
        onRemoveItem={(cartItemId) =>
          setCart((prev) => prev.filter((i) => i.cartItemId !== cartItemId))
        }
        onClearCart={() => setCart([])}
        onOrderCreated={(order) => setLocalOrders((prev) => [order, ...prev])}
      />

      <AccountModal
        open={isAccountOpen}
        currentUser={currentUser}
        orders={localOrders}
        onClose={() => setIsAccountOpen(false)}
        onOpenVisualEditor={() => setIsEditorOpen(true)}
      />

      <SearchOverlay
        open={isSearchOpen}
        products={products}
        onClose={() => setIsSearchOpen(false)}
        onSelectProduct={setSelectedProduct}
      />

      <ProductManagerModal
        open={isProductManagerOpen}
        products={products}
        onClose={() => setIsProductManagerOpen(false)}
        onSaveProduct={handleSaveProduct}
        onDeleteProduct={handleDeleteProduct}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
