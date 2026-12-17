import React, { useEffect, useState } from 'react';
import { LogOut, Package, Paintbrush, User as UserIcon, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  fetchUserOrders,
  fetchUserPrivateProfile,
  isUserAdmin,
  saveUserPrivateProfile,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase';
import type { Order } from '../types/store';
import { formatPriceEur } from '../utils/imageCompress';

interface AccountModalProps {
  open: boolean;
  currentUser: User | null;
  orders: Order[];
  onClose: () => void;
  onOpenVisualEditor: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  currentUser,
  orders: localOrders,
  onClose,
  onOpenVisualEditor,
}) => {
  const [tab, setTab] = useState<'profile' | 'orders'>('profile');
  const [orders, setOrders] = useState<Order[]>(localOrders);
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (currentUser) {
      fetchUserPrivateProfile(currentUser.uid).then((prof) => {
        if (prof) {
          setDisplayName(prof.displayName || currentUser.displayName || '');
          setPhone(prof.phone || '');
          setAddress(prof.address || '');
          setCity(prof.city || '');
          setPostalCode(prof.postalCode || '');
        } else {
          setDisplayName(currentUser.displayName || '');
        }
      });
      fetchUserOrders().then((list) => setOrders(list));
    } else {
      setOrders(localOrders);
    }
  }, [open, currentUser, localOrders]);

  if (!open) return null;

  const isAdmin = isUserAdmin(currentUser);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    await saveUserPrivateProfile({
      uid: currentUser.uid,
      email: currentUser.email || '',
      displayName,
      phone,
      address,
      city,
      postalCode,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs" onClick={onClose}>
      <div
        className="w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        style={{
          backgroundColor: 'var(--mt-surface)',
          borderColor: 'var(--mt-border)',
          color: 'var(--mt-text)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-6 py-4 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--mt-border)' }}
        >
          <div className="flex items-center gap-2 font-display text-base font-bold">
            <UserIcon className="w-4 h-4" />
            <span>Mon Compte &amp; Studio Propriétaire</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Owner Visual Editor Access Card */}
          <div
            className="p-4 rounded-xl border flex flex-wrap items-center justify-between gap-4"
            style={{
              backgroundColor: 'var(--mt-surface-alt)',
              borderColor: 'var(--mt-border)',
            }}
          >
            <div className="space-y-1">
              <div className="text-sm font-semibold">Éditeur Visuel &amp; Gestion Boutique</div>
              <p className="text-xs" style={{ color: 'var(--mt-muted)' }}>
                Personnalisez les images, textes, couleurs, sections et produits en direct.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenVisualEditor();
              }}
              className="px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0"
              style={{
                backgroundColor: 'var(--mt-accent)',
                color: 'var(--mt-accent-text)',
              }}
            >
              <Paintbrush className="w-3.5 h-3.5" />
              <span>Ouvrir l’éditeur</span>
            </button>
          </div>

          {/* Auth Section */}
          {!currentUser ? (
            <div
              className="p-5 rounded-xl border space-y-3"
              style={{ borderColor: 'var(--mt-border)' }}
            >
              <div className="text-sm font-semibold">Connexion Client / Propriétaire</div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--mt-muted)' }}>
                Connectez-vous avec Google pour enregistrer vos coordonnées, consulter vos commandes et synchroniser les publications sur le cloud.
              </p>
              <button
                type="button"
                onClick={() => signInWithGoogle()}
                className="px-4 py-2.5 rounded-lg text-xs font-semibold border hover:bg-black/5 dark:hover:bg-white/5"
                style={{ borderColor: 'var(--mt-border)' }}
              >
                Continuer avec Google
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--mt-border)' }}>
                <div>
                  <div className="text-sm font-semibold">{currentUser.displayName || currentUser.email}</div>
                  <div className="text-xs" style={{ color: 'var(--mt-muted)' }}>
                    {currentUser.email} {isAdmin ? '· Administrateur Boutique' : '· Client vérifié'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => signOutUser()}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5"
                  style={{ borderColor: 'var(--mt-border)' }}
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Déconnexion</span>
                </button>
              </div>

              <div className="flex gap-1 p-1 rounded-lg" style={{ backgroundColor: 'var(--mt-surface-alt)' }}>
                <button
                  type="button"
                  onClick={() => setTab('profile')}
                  className="flex-1 py-1.5 text-xs font-medium rounded-md"
                  style={
                    tab === 'profile'
                      ? { backgroundColor: 'var(--mt-surface)', color: 'var(--mt-text)' }
                      : { color: 'var(--mt-muted)' }
                  }
                >
                  Coordonnées
                </button>
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className="flex-1 py-1.5 text-xs font-medium rounded-md"
                  style={
                    tab === 'orders'
                      ? { backgroundColor: 'var(--mt-surface)', color: 'var(--mt-text)' }
                      : { color: 'var(--mt-muted)' }
                  }
                >
                  Commandes ({orders.length})
                </button>
              </div>

              {tab === 'profile' ? (
                <form onSubmit={handleSaveProfile} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">Nom affiché</label>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg border bg-transparent"
                        style={{ borderColor: 'var(--mt-border)' }}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Téléphone</label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg border bg-transparent"
                        style={{ borderColor: 'var(--mt-border)' }}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Adresse</label>
                    <input
                      type="text"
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
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg border bg-transparent"
                        style={{ borderColor: 'var(--mt-border)' }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--mt-accent)',
                        color: 'var(--mt-accent-text)',
                      }}
                    >
                      Enregistrer
                    </button>
                    {savedNotice && (
                      <span className="text-xs" style={{ color: 'var(--mt-accent)' }}>
                        Profil sauvegardé.
                      </span>
                    )}
                  </div>
                </form>
              ) : (
                <div className="space-y-3">
                  {orders.length === 0 ? (
                    <div className="text-xs py-6 text-center" style={{ color: 'var(--mt-muted)' }}>
                      Aucune commande enregistrée pour le moment.
                    </div>
                  ) : (
                    orders.map((ord) => (
                      <div
                        key={ord.id}
                        className="p-3.5 rounded-xl border text-xs space-y-1.5"
                        style={{ borderColor: 'var(--mt-border)' }}
                      >
                        <div className="flex items-center justify-between font-semibold">
                          <span className="flex items-center gap-1.5">
                            <Package className="w-3.5 h-3.5" />
                            {ord.id}
                          </span>
                          <span className="tabular-nums">{formatPriceEur(ord.total)}</span>
                        </div>
                        <div style={{ color: 'var(--mt-muted)' }}>
                          {ord.items.length} article(s) · Statut : {ord.status}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
