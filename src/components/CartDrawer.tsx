import React, { useState } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import { createOrderInDb, signInWithGoogle } from '../lib/firebase';
import type { CartItem, Order } from '../types/store';
import { formatPriceEur } from '../utils/imageCompress';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  currentUser: User | null;
  onClose: () => void;
  onUpdateQty: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onClearCart: () => void;
  onOrderCreated: (order: Order) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  currentUser,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
}) => {
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(false);
  const [promoFeedback, setPromoFeedback] = useState('');

  const [customerName, setCustomerName] = useState(currentUser?.displayName || '');
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  if (!open) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + (item.unitPrice + item.customizationFee) * item.quantity,
    0
  );
  const discount = appliedPromo ? Math.round(subtotal * 0.15 * 100) / 100 : 0;
  const total = Math.max(0, subtotal - discount);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (promoCode.trim().toUpperCase() === 'TERRAIN15') {
      setAppliedPromo(true);
      setPromoFeedback('Code TERRAIN15 appliqué (−15 %).');
    } else {
      setAppliedPromo(false);
      setPromoFeedback('Code invalide. Essayez TERRAIN15.');
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    setSubmitting(true);
    try {
      const orderId = `ORD_${Date.now()}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const created = await createOrderInDb({
        id: orderId,
        userId: currentUser?.uid || 'guest_local',
        customerEmail: customerEmail.trim(),
        customerName: customerName.trim(),
        shippingAddress: address.trim(),
        city: city.trim(),
        postalCode: postalCode.trim(),
        phone: phone.trim(),
        items,
        subtotal,
        discount,
        total,
        status: 'confirmed',
      });
      setConfirmedOrder(created);
      onOrderCreated(created);
      onClearCart();
      setStep('confirmed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs" onClick={onClose}>
      <aside
        className="w-full max-w-md h-full flex flex-col border-l shadow-2xl"
        style={{
          backgroundColor: 'var(--mt-surface)',
          borderColor: 'var(--mt-border)',
          color: 'var(--mt-text)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-6 py-4 border-b flex items-center justify-between shrink-0"
          style={{ borderColor: 'var(--mt-border)' }}
        >
          <div className="flex items-center gap-2 font-display text-base font-bold">
            <ShoppingBag className="w-4 h-4" />
            <span>
              {step === 'cart'
                ? `Votre Panier (${items.reduce((s, i) => s + i.quantity, 0)})`
                : step === 'checkout'
                ? 'Finaliser la commande'
                : 'Commande confirmée'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setStep('cart');
              onClose();
            }}
            aria-label="Fermer le panier"
            className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {step === 'confirmed' && confirmedOrder ? (
            <div className="py-6 space-y-5">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-8 h-8 shrink-0" style={{ color: 'var(--mt-accent)' }} />
                <div>
                  <h3 className="font-display text-lg font-bold">Merci, {confirmedOrder.customerName}</h3>
                  <p className="text-xs" style={{ color: 'var(--mt-muted)' }}>
                    Référence : {confirmedOrder.id} · En cours de préparation
                  </p>
                </div>
              </div>

              <div
                className="p-4 rounded-xl border space-y-3 text-xs"
                style={{
                  backgroundColor: 'var(--mt-surface-alt)',
                  borderColor: 'var(--mt-border)',
                }}
              >
                <div className="font-semibold">Récapitulatif d’expédition</div>
                <p style={{ color: 'var(--mt-muted)' }}>
                  {confirmedOrder.shippingAddress}, {confirmedOrder.postalCode} {confirmedOrder.city}
                  <br />
                  {confirmedOrder.customerEmail} · {confirmedOrder.phone}
                </p>
                <div className="pt-2 border-t flex justify-between font-bold text-sm tabular-nums" style={{ borderColor: 'var(--mt-border)' }}>
                  <span>Total réglé</span>
                  <span>{formatPriceEur(confirmedOrder.total)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setStep('cart');
                  onClose();
                }}
                className="w-full py-2.5 rounded-lg text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--mt-accent)',
                  color: 'var(--mt-accent-text)',
                }}
              >
                Continuer mes achats
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-3">
              <ShoppingBag className="w-10 h-10 opacity-25" />
              <div className="text-sm font-medium">Votre panier est vide.</div>
              <p className="text-xs max-w-xs" style={{ color: 'var(--mt-muted)' }}>
                Parcourez nos maillots officiels et T-shirts heavyweight pour composer votre tenue.
              </p>
            </div>
          ) : step === 'cart' ? (
            <>
              <div className="space-y-4">
                {items.map((item) => {
                  const unitWithCustom = item.unitPrice + item.customizationFee;
                  return (
                    <div
                      key={item.cartItemId}
                      className="flex gap-3.5 pb-4 border-b"
                      style={{ borderColor: 'var(--mt-border)' }}
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-20 h-20 rounded-lg object-cover shrink-0"
                        style={{ backgroundColor: 'var(--mt-surface-alt)' }}
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs font-semibold leading-snug line-clamp-2">
                            {item.name}
                          </h4>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.cartItemId)}
                            aria-label="Retirer"
                            className="p-1 opacity-60 hover:opacity-100"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-[11px]" style={{ color: 'var(--mt-muted)' }}>
                          Taille {item.size} · {item.color.name}
                        </div>

                        {(item.customName || item.customNumber) && (
                          <div className="text-[11px] font-medium" style={{ color: 'var(--mt-accent)' }}>
                            Flocage : {item.customName || '—'} #{item.customNumber || '—'} (+
                            {formatPriceEur(item.customizationFee)})
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-1.5">
                          <div
                            className="inline-flex items-center border rounded-md"
                            style={{ borderColor: 'var(--mt-border)' }}
                          >
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.cartItemId, -1)}
                              className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.cartItemId, 1)}
                              className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <span className="text-xs font-bold tabular-nums">
                            {formatPriceEur(unitWithCustom * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Promo Code */}
              <form onSubmit={handleApplyPromo} className="space-y-1.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="Code privilège (ex: TERRAIN15)"
                    className="flex-1 px-3 py-2 text-xs rounded-lg border bg-transparent"
                    style={{ borderColor: 'var(--mt-border)' }}
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border"
                    style={{ borderColor: 'var(--mt-border)' }}
                  >
                    Appliquer
                  </button>
                </div>
                {promoFeedback && (
                  <p className="text-[11px]" style={{ color: appliedPromo ? 'var(--mt-accent)' : 'var(--mt-muted)' }}>
                    {promoFeedback}
                  </p>
                )}
              </form>
            </>
          ) : (
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-3.5">
              {!currentUser && (
                <div
                  className="p-3 rounded-lg border text-xs flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--mt-surface-alt)',
                    borderColor: 'var(--mt-border)',
                  }}
                >
                  <span>Connectez-vous pour suivre votre commande en ligne.</span>
                  <button
                    type="button"
                    onClick={() => signInWithGoogle()}
                    className="px-2.5 py-1.5 rounded font-semibold whitespace-nowrap shrink-0"
                    style={{
                      backgroundColor: 'var(--mt-accent)',
                      color: 'var(--mt-accent-text)',
                    }}
                  >
                    Google
                  </button>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium mb-1">Nom complet</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border bg-transparent"
                  style={{ borderColor: 'var(--mt-border)' }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">E-mail de suivi</label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border bg-transparent"
                  style={{ borderColor: 'var(--mt-border)' }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Téléphone</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+33 6 12 34 56 78"
                  className="w-full px-3 py-2 text-xs rounded-lg border bg-transparent"
                  style={{ borderColor: 'var(--mt-border)' }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Adresse de livraison</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border bg-transparent"
                  style={{ borderColor: 'var(--mt-border)' }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Code postal</label>
                  <input
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border bg-transparent"
                    style={{ borderColor: 'var(--mt-border)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Ville</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border bg-transparent"
                    style={{ borderColor: 'var(--mt-border)' }}
                  />
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Footer Summary */}
        {items.length > 0 && step !== 'confirmed' && (
          <div
            className="p-6 border-t space-y-3 shrink-0"
            style={{
              backgroundColor: 'var(--mt-surface-alt)',
              borderColor: 'var(--mt-border)',
            }}
          >
            <div className="space-y-1.5 text-xs tabular-nums">
              <div className="flex justify-between">
                <span style={{ color: 'var(--mt-muted)' }}>Sous-total</span>
                <span>{formatPriceEur(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between" style={{ color: 'var(--mt-accent)' }}>
                  <span>Remise TERRAIN15</span>
                  <span>−{formatPriceEur(discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span style={{ color: 'var(--mt-muted)' }}>Livraison Express</span>
                <span>Offerte</span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-2 border-t" style={{ borderColor: 'var(--mt-border)' }}>
                <span>Total</span>
                <span>{formatPriceEur(total)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3 rounded-lg text-sm font-semibold transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--mt-accent)',
                  color: 'var(--mt-accent-text)',
                }}
              >
                Passer la commande
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-3 rounded-lg text-xs font-semibold border"
                  style={{ borderColor: 'var(--mt-border)' }}
                >
                  Retour
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-lg text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--mt-accent)',
                    color: 'var(--mt-accent-text)',
                  }}
                >
                  {submitting ? 'Validation...' : 'Confirmer la commande'}
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
