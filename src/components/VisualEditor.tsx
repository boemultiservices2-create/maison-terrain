import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  GripVertical,
  Layers,
  Monitor,
  Package,
  Paintbrush,
  Plus,
  Rocket,
  RotateCcw,
  Save,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { STUDIO_MEDIA_LIBRARY, THEME_PRESETS } from '../data/defaultData';
import { isUserAdmin, signInWithGoogle } from '../lib/firebase';
import type {
  AnimationIntensity,
  BodyFontOption,
  CategoryFilter,
  DisplayFontOption,
  HeightPreset,
  Product,
  SectionType,
  StorefrontConfig,
  StoreSection,
  ViewportDevice,
} from '../types/store';
import { MediaUploadInput } from './MediaUploadInput';
import { StoreHeader } from './StoreHeader';
import { StoreSections } from './StoreSections';

interface VisualEditorProps {
  draftConfig: StorefrontConfig;
  publishedConfig: StorefrontConfig;
  products: Product[];
  currentUser: User | null;
  onChangeDraft: (next: StorefrontConfig) => void;
  onSaveDraft: () => Promise<{ syncedToCloud: boolean }>;
  onPublish: () => Promise<{ syncedToCloud: boolean }>;
  onOpenProductManager: () => void;
  onExitEditor: () => void;
}

const SECTION_TEMPLATES: { type: SectionType; label: string; defaultTitle: string }[] = [
  { type: 'customBanner', label: 'Bannière Éditoriale', defaultTitle: 'Nouvelle Bannière Capsule' },
  { type: 'campaign', label: 'Campagne Pleine Largeur', defaultTitle: 'Campagne Visuelle Terrain' },
  { type: 'bestSellers', label: 'Sélection Meilleures Ventes', defaultTitle: 'Sélection Vedette' },
  { type: 'latestCollections', label: 'Dernières Collections', defaultTitle: 'Nouvelle Collection' },
  { type: 'promotions', label: 'Section Promotions', defaultTitle: 'Offres Spéciales' },
  { type: 'categories', label: 'Grille Catégories', defaultTitle: 'Catégories' },
];

