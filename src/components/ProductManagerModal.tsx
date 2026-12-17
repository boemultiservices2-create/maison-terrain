import React, { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { STUDIO_MEDIA_LIBRARY } from '../data/defaultData';
import type { Product, ProductCategory, ProductColor } from '../types/store';
import { formatPriceEur, getCategoryLabel } from '../utils/imageCompress';
import { MediaUploadInput } from './MediaUploadInput';

interface ProductManagerModalProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onSaveProduct: (product: Product, isNew: boolean) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
}

const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

const EMPTY_PRODUCT = (): Product => ({
  id: `prod-${Date.now()}`,
  name: '',
  description: '',
  category: 'clubs',
  isNew: true,
  isBestSeller: false,
  price: 95,
  promoPrice: null,
  images: [STUDIO_MEDIA_LIBRARY[2].url],
  views: {
    front: STUDIO_MEDIA_LIBRARY[2].url,
    back: STUDIO_MEDIA_LIBRARY[2].url,
    detail: STUDIO_MEDIA_LIBRARY[2].url,
  },
  sizes: ['S', 'M', 'L', 'XL'],
  colors: [{ name: 'Noir & Or', hex: '#18181b' }],
  teamOrCollection: 'Maison Terrain FC',
  season: '2025/26',
  edition: 'Édition Authentique',
  stock: 20,
  customizable: true,
  customizationFee: 15,
  sizeGuideType: 'jersey',
});

