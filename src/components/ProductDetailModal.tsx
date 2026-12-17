import React, { useEffect, useState } from 'react';
import { Check, Ruler, ShieldCheck, ShoppingBag, X, ZoomIn } from 'lucide-react';
import { SIZE_GUIDE_DATA } from '../data/defaultData';
import type { CartItem, Product, ProductColor } from '../types/store';
import { formatPriceEur, getCategoryLabel } from '../utils/imageCompress';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (item: CartItem, openCheckoutAfter: boolean) => void;
}

type ViewAngle = 'front' | 'back' | 'detail';

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onAddToCart,
}) => {
  const [angle, setAngle] = useState<ViewAngle>('front');
  const [selectedGalleryIdx, setSelectedGalleryIdx] = useState<number | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<ProductColor | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [enableFlocage, setEnableFlocage] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customNumber, setCustomNumber] = useState('');
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (product) {
      setAngle('front');
      setSelectedGalleryIdx(null);
      setSelectedSize(product.sizes[1] || product.sizes[0] || 'M');
      setSelectedColor(product.colors[0] || { name: 'Standard', hex: '#18181b' });
      setQuantity(1);
      setEnableFlocage(false);
      setCustomName('');
      setCustomNumber('');
      setShowSizeGuide(false);
      setZoomed(false);
    }
  }, [product]);

  if (!product) return null;

  const angleImages: Record<ViewAngle, string> = {
    front: product.views?.front || product.images[0],
    back: product.views?.back || product.images[1] || product.images[0],
    detail: product.views?.detail || product.images[2] || product.images[0],
  };

  const activeImage =
    selectedGalleryIdx !== null
      ? product.images[selectedGalleryIdx] || angleImages[angle]
      : angleImages[angle];

  const basePrice =
    product.promoPrice && product.promoPrice < product.price
      ? product.promoPrice
      : product.price;

  const flocageApplied = product.customizable && enableFlocage && (customName.trim() !== '' || customNumber.trim() !== '');
  const appliedFee = flocageApplied ? product.customizationFee : 0;
  const totalUnit = basePrice + appliedFee;

  const sizeGuide = SIZE_GUIDE_DATA[product.sizeGuideType || 'jersey'];

  const handleConfirm = (openCheckout: boolean) => {
    if (product.stock <= 0) return;
    const colorChoice = selectedColor || product.colors[0] || { name: 'Standard', hex: '#18181b' };
    const cleanName = flocageApplied ? customName.trim().toUpperCase().slice(0, 14) : undefined;
    const cleanNumber = flocageApplied ? customNumber.trim().slice(0, 2) : undefined;

    onAddToCart(
      {
        cartItemId: `${product.id}_${selectedSize}_${colorChoice.name}_${cleanName || ''}_${cleanNumber || ''}`,
        productId: product.id,
        name: product.name,
        image: product.views?.front || product.images[0],
        category: product.category,
        unitPrice: basePrice,
        size: selectedSize,
        color: colorChoice,
        quantity,
        customName: cleanName,
        customNumber: cleanNumber,
        customizationFee: appliedFee,
      },
      openCheckout
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-black/65 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl rounded-2xl overflow-hidden border shadow-2xl my-auto max-h-[92vh] flex flex-col"
        style={{
          backgroundColor: 'var(--mt-surface)',
          borderColor: 'var(--mt-border)',
          color: 'var(--mt-text)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between px-6 py-4 border-b shrink-0"
          style={{ borderColor: 'var(--mt-border)' }}
        >
          <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--mt-muted)' }}>
            <span>{getCategoryLabel(product.category)}</span>
            <span aria-hidden="true">/</span>
            <span>{product.teamOrCollection}</span>
            <span aria-hidden="true">/</span>
            <span>{product.season}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fiche produit"
            className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Left Sticky Photography & Angle Views */}
          <div className="lg:col-span-7 p-6 space-y-4 border-b lg:border-b-0 lg:border-r" style={{ borderColor: 'var(--mt-border)' }}>
            <div className="flex items-center justify-between gap-2">
              <div
                className="inline-flex items-center gap-1 p-1 rounded-lg"
                style={{ backgroundColor: 'var(--mt-surface-alt)' }}
              >
                {(
                  [
                    { key: 'front', label: 'Vue Avant' },
                    { key: 'back', label: 'Vue Arrière' },
                    { key: 'detail', label: 'Détails' },
                  ] as { key: ViewAngle; label: string }[]
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setAngle(item.key);
                      setSelectedGalleryIdx(null);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-all ${
                      selectedGalleryIdx === null && angle === item.key
                        ? 'shadow-xs'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                    style={
                      selectedGalleryIdx === null && angle === item.key
                        ? { backgroundColor: 'var(--mt-surface)', color: 'var(--mt-text)' }
                        : undefined
                    }
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0"
                style={{ borderColor: 'var(--mt-border)' }}
              >
                <ZoomIn className="w-3.5 h-3.5" />
                <span>{zoomed ? 'Vue normale' : 'Agrandir'}</span>
              </button>
            </div>

            <div
              className="relative aspect-[4/3] w-full rounded-xl overflow-hidden"
              style={{ backgroundColor: 'var(--mt-surface-alt)' }}
            >
              <img
                src={activeImage}
                alt={`${product.name} — ${angle}`}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover transition-transform duration-300 ${
                  zoomed
                    ? 'scale-150'
                    : angle === 'detail' && selectedGalleryIdx === null
                    ? 'scale-125 object-center'
                    : angle === 'back' && selectedGalleryIdx === null
                    ? 'scale-105'
                    : 'scale-100'
                }`}
              />

              {/* Live Jersey Flocage Back Preview Overlay */}
              {product.customizable && enableFlocage && (angle === 'back' || customName || customNumber) && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/35">
                  <div className="text-center text-white drop-shadow-lg px-6 py-4 rounded-xl border border-white/25 bg-black/45 backdrop-blur-xs">
                    <div className="text-[11px] tracking-[0.2em] uppercase opacity-80 mb-1">
                      Aperçu Flocage Dos
                    </div>
                    <div className="font-display text-2xl md:text-3xl font-bold tracking-[0.14em]">
                      {(customName || 'NOM').toUpperCase()}
                    </div>
                    <div className="font-display text-5xl md:text-6xl font-bold leading-none mt-1 tabular-nums">
                      {customNumber || '10'}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Multiple photos strip */}
            <div className="grid grid-cols-4 gap-2.5">
              {product.images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setSelectedGalleryIdx(idx)}
                  className={`aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all ${
                    selectedGalleryIdx === idx
                      ? 'border-blue-600'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${product.name} miniature ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Right Purchase Module */}
          <div className="lg:col-span-5 p-6 space-y-6 flex flex-col justify-between">
            <div className="space-y-5">
              <div>
                <div className="text-xs font-medium mb-1.5" style={{ color: 'var(--mt-muted)' }}>
                  {product.teamOrCollection} · {product.edition} · {product.season}
                </div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-balance">
                  {product.name}
                </h2>
                <div className="flex items-baseline gap-3 mt-3 tabular-nums">
                  <span className="text-2xl font-bold" style={{ color: product.promoPrice ? 'var(--mt-accent)' : 'var(--mt-text)' }}>
                    {formatPriceEur(totalUnit)}
                  </span>
                  {product.promoPrice && product.promoPrice < product.price && (
                    <span className="text-sm line-through" style={{ color: 'var(--mt-muted)' }}>
                      {formatPriceEur(product.price + appliedFee)}
                    </span>
                  )}
                  <span className="text-xs ml-auto font-medium" style={{ color: product.stock > 0 ? 'var(--mt-muted)' : '#dc2626' }}>
                    {product.stock > 0 ? `${product.stock} unités disponibles` : 'Rupture de stock'}
                  </span>
                </div>
              </div>

              <p className="text-sm leading-relaxed" style={{ color: 'var(--mt-muted)' }}>
                {product.description}
              </p>

              {/* Colors */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">Coloris</span>
                  <span style={{ color: 'var(--mt-muted)' }}>{selectedColor?.name}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((color) => {
                    const active = selectedColor?.name === color.name;
                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => setSelectedColor(color)}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-all ${
                          active ? 'ring-2 ring-offset-1' : 'opacity-80 hover:opacity-100'
                        }`}
                        style={{
                          borderColor: active ? 'var(--mt-accent)' : 'var(--mt-border)',
                        }}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/20"
                          style={{ backgroundColor: color.hex }}
                        />
                        <span>{color.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sizes + Size Guide */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">Taille</span>
                  <button
                    type="button"
                    onClick={() => setShowSizeGuide((prev) => !prev)}
                    className="flex items-center gap-1 font-medium underline underline-offset-4 hover:opacity-80"
                    style={{ color: 'var(--mt-accent)' }}
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>Guide des tailles</span>
                  </button>
                </div>
                <div className="grid grid-cols-6 gap-2">
                  {product.sizes.map((size) => {
                    const active = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className="py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap"
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--mt-accent)',
                                color: 'var(--mt-accent-text)',
                                borderColor: 'var(--mt-accent)',
                              }
                            : {
                                borderColor: 'var(--mt-border)',
                                color: 'var(--mt-text)',
                              }
                        }
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>

                {showSizeGuide && (
                  <div
                    className="mt-3 p-4 rounded-xl border text-xs space-y-2.5"
                    style={{
                      backgroundColor: 'var(--mt-surface-alt)',
                      borderColor: 'var(--mt-border)',
                    }}
                  >
                    <div className="font-semibold">{sizeGuide.title}</div>
                    <p style={{ color: 'var(--mt-muted)' }}>{sizeGuide.note}</p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left tabular-nums">
                        <thead>
                          <tr className="border-b" style={{ borderColor: 'var(--mt-border)' }}>
                            <th className="py-1.5 font-semibold">Taille</th>
                            <th className="py-1.5 font-semibold">Poitrine</th>
                            <th className="py-1.5 font-semibold">Longueur</th>
                            <th className="py-1.5 font-semibold">Épaules</th>
                          </tr>
                        </thead>
                        <tbody>
                          {sizeGuide.rows.map((row) => (
                            <tr key={row.size} className="border-b last:border-0" style={{ borderColor: 'var(--mt-border)' }}>
                              <td className="py-1.5 font-medium">{row.size}</td>
                              <td className="py-1.5">{row.chest}</td>
                              <td className="py-1.5">{row.length}</td>
                              <td className="py-1.5">{row.shoulder}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              {/* Optional Jersey Customization */}
              {product.customizable && (
                <div
                  className="p-4 rounded-xl border space-y-3"
                  style={{
                    backgroundColor: 'var(--mt-surface-alt)',
                    borderColor: 'var(--mt-border)',
                  }}
                >
                  <label className="flex items-center justify-between cursor-pointer gap-3">
                    <div>
                      <div className="text-xs font-semibold">
                        Personnalisation Nom &amp; Numéro
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--mt-muted)' }}>
                        Flocage officiel atelier (+{formatPriceEur(product.customizationFee)})
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={enableFlocage}
                      onChange={(e) => {
                        setEnableFlocage(e.target.checked);
                        if (e.target.checked) setAngle('back');
                      }}
                      className="w-4 h-4 accent-blue-600"
                    />
                  </label>

                  {enableFlocage && (
                    <div className="grid grid-cols-3 gap-2.5 pt-1">
                      <div className="col-span-2">
                        <label className="block text-[11px] font-medium mb-1" style={{ color: 'var(--mt-muted)' }}>
                          Nom au dos (max 14 car.)
                        </label>
                        <input
                          type="text"
                          maxLength={14}
                          value={customName}
                          onChange={(e) => setCustomName(e.target.value.toUpperCase())}
                          placeholder="EX: ZIDANE"
                          className="w-full px-3 py-2 text-xs rounded-lg border uppercase font-semibold tracking-wider"
                          style={{
                            backgroundColor: 'var(--mt-surface)',
                            borderColor: 'var(--mt-border)',
                          }}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium mb-1" style={{ color: 'var(--mt-muted)' }}>
                          Numéro
                        </label>
                        <input
                          type="text"
                          maxLength={2}
                          value={customNumber}
                          onChange={(e) => setCustomNumber(e.target.value.replace(/\D/g, '').slice(0, 2))}
                          placeholder="10"
                          className="w-full px-3 py-2 text-xs rounded-lg border text-center font-semibold tabular-nums"
                          style={{
                            backgroundColor: 'var(--mt-surface)',
                            borderColor: 'var(--mt-border)',
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quantity & CTA Buttons */}
            <div className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--mt-border)' }}>
              <div className="flex items-center gap-3">
                <div
                  className="flex items-center border rounded-lg overflow-hidden shrink-0"
                  style={{ borderColor: 'var(--mt-border)' }}
                >
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-3 py-2.5 text-sm font-medium hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    −
                  </button>
                  <span className="px-3 text-sm font-semibold tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(product.stock || 1, q + 1))}
                    className="px-3 py-2.5 text-sm font-medium hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => handleConfirm(false)}
                  className="flex-1 py-2.5 px-4 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-40 whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--mt-accent)',
                    color: 'var(--mt-accent-text)',
                  }}
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Ajouter au panier</span>
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => handleConfirm(true)}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold border transition-colors hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-40 whitespace-nowrap"
                style={{ borderColor: 'var(--mt-border)' }}
              >
                Acheter maintenant
              </button>

              <div className="flex items-center justify-center gap-4 text-[11px] pt-1" style={{ color: 'var(--mt-muted)' }}>
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Authenticité certifiée
                </span>
                <span className="flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  Expédition sous 24h
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
