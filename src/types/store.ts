export type ProductCategory = 'clubs' | 'nationals' | 'tshirts' | 'streetwear';

export type CategoryFilter = 'all' | 'clubs' | 'nationals' | 'tshirts' | 'streetwear' | 'new' | 'promos';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface ProductViews {
  front: string;
  back: string;
  detail: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category: ProductCategory;
  isNew: boolean;
  isBestSeller: boolean;
  price: number;
  promoPrice?: number | null;
  images: string[];
  views: ProductViews;
  sizes: string[];
  colors: ProductColor[];
  teamOrCollection: string;
  season: string;
  edition: string;
  stock: number;
  customizable: boolean;
  customizationFee: number;
  sizeGuideType: 'jersey' | 'tshirt';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type SectionType =
  | 'hero'
  | 'categories'
  | 'bestSellers'
  | 'latestCollections'
  | 'campaign'
  | 'catalog'
  | 'promotions'
  | 'newsletterFooter'
  | 'customBanner';

export type HeightPreset = 'compact' | 'standard' | 'immersive';
export type AlignmentOption = 'left' | 'center';

export interface DeviceLayoutSettings {
  visible: boolean;
  height: HeightPreset;
  columns: 2 | 3 | 4;
  alignment: AlignmentOption;
  titleScale: 'sm' | 'md' | 'lg';
}

export interface StoreSection {
  id: string;
  type: SectionType;
  label: string;
  visible: boolean;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaTargetCategory?: CategoryFilter;
  secondaryCtaLabel?: string;
  mediaType?: 'image' | 'video';
  mediaUrl?: string;
  overlayOpacity?: number;
  desktop: DeviceLayoutSettings;
  mobile: DeviceLayoutSettings;
}

export interface ThemeConfig {
  mode: 'light' | 'dark';
  backgroundColor: string;
  surfaceColor: string;
  surfaceAltColor: string;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  accentTextColor: string;
}

export type DisplayFontOption = 'Outfit' | 'Barlow Condensed' | 'Playfair Display' | 'Plus Jakarta Sans';
export type BodyFontOption = 'Plus Jakarta Sans' | 'DM Sans' | 'Manrope';
export type AnimationIntensity = 'none' | 'subtle' | 'dynamic' | 'immersive';

export interface TypographyConfig {
  displayFont: DisplayFontOption;
  bodyFont: BodyFontOption;
  headingScale: 'compact' | 'balanced' | 'editorial';
}

export interface AnimationConfig {
  intensity: AnimationIntensity;
  hoverZoom: boolean;
  smoothReveal: boolean;
}

export interface StorefrontConfig {
  brandName: string;
  logoUrl?: string;
  theme: ThemeConfig;
  typography: TypographyConfig;
  animations: AnimationConfig;
  sections: StoreSection[];
  bestSellerIds: string[];
  latestCollectionIds: string[];
  updatedAt?: unknown;
  updatedBy: string;
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  name: string;
  image: string;
  category: ProductCategory;
  unitPrice: number;
  size: string;
  color: ProductColor;
  quantity: number;
  customName?: string;
  customNumber?: string;
  customizationFee: number;
}

export type OrderStatus = 'confirmed' | 'preparing' | 'shipped' | 'delivered' | 'cancelled';

export interface Order {
  id: string;
  userId: string;
  customerEmail: string;
  customerName: string;
  shippingAddress: string;
  city: string;
  postalCode: string;
  phone: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface UserPrivateProfile {
  uid: string;
  email: string;
  displayName?: string;
  phone?: string;
  address?: string;
  city?: string;
  postalCode?: string;
}

export type ViewportDevice = 'desktop' | 'mobile';