export const ProductManagerModal: React.FC<ProductManagerModalProps> = ({
  open,
  products,
  onClose,
  onSaveProduct,
  onDeleteProduct,
}) => {
  const [editing, setEditing] = useState<Product | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#1d4ed8');
  const [extraImageUrl, setExtraImageUrl] = useState('');

  if (!open) return null;

  const startCreate = () => {
    setEditing(EMPTY_PRODUCT());
    setIsNew(true);
  };

  const startEdit = (product: Product) => {
    setEditing({
      ...product,
      images: [...product.images],
      views: { ...product.views },
      sizes: [...product.sizes],
      colors: [...product.colors],
    });
    setIsNew(false);
  };

  const toggleSize = (sz: string) => {
    if (!editing) return;
    const exists = editing.sizes.includes(sz);
    const next = exists
      ? editing.sizes.filter((s) => s !== sz)
      : [...editing.sizes, sz];
    if (next.length === 0) return;
    setEditing({ ...editing, sizes: next });
  };

  const addColor = () => {
    if (!editing || !newColorName.trim()) return;
    const next: ProductColor[] = [
      ...editing.colors,
      { name: newColorName.trim(), hex: newColorHex },
    ];
    setEditing({ ...editing, colors: next });
    setNewColorName('');
  };

  const removeColor = (name: string) => {
    if (!editing || editing.colors.length <= 1) return;
    setEditing({
      ...editing,
      colors: editing.colors.filter((c) => c.name !== name),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const imagesSet = Array.from(
        new Set([editing.views.front, editing.views.back, editing.views.detail, ...editing.images].filter(Boolean))
      );
      await onSaveProduct(
        {
          ...editing,
          images: imagesSet.length > 0 ? imagesSet : [STUDIO_MEDIA_LIBRARY[2].url],
        },
        isNew
      );
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] rounded-2xl border bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-display text-lg font-bold">Gestion du Catalogue Produits</h2>
            <p className="text-xs text-zinc-500">
              {products.length} articles · Vues avant/arrière/détails, stocks et flocage individuel
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!editing && (
              <button
                type="button"
                onClick={startCreate}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nouveau produit</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {editing ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
                <h3 className="text-sm font-bold">
                  {isNew ? 'Créer un nouveau produit' : `Modifier : ${editing.name}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  Retour à la liste
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Nom du produit</label>
                    <input
                      type="text"
                      required
                      value={editing.name}
                      onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1">Description</label>
                    <textarea
                      required
                      rows={3}
                      value={editing.description}
                      onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-transparent"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">Catégorie</label>
                      <select
                        value={editing.category}
                        onChange={(e) =>
                          setEditing({ ...editing, category: e.target.value as ProductCategory })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                      >
                        <option value="clubs">Maillots de clubs</option>
                        <option value="nationals">Maillots nationaux</option>
                        <option value="tshirts">T-shirts</option>
                        <option value="streetwear">Streetwear</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Guide des tailles</label>
                      <select
                        value={editing.sizeGuideType}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            sizeGuideType: e.target.value as 'jersey' | 'tshirt',
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                      >
                        <option value="jersey">Maillots</option>
                        <option value="tshirt">T-shirts Streetwear</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">Équipe / Collection</label>
                      <input
                        type="text"
                        required
                        value={editing.teamOrCollection}
                        onChange={(e) =>
                          setEditing({ ...editing, teamOrCollection: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Saison</label>
                      <input
                        type="text"
                        required
                        value={editing.season}
                        onChange={(e) => setEditing({ ...editing, season: e.target.value })}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Édition</label>
                      <input
                        type="text"
                        required
                        value={editing.edition}
                        onChange={(e) => setEditing({ ...editing, edition: e.target.value })}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-transparent"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">Prix (€)</label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={editing.price}
                        onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-transparent tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Prix promo (€)</label>
                      <input
                        type="number"
                        min={0}
                        placeholder="Optionnel"
                        value={editing.promoPrice ?? ''}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            promoPrice: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-transparent tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Stock</label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={editing.stock}
                        onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-transparent tabular-nums"
                      />
                    </div>
                  </div>

                  {/* Sizes */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium">Tailles disponibles</label>
                    <div className="flex flex-wrap gap-1.5">
                      {ALL_SIZES.map((sz) => {
                        const active = editing.sizes.includes(sz);
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => toggleSize(sz)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded border ${
                              active
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'border-zinc-200 dark:border-zinc-700'
                            }`}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Flags & Individual Flocage Switch */}
                  <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-3 bg-zinc-50 dark:bg-zinc-900">
                    <div className="flex flex-wrap gap-4 text-xs">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editing.isNew}
                          onChange={(e) => setEditing({ ...editing, isNew: e.target.checked })}
                          className="accent-blue-600"
                        />
                        <span>Marquer Nouveauté</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editing.isBestSeller}
                          onChange={(e) =>
                            setEditing({ ...editing, isBestSeller: e.target.checked })
                          }
                          className="accent-blue-600"
                        />
                        <span>Meilleure vente</span>
                      </label>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                      <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editing.customizable}
                          onChange={(e) =>
                            setEditing({ ...editing, customizable: e.target.checked })
                          }
                          className="accent-blue-600"
                        />
                        <span>Activer flocage Nom &amp; Numéro sur ce produit</span>
                      </label>
                      {editing.customizable && (
                        <div className="flex items-center gap-1.5 text-xs">
                          <span>Supplément (€)</span>
                          <input
                            type="number"
                            min={0}
                            value={editing.customizationFee}
                            onChange={(e) =>
                              setEditing({
                                ...editing,
                                customizationFee: Number(e.target.value),
                              })
                            }
                            className="w-16 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 tabular-nums"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Column: Views (Front/Back/Detail), Gallery & Colors */}
                <div className="space-y-4">
                  <MediaUploadInput
                    label="Photo Vue Avant (principale)"
                    value={editing.views.front}
                    onChange={(url) =>
                      setEditing({
                        ...editing,
                        views: { ...editing.views, front: url },
                      })
                    }
                  />

                  <MediaUploadInput
                    label="Photo Vue Arrière"
                    value={editing.views.back}
                    onChange={(url) =>
                      setEditing({
                        ...editing,
                        views: { ...editing.views, back: url },
                      })
                    }
                  />

                  <MediaUploadInput
                    label="Photo Détails & Finitions"
                    value={editing.views.detail}
                    onChange={(url) =>
                      setEditing({
                        ...editing,
                        views: { ...editing.views, detail: url },
                      })
                    }
                  />

                  {/* Additional Gallery Photos */}
                  <div className="space-y-2">
                    <label className="block text-xs font-medium">
                      Galerie additionnelle ({editing.images.length} photos)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={extraImageUrl}
                        onChange={(e) => setExtraImageUrl(e.target.value)}
                        placeholder="Ajouter une URL photo supplémentaire..."
                        className="flex-1 px-2.5 py-1.5 text-xs rounded-md border border-zinc-200 dark:border-zinc-700 bg-transparent"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!extraImageUrl.trim()) return;
                          setEditing({
                            ...editing,
                            images: [...editing.images, extraImageUrl.trim()],
                          });
                          setExtraImageUrl('');
                        }}
                        className="px-3 py-1.5 text-xs font-medium rounded-md border border-zinc-200 dark:border-zinc-700"
                      >
                        Ajouter
                      </button>
                    </div>
                  </div>

                  {/* Colors Editor */}
                  <div className="space-y-2 pt-2">
                    <label className="block text-xs font-medium">Couleurs disponibles</label>
                    <div className="flex flex-wrap gap-2">
                      {editing.colors.map((c) => (
                        <div
                          key={c.name}
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 text-xs"
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-black/20"
                            style={{ backgroundColor: c.hex }}
                          />
                          <span>{c.name}</span>
                          {editing.colors.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeColor(c.name)}
                              className="ml-1 text-zinc-400 hover:text-red-500"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={newColorHex}
                        onChange={(e) => setNewColorHex(e.target.value)}
                        className="w-8 h-8 rounded border border-zinc-200 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={newColorName}
                        onChange={(e) => setNewColorName(e.target.value)}
                        placeholder="Nom du coloris (ex: Bleu Roi)"
                        className="flex-1 px-2.5 py-1.5 text-xs rounded-md border border-zinc-200 dark:border-zinc-700 bg-transparent"
                      />
                      <button
                        type="button"
                        onClick={addColor}
                        className="px-3 py-1.5 text-xs font-medium rounded-md border border-zinc-200 dark:border-zinc-700"
                      >
                        Ajouter
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? 'Enregistrement...' : 'Enregistrer le produit'}
                </button>
              </div>
            </form>
          ) : (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={product.views?.front || product.images[0]}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="w-14 h-11 rounded-md object-cover shrink-0 bg-zinc-100"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{product.name}</div>
                      <div className="text-xs text-zinc-500 truncate tabular-nums">
                        {getCategoryLabel(product.category)} · {product.teamOrCollection} · Stock :{' '}
                        {product.stock} · {product.customizable ? 'Flocage actif' : 'Sans flocage'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right tabular-nums">
                      <div className="text-xs font-bold">
                        {formatPriceEur(product.promoPrice || product.price)}
                      </div>
                      {product.promoPrice && (
                        <div className="text-[11px] line-through text-zinc-400">
                          {formatPriceEur(product.price)}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => startEdit(product)}
                      className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      title="Modifier"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProduct(product.id)}
                      className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                      title="Supprimer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