export const VisualEditor: React.FC<VisualEditorProps> = ({
  draftConfig,
  publishedConfig,
  products,
  currentUser,
  onChangeDraft,
  onSaveDraft,
  onPublish,
  onOpenProductManager,
  onExitEditor,
}) => {
  const [device, setDevice] = useState<ViewportDevice>('desktop');
  const [isPreviewOnly, setIsPreviewOnly] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState<string>('sec-hero');
  const [inspectorTab, setInspectorTab] = useState<'element' | 'design'>('element');
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [previewCategory, setPreviewCategory] = useState<CategoryFilter>('all');

  const selectedSection = draftConfig.sections.find((s) => s.id === selectedTarget) || null;
  const isAdmin = isUserAdmin(currentUser);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(''), 4000);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await onSaveDraft();
      showToast(
        res.syncedToCloud
          ? 'Brouillon enregistré dans le cloud.'
          : 'Brouillon sauvegardé localement.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const res = await onPublish();
      showToast(
        res.syncedToCloud
          ? 'Modifications publiées sur la boutique publique.'
          : 'Boutique publiée localement. Connectez-vous en admin pour synchroniser le cloud.'
      );
    } finally {
      setPublishing(false);
    }
  };

  const handleResetToPublished = () => {
    onChangeDraft(structuredClone(publishedConfig));
    showToast('Brouillon restauré sur la version publiée.');
  };

  const updateSection = (sectionId: string, updater: (sec: StoreSection) => StoreSection) => {
    onChangeDraft({
      ...draftConfig,
      sections: draftConfig.sections.map((s) => (s.id === sectionId ? updater(s) : s)),
    });
  };

  const reorderSections = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || toIndex < 0 || toIndex >= draftConfig.sections.length) return;
    const next = [...draftConfig.sections];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    onChangeDraft({ ...draftConfig, sections: next });
  };

  const addSection = (tpl: { type: SectionType; label: string; defaultTitle: string }) => {
    const newSec: StoreSection = {
      id: `sec-${Date.now()}`,
      type: tpl.type,
      label: tpl.label,
      visible: true,
      eyebrow: 'Nouvelle section',
      title: tpl.defaultTitle,
      subtitle: 'Texte descriptif personnalisable directement depuis l’éditeur visuel.',
      ctaLabel: 'Découvrir',
      ctaTargetCategory: 'all',
      mediaType: 'image',
      mediaUrl: STUDIO_MEDIA_LIBRARY[1].url,
      overlayOpacity: 48,
      desktop: { visible: true, height: 'standard', columns: 3, alignment: 'left', titleScale: 'md' },
      mobile: { visible: true, height: 'standard', columns: 2, alignment: 'left', titleScale: 'sm' },
    };
    const footerIdx = draftConfig.sections.findIndex((s) => s.type === 'newsletterFooter');
    const nextSections = [...draftConfig.sections];
    if (footerIdx >= 0) {
      nextSections.splice(footerIdx, 0, newSec);
    } else {
      nextSections.push(newSec);
    }
    onChangeDraft({ ...draftConfig, sections: nextSections });
    setSelectedTarget(newSec.id);
    setInspectorTab('element');
    setShowAddMenu(false);
  };

  const deleteSection = (sectionId: string) => {
    if (draftConfig.sections.length <= 1) return;
    const next = draftConfig.sections.filter((s) => s.id !== sectionId);
    onChangeDraft({ ...draftConfig, sections: next });
    if (selectedTarget === sectionId) {
      setSelectedTarget(next[0]?.id || 'header');
    }
  };

  const toggleFeaturedProduct = (listKey: 'bestSellerIds' | 'latestCollectionIds', prodId: string) => {
    const current = draftConfig[listKey] || [];
    const exists = current.includes(prodId);
    const next = exists ? current.filter((id) => id !== prodId) : [...current, prodId];
    onChangeDraft({ ...draftConfig, [listKey]: next });
  };

  // Dynamic CSS styles for the canvas based on draftConfig
  const animDuration =
    draftConfig.animations.intensity === 'none'
      ? '0ms'
      : draftConfig.animations.intensity === 'subtle'
      ? '200ms'
      : draftConfig.animations.intensity === 'dynamic'
      ? '340ms'
      : '480ms';

  const canvasVars = {
    '--mt-bg': draftConfig.theme.backgroundColor,
    '--mt-surface': draftConfig.theme.surfaceColor,
    '--mt-surface-alt': draftConfig.theme.surfaceAltColor,
    '--mt-text': draftConfig.theme.textColor,
    '--mt-muted': draftConfig.theme.mutedColor,
    '--mt-border':
      draftConfig.theme.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(17,17,19,0.09)',
    '--mt-accent': draftConfig.theme.accentColor,
    '--mt-accent-text': draftConfig.theme.accentTextColor,
    '--mt-font-display': `'${draftConfig.typography.displayFont}', sans-serif`,
    '--mt-font-body': `'${draftConfig.typography.bodyFont}', sans-serif`,
    '--mt-anim-duration': animDuration,
    '--mt-anim-lift':
      draftConfig.animations.intensity === 'none'
        ? '0px'
        : draftConfig.animations.intensity === 'immersive'
        ? '-5px'
        : '-2px',
  } as React.CSSProperties;

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-zinc-950 text-zinc-100">
      {/* Studio Top Bar */}
      <header className="h-14 px-4 border-b border-zinc-800 bg-zinc-900 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display text-sm font-bold tracking-tight whitespace-nowrap">
            Studio Visuel · {draftConfig.brandName}
          </span>
          {!isAdmin && (
            <button
              type="button"
              onClick={() => signInWithGoogle()}
              className="hidden sm:inline-flex px-2.5 py-1 text-[11px] font-medium rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 whitespace-nowrap"
            >
              Connexion Google (Sync Cloud)
            </button>
          )}
          {statusMessage && (
            <span className="text-xs text-emerald-400 flex items-center gap-1 truncate">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{statusMessage}</span>
            </span>
          )}
        </div>

        {/* Viewport Device Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-800 shrink-0">
          <button
            type="button"
            onClick={() => setDevice('desktop')}
            className={`px-2.5 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 whitespace-nowrap ${
              device === 'desktop' ? 'bg-zinc-950 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Ordinateur</span>
          </button>
          <button
            type="button"
            onClick={() => setDevice('mobile')}
            className={`px-2.5 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 whitespace-nowrap ${
              device === 'mobile' ? 'bg-zinc-950 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Mobile</span>
          </button>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenProductManager}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 hover:bg-zinc-700 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Package className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Produits ({products.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPreviewOnly((p) => !p)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap ${
              isPreviewOnly ? 'bg-blue-600 text-white' : 'bg-zinc-800 hover:bg-zinc-700'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isPreviewOnly ? 'Éditer' : 'Prévisualiser'}</span>
          </button>

          <button
            type="button"
            onClick={handleResetToPublished}
            title="Annuler les modifications non publiées"
            className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 hover:bg-zinc-700 flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{saving ? '...' : 'Sauvegarder'}</span>
          </button>

          <button
            type="button"
            onClick={handlePublish}
            disabled={publishing}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>{publishing ? 'Publication...' : 'Publier'}</span>
          </button>

          <button
            type="button"
            onClick={onExitEditor}
            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-700 hover:bg-zinc-800 flex items-center gap-1 whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Boutique</span>
          </button>
        </div>
      </header>

      {/* Main Studio Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar: Section Tree + Drag & Drop */}
        {!isPreviewOnly && (
          <aside className="w-68 border-r border-zinc-800 bg-zinc-900/95 flex flex-col shrink-0">
            <div className="p-3.5 border-b border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <Layers className="w-3.5 h-3.5 text-blue-400" />
                <span>Sections de la page</span>
              </div>
              <button
                type="button"
                onClick={() => setShowAddMenu((v) => !v)}
                className="px-2 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>Ajouter</span>
              </button>
            </div>

            {showAddMenu && (
              <div className="p-2.5 border-b border-zinc-800 bg-zinc-950 space-y-1">
                <div className="text-[11px] font-medium text-zinc-400 px-1.5 pb-1">
                  Choisir un bloc à insérer
                </div>
                {SECTION_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.type}
                    type="button"
                    onClick={() => addSection(tpl)}
                    className="w-full text-left px-2.5 py-1.5 text-xs rounded hover:bg-zinc-800 transition-colors"
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {/* Header Item */}
              <button
                type="button"
                onClick={() => {
                  setSelectedTarget('header');
                  setInspectorTab('design');
                }}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium ${
                  selectedTarget === 'header'
                    ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
                    : 'hover:bg-zinc-800 text-zinc-300'
                }`}
              >
                <span>En-tête &amp; Logo</span>
                <Paintbrush className="w-3.5 h-3.5 opacity-60" />
              </button>

              {draftConfig.sections.map((section, idx) => {
                const isSel = selectedTarget === section.id;
                return (
                  <div
                    key={section.id}
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragIndex !== null && dragIndex !== idx) {
                        reorderSections(dragIndex, idx);
                      }
                      setDragIndex(null);
                    }}
                    onClick={() => {
                      setSelectedTarget(section.id);
                      setInspectorTab('element');
                    }}
                    className={`group flex items-center gap-1.5 px-2 py-2 rounded-lg text-xs cursor-pointer border transition-colors ${
                      isSel
                        ? 'bg-blue-600/20 text-blue-200 border-blue-500/50'
                        : 'border-transparent hover:bg-zinc-800 text-zinc-300'
                    } ${!section.visible ? 'opacity-45' : ''}`}
                  >
                    <GripVertical className="w-3.5 h-3.5 text-zinc-500 cursor-grab shrink-0" />
                    <span className="flex-1 truncate font-medium">{section.label}</span>

                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          reorderSections(idx, idx - 1);
                        }}
                        disabled={idx === 0}
                        className="p-1 rounded hover:bg-zinc-700 disabled:opacity-30"
                        title="Monter"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          reorderSections(idx, idx + 1);
                        }}
                        disabled={idx === draftConfig.sections.length - 1}
                        className="p-1 rounded hover:bg-zinc-700 disabled:opacity-30"
                        title="Descendre"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateSection(section.id, (s) => ({ ...s, visible: !s.visible }));
                        }}
                        className="p-1 rounded hover:bg-zinc-700"
                        title={section.visible ? 'Masquer' : 'Afficher'}
                      >
                        {section.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteSection(section.id);
                        }}
                        className="p-1 rounded hover:bg-red-900/60 text-zinc-400 hover:text-red-300"
                        title="Supprimer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        )}

        {/* Center Live Interactive Canvas */}
        <div className="flex-1 overflow-y-auto bg-zinc-950 p-3 sm:p-6 flex justify-center">
          <div
            style={{
              ...canvasVars,
              backgroundColor: 'var(--mt-bg)',
              color: 'var(--mt-text)',
              fontFamily: 'var(--mt-font-body)',
            }}
            className={`transition-all duration-300 shadow-2xl overflow-x-hidden ${
              device === 'mobile'
                ? 'w-[390px] min-h-[780px] rounded-[28px] border-[6px] border-zinc-800 shrink-0 self-start'
                : 'w-full max-w-[1440px] rounded-xl border border-zinc-800 min-h-full self-start'
            }`}
          >
            <StoreHeader
              brandName={draftConfig.brandName}
              logoUrl={draftConfig.logoUrl}
              cartCount={0}
              isEditorMode={!isPreviewOnly}
              previewDevice={device}
              onNavigateCategory={(c) => setPreviewCategory(c)}
              onOpenSearch={() => {}}
              onOpenAccount={() => {}}
              onOpenCart={() => {}}
              onSelectHeaderInEditor={() => {
                setSelectedTarget('header');
                setInspectorTab('design');
              }}
            />

            <StoreSections
              config={draftConfig}
              products={products}
              device={device}
              activeCategory={previewCategory}
              onCategoryChange={setPreviewCategory}
              onSelectProduct={() => {}}
              onQuickAdd={() => {}}
              onSubscribeNewsletter={async () => ({ syncedToCloud: false })}
              isEditorMode={!isPreviewOnly}
              selectedSectionId={selectedTarget}
              onSelectSection={(secId) => {
                setSelectedTarget(secId);
                setInspectorTab('element');
              }}
              onToggleSectionVisibility={(secId) =>
                updateSection(secId, (s) => ({ ...s, visible: !s.visible }))
              }
              onReorderSections={reorderSections}
            />
          </div>
        </div>

        {/* Right Sidebar: Contextual Settings Inspector */}
        {!isPreviewOnly && (
          <aside className="w-80 border-l border-zinc-800 bg-zinc-900/95 flex flex-col shrink-0">
            <div className="p-2 border-b border-zinc-800 grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setInspectorTab('element')}
                className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                  inspectorTab === 'element'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Section active
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('design')}
                className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                  inspectorTab === 'design'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Thème &amp; Marque
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
              {inspectorTab === 'element' && selectedSection ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{selectedSection.label}</span>
                    <span className="text-[11px] text-zinc-400">
                      Vue : {device === 'mobile' ? 'Mobile' : 'Ordinateur'}
                    </span>
                  </div>

                  {/* Content Editing */}
                  <div className="space-y-3 pb-4 border-b border-zinc-800">
                    <div>
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                        Sur-titre (Eyebrow)
                      </label>
                      <input
                        type="text"
                        value={selectedSection.eyebrow || ''}
                        onChange={(e) =>
                          updateSection(selectedSection.id, (s) => ({
                            ...s,
                            eyebrow: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-zinc-700 bg-zinc-950 text-zinc-100"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                        Titre principal
                      </label>
                      <textarea
                        rows={2}
                        value={selectedSection.title}
                        onChange={(e) =>
                          updateSection(selectedSection.id, (s) => ({
                            ...s,
                            title: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-zinc-700 bg-zinc-950 text-zinc-100"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                        Sous-titre
                      </label>
                      <textarea
                        rows={2}
                        value={selectedSection.subtitle || ''}
                        onChange={(e) =>
                          updateSection(selectedSection.id, (s) => ({
                            ...s,
                            subtitle: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-zinc-700 bg-zinc-950 text-zinc-100"
                      />
                    </div>

                    {(selectedSection.type === 'hero' ||
                      selectedSection.type === 'campaign' ||
                      selectedSection.type === 'customBanner' ||
                      selectedSection.type === 'bestSellers' ||
                      selectedSection.type === 'latestCollections' ||
                      selectedSection.type === 'promotions' ||
                      selectedSection.type === 'newsletterFooter') && (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                            Texte du bouton
                          </label>
                          <input
                            type="text"
                            value={selectedSection.ctaLabel || ''}
                            onChange={(e) =>
                              updateSection(selectedSection.id, (s) => ({
                                ...s,
                                ctaLabel: e.target.value,
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-zinc-700 bg-zinc-950 text-zinc-100"
                          />
                        </div>
                        {selectedSection.type !== 'newsletterFooter' && (
                          <div>
                            <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                              Cible du bouton
                            </label>
                            <select
                              value={selectedSection.ctaTargetCategory || 'all'}
                              onChange={(e) =>
                                updateSection(selectedSection.id, (s) => ({
                                  ...s,
                                  ctaTargetCategory: e.target.value as CategoryFilter,
                                }))
                              }
                              className="w-full px-2 py-1.5 rounded border border-zinc-700 bg-zinc-950 text-zinc-100"
                            >
                              <option value="all">Tout le catalogue</option>
                              <option value="clubs">Clubs</option>
                              <option value="nationals">Sélections</option>
                              <option value="tshirts">T-shirts</option>
                              <option value="streetwear">Streetwear</option>
                              <option value="new">Nouveautés</option>
                              <option value="promos">Promotions</option>
                            </select>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Media Uploader for Hero / Campaign / Banner */}
                  {(selectedSection.type === 'hero' ||
                    selectedSection.type === 'campaign' ||
                    selectedSection.type === 'customBanner') && (
                    <div className="space-y-3 pb-4 border-b border-zinc-800">
                      <MediaUploadInput
                        label="Média de la bannière (Image ou Vidéo)"
                        value={selectedSection.mediaUrl || ''}
                        mediaType={selectedSection.mediaType || 'image'}
                        allowVideo={true}
                        onChange={(url, mType) =>
                          updateSection(selectedSection.id, (s) => ({
                            ...s,
                            mediaUrl: url,
                            mediaType: mType || s.mediaType || 'image',
                          }))
                        }
                      />

                      <div>
                        <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                          <span>Voile de contraste</span>
                          <span className="tabular-nums">{selectedSection.overlayOpacity ?? 50}%</span>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={85}
                          value={selectedSection.overlayOpacity ?? 50}
                          onChange={(e) =>
                            updateSection(selectedSection.id, (s) => ({
                              ...s,
                              overlayOpacity: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-blue-600"
                        />
                      </div>
                    </div>
                  )}

                  {/* Homepage Product Picker for Best Sellers & Latest Collections */}
                  {(selectedSection.type === 'bestSellers' ||
                    selectedSection.type === 'latestCollections') && (
                    <div className="space-y-2 pb-4 border-b border-zinc-800">
                      <div className="font-semibold text-zinc-200">
                        Produits affichés en accueil
                      </div>
                      <p className="text-[11px] text-zinc-400">
                        Sélectionnez les pièces mises en avant dans cette section :
                      </p>
                      <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                        {products.map((p) => {
                          const listKey =
                            selectedSection.type === 'bestSellers'
                              ? 'bestSellerIds'
                              : 'latestCollectionIds';
                          const checked = (draftConfig[listKey] || []).includes(p.id);
                          return (
                            <label
                              key={p.id}
                              className="flex items-center gap-2 p-1.5 rounded border border-zinc-800 bg-zinc-950 cursor-pointer hover:border-zinc-700"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleFeaturedProduct(listKey, p.id)}
                                className="accent-blue-600"
                              />
                              <img
                                src={p.views?.front || p.images[0]}
                                alt={p.name}
                                className="w-7 h-6 rounded object-cover shrink-0"
                              />
                              <span className="truncate text-[11px]">{p.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Responsive Desktop / Mobile Layout Overrides */}
                  <div className="space-y-3">
                    <div className="font-semibold text-zinc-200">
                      Réglages {device === 'mobile' ? 'Mobile' : 'Ordinateur'}
                    </div>

                    <label className="flex items-center justify-between p-2 rounded bg-zinc-950 border border-zinc-800 cursor-pointer">
                      <span>Visible sur {device === 'mobile' ? 'mobile' : 'ordinateur'}</span>
                      <input
                        type="checkbox"
                        checked={
                          device === 'mobile'
                            ? selectedSection.mobile.visible
                            : selectedSection.desktop.visible
                        }
                        onChange={(e) =>
                          updateSection(selectedSection.id, (s) => ({
                            ...s,
                            [device]: { ...s[device], visible: e.target.checked },
                          }))
                        }
                        className="accent-blue-600"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-zinc-400 mb-1">Alignement</label>
                        <select
                          value={
                            device === 'mobile'
                              ? selectedSection.mobile.alignment
                              : selectedSection.desktop.alignment
                          }
                          onChange={(e) =>
                            updateSection(selectedSection.id, (s) => ({
                              ...s,
                              [device]: {
                                ...s[device],
                                alignment: e.target.value as 'left' | 'center',
                              },
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded border border-zinc-700 bg-zinc-950"
                        >
                          <option value="left">Gauche</option>
                          <option value="center">Centré</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] text-zinc-400 mb-1">Taille titre</label>
                        <select
                          value={
                            device === 'mobile'
                              ? selectedSection.mobile.titleScale
                              : selectedSection.desktop.titleScale
                          }
                          onChange={(e) =>
                            updateSection(selectedSection.id, (s) => ({
                              ...s,
                              [device]: {
                                ...s[device],
                                titleScale: e.target.value as 'sm' | 'md' | 'lg',
                              },
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded border border-zinc-700 bg-zinc-950"
                        >
                          <option value="sm">Compact</option>
                          <option value="md">Standard</option>
                          <option value="lg">Éditorial</option>
                        </select>
                      </div>
                    </div>

                    {(selectedSection.type === 'hero' ||
                      selectedSection.type === 'campaign' ||
                      selectedSection.type === 'customBanner') && (
                      <div>
                        <label className="block text-[11px] text-zinc-400 mb-1">
                          Hauteur de bannière
                        </label>
                        <select
                          value={
                            device === 'mobile'
                              ? selectedSection.mobile.height
                              : selectedSection.desktop.height
                          }
                          onChange={(e) =>
                            updateSection(selectedSection.id, (s) => ({
                              ...s,
                              [device]: {
                                ...s[device],
                                height: e.target.value as HeightPreset,
                              },
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded border border-zinc-700 bg-zinc-950"
                        >
                          <option value="compact">Compacte</option>
                          <option value="standard">Standard</option>
                          <option value="immersive">Immersive</option>
                        </select>
                      </div>
                    )}

                    {(selectedSection.type === 'bestSellers' ||
                      selectedSection.type === 'latestCollections' ||
                      selectedSection.type === 'catalog' ||
                      selectedSection.type === 'promotions') && (
                      <div>
                        <label className="block text-[11px] text-zinc-400 mb-1">
                          Colonnes produits
                        </label>
                        <select
                          value={
                            device === 'mobile'
                              ? selectedSection.mobile.columns
                              : selectedSection.desktop.columns
                          }
                          onChange={(e) =>
                            updateSection(selectedSection.id, (s) => ({
                              ...s,
                              [device]: {
                                ...s[device],
                                columns: Number(e.target.value) as 2 | 3 | 4,
                              },
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded border border-zinc-700 bg-zinc-950"
                        >
                          <option value={2}>2 colonnes</option>
                          <option value={3}>3 colonnes</option>
                          {device === 'desktop' && <option value={4}>4 colonnes</option>}
                        </select>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                /* Design, Brand, Logo, Colors, Typography & Animations Tab */
                <div className="space-y-5">
                  <div className="space-y-3 pb-4 border-b border-zinc-800">
                    <div className="font-semibold text-zinc-200">Identité &amp; Logo</div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">
                        Nom de la boutique
                      </label>
                      <input
                        type="text"
                        value={draftConfig.brandName}
                        onChange={(e) =>
                          onChangeDraft({ ...draftConfig, brandName: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-zinc-700 bg-zinc-950 text-zinc-100"
                      />
                    </div>
                    <MediaUploadInput
                      label="Logo (Image optionnelle)"
                      value={draftConfig.logoUrl || ''}
                      onChange={(url) => onChangeDraft({ ...draftConfig, logoUrl: url })}
                    />
                  </div>

                  {/* Color Presets & Custom Colors */}
                  <div className="space-y-3 pb-4 border-b border-zinc-800">
                    <div className="font-semibold text-zinc-200">Palette &amp; Couleurs</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {THEME_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            onChangeDraft({ ...draftConfig, theme: { ...preset.theme } })
                          }
                          className="p-2 rounded-lg border border-zinc-700 bg-zinc-950 hover:border-blue-500 text-left flex items-center gap-2"
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-white/20 shrink-0"
                            style={{ backgroundColor: preset.theme.accentColor }}
                          />
                          <span className="truncate text-[11px]">{preset.label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <label className="flex items-center justify-between gap-2 p-1.5 rounded border border-zinc-800 bg-zinc-950">
                        <span className="text-[11px]">Fond</span>
                        <input
                          type="color"
                          value={draftConfig.theme.backgroundColor}
                          onChange={(e) =>
                            onChangeDraft({
                              ...draftConfig,
                              theme: { ...draftConfig.theme, backgroundColor: e.target.value },
                            })
                          }
                          className="w-6 h-6 rounded cursor-pointer"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-2 p-1.5 rounded border border-zinc-800 bg-zinc-950">
                        <span className="text-[11px]">Cartes</span>
                        <input
                          type="color"
                          value={draftConfig.theme.surfaceColor}
                          onChange={(e) =>
                            onChangeDraft({
                              ...draftConfig,
                              theme: { ...draftConfig.theme, surfaceColor: e.target.value },
                            })
                          }
                          className="w-6 h-6 rounded cursor-pointer"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-2 p-1.5 rounded border border-zinc-800 bg-zinc-950">
                        <span className="text-[11px]">Texte</span>
                        <input
                          type="color"
                          value={draftConfig.theme.textColor}
                          onChange={(e) =>
                            onChangeDraft({
                              ...draftConfig,
                              theme: { ...draftConfig.theme, textColor: e.target.value },
                            })
                          }
                          className="w-6 h-6 rounded cursor-pointer"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-2 p-1.5 rounded border border-zinc-800 bg-zinc-950">
                        <span className="text-[11px]">Accent CTA</span>
                        <input
                          type="color"
                          value={draftConfig.theme.accentColor}
                          onChange={(e) =>
                            onChangeDraft({
                              ...draftConfig,
                              theme: { ...draftConfig.theme, accentColor: e.target.value },
                            })
                          }
                          className="w-6 h-6 rounded cursor-pointer"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Typography */}
                  <div className="space-y-3 pb-4 border-b border-zinc-800">
                    <div className="font-semibold text-zinc-200">Typographies</div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">
                        Police des titres (Display)
                      </label>
                      <select
                        value={draftConfig.typography.displayFont}
                        onChange={(e) =>
                          onChangeDraft({
                            ...draftConfig,
                            typography: {
                              ...draftConfig.typography,
                              displayFont: e.target.value as DisplayFontOption,
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-zinc-700 bg-zinc-950"
                      >
                        <option value="Outfit">Outfit (Moderne Sportif)</option>
                        <option value="Barlow Condensed">Barlow Condensed (Stade / Athlétique)</option>
                        <option value="Playfair Display">Playfair Display (Luxe Éditorial)</option>
                        <option value="Plus Jakarta Sans">Plus Jakarta Sans (Géométrique)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">
                        Police du texte (Corps)
                      </label>
                      <select
                        value={draftConfig.typography.bodyFont}
                        onChange={(e) =>
                          onChangeDraft({
                            ...draftConfig,
                            typography: {
                              ...draftConfig.typography,
                              bodyFont: e.target.value as BodyFontOption,
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-zinc-700 bg-zinc-950"
                      >
                        <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                        <option value="DM Sans">DM Sans</option>
                        <option value="Manrope">Manrope</option>
                      </select>
                    </div>
                  </div>

                  {/* Animations */}
                  <div className="space-y-3">
                    <div className="font-semibold text-zinc-200">Animations &amp; Intensité</div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">
                        Intensité des transitions
                      </label>
                      <select
                        value={draftConfig.animations.intensity}
                        onChange={(e) =>
                          onChangeDraft({
                            ...draftConfig,
                            animations: {
                              ...draftConfig.animations,
                              intensity: e.target.value as AnimationIntensity,
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-zinc-700 bg-zinc-950"
                      >
                        <option value="none">Aucune (Instantané)</option>
                        <option value="subtle">Subtile (Recommandé)</option>
                        <option value="dynamic">Dynamique</option>
                        <option value="immersive">Immersive</option>
                      </select>
                    </div>

                    <label className="flex items-center justify-between p-2 rounded bg-zinc-950 border border-zinc-800 cursor-pointer">
                      <span>Zoom photo au survol</span>
                      <input
                        type="checkbox"
                        checked={draftConfig.animations.hoverZoom}
                        onChange={(e) =>
                          onChangeDraft({
                            ...draftConfig,
                            animations: {
                              ...draftConfig.animations,
                              hoverZoom: e.target.checked,
                            },
                          })
                        }
                        className="accent-blue-600"
                      />
                    </label>

                    <label className="flex items-center justify-between p-2 rounded bg-zinc-950 border border-zinc-800 cursor-pointer">
                      <span>Apparition fluide des sections</span>
                      <input
                        type="checkbox"
                        checked={draftConfig.animations.smoothReveal}
                        onChange={(e) =>
                          onChangeDraft({
                            ...draftConfig,
                            animations: {
                              ...draftConfig.animations,
                              smoothReveal: e.target.checked,
                            },
                          })
                        }
                        className="accent-blue-600"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
