import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { DEFAULT_PRODUCTS, DEFAULT_STOREFRONT_CONFIG } from '../data/defaultData';
import type { Order, Product, StorefrontConfig, UserPrivateProfile } from '../types/store';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const ADMIN_EMAIL = 'boemultiservices2@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();

export function isUserAdmin(user: User | null): boolean {
  if (!user) return false;
  return Boolean(user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL);
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

// === LocalStorage Mirrors (for seamless offline/pre-auth draft & catalog resilience) ===
const LS_PUBLISHED_KEY = 'mt_published_storefront_v1';
const LS_DRAFT_KEY = 'mt_draft_storefront_v1';
const LS_PRODUCTS_KEY = 'mt_products_v1';
const LS_ORDERS_KEY = 'mt_local_orders_v1';

export function readLocalPublished(): StorefrontConfig {
  try {
    const raw = localStorage.getItem(LS_PUBLISHED_KEY);
    if (raw) return JSON.parse(raw) as StorefrontConfig;
  } catch {
    // ignore parse error
  }
  return DEFAULT_STOREFRONT_CONFIG;
}

export function writeLocalPublished(config: StorefrontConfig): void {
  try {
    localStorage.setItem(LS_PUBLISHED_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }
}

export function readLocalDraft(): StorefrontConfig | null {
  try {
    const raw = localStorage.getItem(LS_DRAFT_KEY);
    if (raw) return JSON.parse(raw) as StorefrontConfig;
  } catch {
    // ignore
  }
  return null;
}

export function writeLocalDraft(config: StorefrontConfig): void {
  try {
    localStorage.setItem(LS_DRAFT_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export function readLocalProducts(): Product[] {
  try {
    const raw = localStorage.getItem(LS_PRODUCTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Product[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_PRODUCTS;
}

export function writeLocalProducts(products: Product[]): void {
  try {
    localStorage.setItem(LS_PRODUCTS_KEY, JSON.stringify(products));
  } catch {
    // ignore
  }
}

// === Storefront Firestore Operations ===
export async function fetchPublishedStorefront(): Promise<StorefrontConfig> {
  const path = 'storefront/published';
  try {
    const snap = await getDoc(doc(db, 'storefront', 'published'));
    if (snap.exists()) {
      const data = snap.data() as StorefrontConfig;
      writeLocalPublished(data);
      return data;
    }
    return readLocalPublished();
  } catch (error) {
    // If offline or uninitialized, fallback gracefully to local published config
    if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
      handleFirestoreError(error, OperationType.GET, path);
    }
    return readLocalPublished();
  }
}

export async function fetchDraftStorefront(): Promise<StorefrontConfig | null> {
  const user = auth.currentUser;
  if (!isUserAdmin(user)) {
    return readLocalDraft();
  }
  const path = 'storefront/draft';
  try {
    const snap = await getDoc(doc(db, 'storefront', 'draft'));
    if (snap.exists()) {
      const data = snap.data() as StorefrontConfig;
      writeLocalDraft(data);
      return data;
    }
    return readLocalDraft();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

function sanitizeStorefrontPayload(config: StorefrontConfig, uid: string) {
  return {
    brandName: config.brandName.slice(0, 60),
    logoUrl: (config.logoUrl ?? '').slice(0, 250000),
    theme: config.theme,
    typography: config.typography,
    animations: config.animations,
    sections: config.sections.slice(0, 30),
    bestSellerIds: (config.bestSellerIds ?? []).slice(0, 30),
    latestCollectionIds: (config.latestCollectionIds ?? []).slice(0, 30),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };
}

export async function saveDraftStorefront(config: StorefrontConfig): Promise<{ syncedToCloud: boolean }> {
  writeLocalDraft(config);
  const user = auth.currentUser;
  if (!isUserAdmin(user) || !user) {
    return { syncedToCloud: false };
  }
  const path = 'storefront/draft';
  try {
    await setDoc(doc(db, 'storefront', 'draft'), sanitizeStorefrontPayload(config, user.uid));
    return { syncedToCloud: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function publishStorefront(config: StorefrontConfig): Promise<{ syncedToCloud: boolean }> {
  writeLocalDraft(config);
  writeLocalPublished(config);
  const user = auth.currentUser;
  if (!isUserAdmin(user) || !user) {
    return { syncedToCloud: false };
  }
  const payload = sanitizeStorefrontPayload(config, user.uid);
  try {
    await setDoc(doc(db, 'storefront', 'draft'), payload);
    await setDoc(doc(db, 'storefront', 'published'), payload);
    return { syncedToCloud: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'storefront/published');
  }
}

// === Products Firestore Operations ===
export async function fetchProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, 'products'), limit(100));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const items = snap.docs.map((d) => d.data() as Product);
      writeLocalProducts(items);
      return items;
    }
    return readLocalProducts();
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
    return readLocalProducts();
  }
}

export async function upsertProductInDb(product: Product, isNewDoc: boolean): Promise<{ syncedToCloud: boolean }> {
  const current = readLocalProducts();
  const next = isNewDoc
    ? [product, ...current.filter((p) => p.id !== product.id)]
    : current.map((p) => (p.id === product.id ? product : p));
  writeLocalProducts(next);

  const user = auth.currentUser;
  if (!isUserAdmin(user) || !user) {
    return { syncedToCloud: false };
  }

  const path = `products/${product.id}`;
  try {
    const existingSnap = await getDoc(doc(db, 'products', product.id));
    const createdAtValue =
      existingSnap.exists() && existingSnap.data()?.createdAt
        ? existingSnap.data().createdAt
        : serverTimestamp();

    const payload = {
      id: product.id,
      name: product.name.trim().slice(0, 120),
      description: product.description.trim().slice(0, 2000),
      category: product.category,
      isNew: Boolean(product.isNew),
      isBestSeller: Boolean(product.isBestSeller),
      price: Number(product.price),
      promoPrice:
        product.promoPrice && Number(product.promoPrice) > 0 && Number(product.promoPrice) < Number(product.price)
          ? Number(product.promoPrice)
          : null,
      images: product.images.slice(0, 10),
      views: {
        front: (product.views.front || product.images[0] || '').slice(0, 250000),
        back: (product.views.back || product.images[0] || '').slice(0, 250000),
        detail: (product.views.detail || product.images[0] || '').slice(0, 250000),
      },
      sizes: product.sizes.slice(0, 10),
      colors: product.colors.slice(0, 10),
      teamOrCollection: product.teamOrCollection.trim().slice(0, 100),
      season: product.season.trim().slice(0, 40),
      edition: product.edition.trim().slice(0, 60),
      stock: Math.max(0, Math.floor(Number(product.stock))),
      customizable: Boolean(product.customizable),
      customizationFee: Math.max(0, Number(product.customizationFee || 0)),
      sizeGuideType: product.sizeGuideType,
      createdAt: createdAtValue,
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'products', product.id), payload);
    return { syncedToCloud: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductInDb(productId: string): Promise<{ syncedToCloud: boolean }> {
  const current = readLocalProducts().filter((p) => p.id !== productId);
  writeLocalProducts(current);

  const user = auth.currentUser;
  if (!isUserAdmin(user) || !user) {
    return { syncedToCloud: false };
  }
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
    return { syncedToCloud: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedCatalogToFirestore(products: Product[]): Promise<void> {
  const user = auth.currentUser;
  if (!isUserAdmin(user)) return;
  try {
    const existing = await getDocs(query(collection(db, 'products'), limit(1)));
    if (!existing.empty) return;
    for (const product of products.slice(0, 10)) {
      await upsertProductInDb(product, false);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

// === Orders Operations ===
export async function createOrderInDb(order: Omit<Order, 'createdAt' | 'updatedAt'>): Promise<Order> {
  const nowIso = new Date().toISOString();
  const localOrder: Order = { ...order, createdAt: nowIso, updatedAt: nowIso };
  try {
    const raw = localStorage.getItem(LS_ORDERS_KEY);
    const prev = raw ? (JSON.parse(raw) as Order[]) : [];
    localStorage.setItem(LS_ORDERS_KEY, JSON.stringify([localOrder, ...prev].slice(0, 50)));
  } catch {
    // ignore
  }

  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return localOrder;
  }

  const path = `orders/${order.id}`;
  try {
    await setDoc(doc(db, 'orders', order.id), {
      userId: user.uid,
      customerEmail: order.customerEmail.slice(0, 160),
      customerName: order.customerName.slice(0, 120),
      shippingAddress: order.shippingAddress.slice(0, 300),
      city: order.city.slice(0, 80),
      postalCode: order.postalCode.slice(0, 20),
      phone: order.phone.slice(0, 30),
      items: order.items.slice(0, 30),
      subtotal: Number(order.subtotal),
      discount: Number(order.discount),
      total: Number(order.total),
      status: 'confirmed',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return localOrder;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserOrders(): Promise<Order[]> {
  let localOrders: Order[] = [];
  try {
    const raw = localStorage.getItem(LS_ORDERS_KEY);
    if (raw) localOrders = JSON.parse(raw) as Order[];
  } catch {
    localOrders = [];
  }

  const user = auth.currentUser;
  if (!user) return localOrders;

  const path = 'orders';
  try {
    const q = isUserAdmin(user)
      ? query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(50))
      : query(collection(db, 'orders'), where('userId', '==', user.uid), limit(50));
    const snap = await getDocs(q);
    const cloudOrders = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: data.userId,
        customerEmail: data.customerEmail,
        customerName: data.customerName,
        shippingAddress: data.shippingAddress,
        city: data.city,
        postalCode: data.postalCode,
        phone: data.phone,
        items: data.items,
        subtotal: data.subtotal,
        discount: data.discount,
        total: data.total,
        status: data.status,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : new Date().toISOString(),
      } as Order;
    });
    return cloudOrders.length > 0 ? cloudOrders : localOrders;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// === User Private Profile & Newsletter ===
export async function fetchUserPrivateProfile(uid: string): Promise<UserPrivateProfile | null> {
  const path = `users/${uid}/private/profile`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'profile'));
    if (snap.exists()) {
      return snap.data() as UserPrivateProfile;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserPrivateProfile(profile: UserPrivateProfile): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || user.uid !== profile.uid) return;
  const path = `users/${profile.uid}/private/profile`;
  try {
    await setDoc(doc(db, 'users', profile.uid, 'private', 'profile'), {
      uid: profile.uid,
      email: profile.email.slice(0, 160),
      displayName: (profile.displayName || '').slice(0, 120),
      phone: (profile.phone || '').slice(0, 30),
      address: (profile.address || '').slice(0, 300),
      city: (profile.city || '').slice(0, 80),
      postalCode: (profile.postalCode || '').slice(0, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function subscribeNewsletterInDb(email: string): Promise<{ syncedToCloud: boolean }> {
  try {
    const key = 'mt_newsletter_emails';
    const existing = JSON.parse(localStorage.getItem(key) || '[]') as string[];
    if (!existing.includes(email)) {
      localStorage.setItem(key, JSON.stringify([email, ...existing].slice(0, 50)));
    }
  } catch {
    // ignore
  }

  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return { syncedToCloud: false };
  }
  const subId = `sub_${user.uid}`;
  const path = `newsletter/${subId}`;
  try {
    await setDoc(doc(db, 'newsletter', subId), {
      userId: user.uid,
      email: email.trim().slice(0, 160),
      createdAt: serverTimestamp(),
    });
    return { syncedToCloud: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
