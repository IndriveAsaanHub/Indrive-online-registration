import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  User,
  type Auth,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocs,
  getDocFromServer,
  collection,
  onSnapshot,
  query,
  orderBy,
  where,
  limit,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  type Firestore,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type {
  ActivityPopupSettings,
  ChallengeStatus,
  LicenseType,
  OfficeLocation,
  PublicChallengeParticipant,
  QrPortalSettings,
  SocialPagesSettings,
  TopDriverItem,
  VehicleType,
  VipBookingItem,
  VipFastTrackSettings,
  VipServiceType,
} from './types';
import {
  DEFAULT_OFFICES,
  DEFAULT_QR_SETTINGS,
  DEFAULT_SOCIAL_PAGES,
  DEFAULT_VIP_SETTINGS,
} from './data/staticFallback';

export const OWNER_ADMIN_EMAIL = 'salaarmirza27@gmail.com';

export function isStaticHosting(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host.endsWith('.github.io') || window.location.protocol === 'file:';
}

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

let app: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;

try {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  const databaseId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId;
  dbInstance = databaseId ? getFirestore(app, databaseId) : getFirestore(app);
  authInstance = getAuth(app);
} catch {
  app = null;
  dbInstance = null;
  authInstance = null;
}

export const db = dbInstance as Firestore;
export const auth = authInstance as Auth;

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: authInstance?.currentUser?.uid,
      email: authInstance?.currentUser?.email,
      emailVerified: authInstance?.currentUser?.emailVerified,
      isAnonymous: authInstance?.currentUser?.isAnonymous,
      tenantId: authInstance?.currentUser?.tenantId,
      providerInfo:
        authInstance?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<boolean> {
  if (!dbInstance) return false;
  try {
    await getDocFromServer(doc(dbInstance, 'portal_config', 'public'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      return false;
    }
    return true;
  }
}

const adminGoogleProvider = new GoogleAuthProvider();
adminGoogleProvider.setCustomParameters({ prompt: 'select_account' });

const sheetsProvider = new GoogleAuthProvider();
sheetsProvider.addScope('https://www.googleapis.com/auth/spreadsheets');

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export function initGoogleAuth(
  onAuthSuccess?: (user: User, token: string | null) => void,
  onAuthFailure?: () => void
) {
  if (!authInstance) {
    if (onAuthFailure) onAuthFailure();
    return () => {};
  }
  return onAuthStateChanged(authInstance, (user: User | null) => {
    if (user) {
      if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
    } else if (!isSigningIn) {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
}

export async function verifyAdminAccess(user: User): Promise<boolean> {
  if (!user.emailVerified || !user.email) return false;
  if (user.email.toLowerCase() === OWNER_ADMIN_EMAIL) return true;
  if (!dbInstance) return false;
  try {
    const snap = await getDoc(doc(dbInstance, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const msg = err instanceof Error ? err.message : String(err);

  if (code === 'auth/unauthorized-domain' || msg.includes('auth/unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Domain "${host}" is not authorized in Firebase Auth yet. Add "${host}" under Firebase Console → Authentication → Settings → Authorized domains, then retry Google Sign-In.`;
  }
  if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed-by-user')) {
    return 'Google Sign-In popup was closed before completing.';
  }
  if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
    return 'Browser blocked the Google Sign-In popup. Please allow popups for this site and try again.';
  }
  return msg || 'Google Admin Sign-In failed.';
}

export async function signInAdminWithGoogle(): Promise<User> {
  if (!authInstance) {
    throw new Error('Firebase Auth is not initialized.');
  }
  try {
    isSigningIn = true;
    const result = await signInWithPopup(authInstance, adminGoogleProvider);
    const user = result.user;
    const authorized = await verifyAdminAccess(user);
    if (!authorized) {
      await authInstance.signOut();
      throw new Error(
        `Account "${user.email || 'unknown'}" is not authorized for admin access. Sign in with ${OWNER_ADMIN_EMAIL}.`
      );
    }
    return user;
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  } finally {
    isSigningIn = false;
  }
}

export async function googleSignInForSheets(): Promise<{
  user: User;
  accessToken: string;
}> {
  if (!authInstance) {
    throw new Error('Firebase Auth is not initialized.');
  }
  try {
    isSigningIn = true;
    const result = await signInWithPopup(authInstance, sheetsProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to obtain Google Sheets access token');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  } finally {
    isSigningIn = false;
  }
}

export function getCachedSheetsAccessToken(): string | null {
  return cachedAccessToken;
}

export async function signOutGoogle(): Promise<void> {
  if (authInstance) {
    await authInstance.signOut();
  }
  cachedAccessToken = null;
}

export function generateTrackingId(prefix: 'REG' | 'UNB' | 'TOP' | 'REF' | 'VIP'): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const code = Array.from(bytes)
    .map((b) => b.toString(36).toUpperCase())
    .join('')
    .replace(/[^A-Z0-9]/g, 'A')
    .slice(0, 6);
  return `${prefix}-${code}`;
}

function formatFirestoreTimestamp(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    try {
      return (val as Timestamp).toDate().toISOString();
    } catch {
      return new Date().toISOString();
    }
  }
  return new Date().toISOString();
}

export type FirestoreTopDriver = TopDriverItem;

export function subscribeToTopDrivers(
  onData: (drivers: FirestoreTopDriver[], isEmpty: boolean) => void,
  onFallback: () => void
): () => void {
  if (!dbInstance) {
    onFallback();
    return () => {};
  }
  const colPath = 'top_drivers';
  try {
    const q = query(
      collection(dbInstance, colPath),
      where('rank', '>=', 1),
      where('rank', '<=', 100),
      orderBy('rank', 'asc'),
      limit(20)
    );

    return onSnapshot(
      q,
      (snapshot) => {
        if (snapshot.empty) {
          onData([], true);
          return;
        }
        const list: FirestoreTopDriver[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            city: String(data.city || 'Lahore'),
            vehicle: (data.vehicle as VehicleType) || 'Bike',
            ridesCompleted: Number(data.ridesCompleted || 0),
            rating: Number(data.rating || 5),
            level: (data.level as FirestoreTopDriver['level']) || 'Gold',
            rank: Number(data.rank || 1),
            avatarUrl: data.avatarUrl ? String(data.avatarUrl) : undefined,
          };
        });
        onData(list, false);
      },
      () => {
        onFallback();
      }
    );
  } catch {
    onFallback();
    return () => {};
  }
}

export async function fetchTopDriversFirestore(): Promise<TopDriverItem[]> {
  if (!dbInstance) return [];
  try {
    const q = query(
      collection(dbInstance, 'top_drivers'),
      where('rank', '>=', 1),
      where('rank', '<=', 100),
      orderBy('rank', 'asc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        city: String(data.city || 'Lahore'),
        vehicle: (data.vehicle as VehicleType) || 'Bike',
        ridesCompleted: Number(data.ridesCompleted || 0),
        rating: Number(data.rating || 5),
        level: (data.level as TopDriverItem['level']) || 'Gold',
        rank: Number(data.rank || 1),
        avatarUrl: data.avatarUrl ? String(data.avatarUrl) : undefined,
      };
    });
  } catch {
    return [];
  }
}

export async function syncDriverToFirestore(driver: FirestoreTopDriver): Promise<void> {
  if (!dbInstance) throw new Error('Firestore not initialized');
  const colPath = 'top_drivers';
  try {
    await setDoc(doc(dbInstance, colPath, driver.id), {
      name: driver.name.trim().slice(0, 60),
      city: (driver.city.trim() || 'Lahore').slice(0, 40),
      vehicle: driver.vehicle,
      ridesCompleted: Math.max(0, Math.min(100000, Math.round(driver.ridesCompleted))),
      rating: Math.max(1, Math.min(5, Number(driver.rating))),
      level: driver.level,
      rank: Math.max(1, Math.min(100, Math.round(driver.rank))),
      ...(driver.avatarUrl ? { avatarUrl: driver.avatarUrl.slice(0, 300) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${colPath}/${driver.id}`);
  }
}

export async function deleteDriverFromFirestore(driverId: string): Promise<void> {
  if (!dbInstance) throw new Error('Firestore not initialized');
  const colPath = 'top_drivers';
  try {
    await deleteDoc(doc(dbInstance, colPath, driverId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colPath}/${driverId}`);
  }
}

export interface PortalPublicConfigData {
  whatsappNumber: string;
  activityPopups: ActivityPopupSettings;
  offices?: OfficeLocation[];
  qrConfig?: QrPortalSettings;
  socialPages?: SocialPagesSettings;
  vipSettings?: VipFastTrackSettings;
}

function sanitizeOfficesInput(raw: unknown): OfficeLocation[] {
  if (!Array.isArray(raw)) return DEFAULT_OFFICES;
  const cleaned = raw
    .slice(0, 20)
    .map((item, idx): OfficeLocation | null => {
      if (!item || typeof item !== 'object') return null;
      const o = item as Record<string, unknown>;
      const name = String(o.name || '').trim().slice(0, 100);
      const address = String(o.address || '').trim().slice(0, 240);
      if (!name || !address) return null;
      const cleanId =
        String(o.id || `office-${idx + 1}`)
          .trim()
          .replace(/[^a-zA-Z0-9_-]/g, '-')
          .slice(0, 60) || `office-${idx + 1}`;
      return {
        id: cleanId,
        name,
        area: String(o.area || '').trim().slice(0, 100),
        address,
        landmark: String(o.landmark || '').trim().slice(0, 140),
        timings: String(o.timings || 'Mon – Sat · 10:00 AM – 7:00 PM').trim().slice(0, 100),
        gps: String(o.gps || '').trim().slice(0, 60),
        phone: String(o.phone || '+923001234567').trim().slice(0, 30),
        mapsUrl: String(o.mapsUrl || 'https://maps.google.com/?q=Lahore').trim().slice(0, 400),
        customQrUrl: String(o.customQrUrl || '').trim().slice(0, 400),
      };
    })
    .filter((item): item is OfficeLocation => item !== null);
  return cleaned.length > 0 ? cleaned : DEFAULT_OFFICES;
}

function sanitizeQrConfigInput(raw: unknown): QrPortalSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_QR_SETTINGS;
  const obj = raw as Record<string, unknown>;
  return {
    enabled: typeof obj.enabled === 'boolean' ? obj.enabled : DEFAULT_QR_SETTINGS.enabled,
    showOnOfficeCards:
      typeof obj.showOnOfficeCards === 'boolean'
        ? obj.showOnOfficeCards
        : DEFAULT_QR_SETTINGS.showOnOfficeCards,
    defaultRegistrationUrl: String(
      obj.defaultRegistrationUrl ?? DEFAULT_QR_SETTINGS.defaultRegistrationUrl
    )
      .trim()
      .slice(0, 400),
    registrationLabel: String(
      obj.registrationLabel ?? DEFAULT_QR_SETTINGS.registrationLabel ?? 'Direct Registration QR'
    )
      .trim()
      .slice(0, 100),
  };
}

function sanitizeSocialPagesInput(raw: unknown): SocialPagesSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_SOCIAL_PAGES;
  const obj = raw as Record<string, unknown>;
  const sanitizeOne = (src: unknown, fallback: SocialPagesSettings['tiktok']) => {
    if (!src || typeof src !== 'object') return fallback;
    const s = src as Record<string, unknown>;
    return {
      enabled: typeof s.enabled === 'boolean' ? s.enabled : fallback.enabled,
      pageName: (String(s.pageName || '').trim() || fallback.pageName).slice(0, 80),
      handle: (String(s.handle || '').trim() || fallback.handle).slice(0, 80),
      url: (String(s.url || '').trim() || fallback.url).slice(0, 400),
      tagline: String(s.tagline ?? fallback.tagline).trim().slice(0, 240),
      followersText: String(s.followersText ?? fallback.followersText).trim().slice(0, 80),
      highlightText: String(s.highlightText ?? fallback.highlightText).trim().slice(0, 80),
    };
  };
  return {
    tiktok: sanitizeOne(obj.tiktok, DEFAULT_SOCIAL_PAGES.tiktok),
    facebook: sanitizeOne(obj.facebook, DEFAULT_SOCIAL_PAGES.facebook),
  };
}

function isAllowedWebhookUrlString(raw: string): boolean {
  if (!raw) return true;
  return /^https:\/\/(script\.google\.com|docs\.google\.com|hooks\.zapier\.com|hook\.[a-z0-9-]+\.make\.com)\/.+/.test(
    raw
  );
}

function sanitizeVipSettingsInput(raw: unknown): VipFastTrackSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_VIP_SETTINGS;
  const obj = raw as Record<string, unknown>;
  const rawWebhook = String(obj.sheetWebhookUrl ?? '')
    .replace(/[\r\n]+/g, '')
    .trim()
    .slice(0, 800);
  const rawSheetUrl = String(obj.googleSheetUrl ?? '')
    .replace(/[\r\n]+/g, '')
    .trim()
    .slice(0, 600);
  return {
    enabled: typeof obj.enabled === 'boolean' ? obj.enabled : DEFAULT_VIP_SETTINGS.enabled,
    autoSyncSheet:
      typeof obj.autoSyncSheet === 'boolean'
        ? obj.autoSyncSheet
        : DEFAULT_VIP_SETTINGS.autoSyncSheet,
    sheetWebhookUrl: isAllowedWebhookUrlString(rawWebhook) ? rawWebhook : '',
    googleSheetUrl:
      rawSheetUrl === '' || /^https:\/\/(docs|sheets)\.google\.com\/.+/.test(rawSheetUrl)
        ? rawSheetUrl
        : '',
    headline: String(obj.headline ?? '').trim().slice(0, 160),
    urgencyLine: String(obj.urgencyLine ?? '').trim().slice(0, 260),
    submitButtonText: String(obj.submitButtonText ?? '').trim().slice(0, 100),
  };
}

function mapPortalPublicDoc(data: Record<string, unknown>): PortalPublicConfigData {
  return {
    whatsappNumber: String(data.whatsappNumber || '923001234567'),
    activityPopups: data.activityPopups as ActivityPopupSettings,
    offices: data.offices ? sanitizeOfficesInput(data.offices) : undefined,
    qrConfig: data.qrConfig ? sanitizeQrConfigInput(data.qrConfig) : undefined,
    socialPages: data.socialPages ? sanitizeSocialPagesInput(data.socialPages) : undefined,
    vipSettings: data.vipSettings ? sanitizeVipSettingsInput(data.vipSettings) : undefined,
  };
}

export async function fetchPortalPublicConfig(): Promise<PortalPublicConfigData | null> {
  if (!dbInstance) return null;
  try {
    const snap = await getDoc(doc(dbInstance, 'portal_config', 'public'));
    if (!snap.exists()) return null;
    return mapPortalPublicDoc(snap.data() as Record<string, unknown>);
  } catch {
    return null;
  }
}

export function subscribeToPortalPublicConfig(
  onData: (config: PortalPublicConfigData) => void
): () => void {
  if (!dbInstance) return () => {};
  try {
    return onSnapshot(
      doc(dbInstance, 'portal_config', 'public'),
      (snap) => {
        if (!snap.exists()) return;
        onData(mapPortalPublicDoc(snap.data() as Record<string, unknown>));
      },
      () => {
        // Ignore transient offline errors; initial fallback stays active
      }
    );
  } catch {
    return () => {};
  }
}

export async function savePortalPublicConfig(
  whatsappNumber: string,
  activityPopups: ActivityPopupSettings,
  extras?: {
    offices?: OfficeLocation[];
    qrConfig?: QrPortalSettings;
    socialPages?: SocialPagesSettings;
    vipSettings?: VipFastTrackSettings;
  }
): Promise<void> {
  if (!dbInstance) throw new Error('Firestore not initialized');
  const cleanWa = whatsappNumber.replace(/[^0-9]/g, '').slice(0, 20);
  const safeWa = cleanWa.length >= 7 ? cleanWa : '923001234567';
  const names = (activityPopups.customNames || [])
    .map((n) => n.trim())
    .filter(Boolean)
    .slice(0, 50);
  const cities = (activityPopups.customCities || [])
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 50);

  let currentExisting: PortalPublicConfigData | null = null;
  if (!extras?.offices || !extras?.qrConfig || !extras?.socialPages || !extras?.vipSettings) {
    currentExisting = await fetchPortalPublicConfig().catch(() => null);
  }

  const officesToSave = sanitizeOfficesInput(
    extras?.offices ?? currentExisting?.offices ?? DEFAULT_OFFICES
  ).map((o) => ({
    id: o.id,
    name: o.name,
    area: o.area,
    address: o.address,
    landmark: o.landmark,
    timings: o.timings,
    gps: o.gps,
    phone: o.phone,
    mapsUrl: o.mapsUrl,
    customQrUrl: o.customQrUrl || '',
  }));

  const qrToSave = sanitizeQrConfigInput(
    extras?.qrConfig ?? currentExisting?.qrConfig ?? DEFAULT_QR_SETTINGS
  );

  const socialToSave = sanitizeSocialPagesInput(
    extras?.socialPages ?? currentExisting?.socialPages ?? DEFAULT_SOCIAL_PAGES
  );

  const vipToSave = sanitizeVipSettingsInput(
    extras?.vipSettings ?? currentExisting?.vipSettings ?? DEFAULT_VIP_SETTINGS
  );

  try {
    await setDoc(doc(dbInstance, 'portal_config', 'public'), {
      whatsappNumber: safeWa,
      activityPopups: {
        enabled: Boolean(activityPopups.enabled),
        intervalSeconds: Math.max(4, Math.min(120, Math.round(activityPopups.intervalSeconds || 9))),
        durationSeconds: Math.max(3, Math.min(20, Math.round(activityPopups.durationSeconds || 5))),
        enabledTypes: (Array.isArray(activityPopups.enabledTypes)
          ? activityPopups.enabledTypes.map(String)
          : []
        ).slice(0, 5),
        customNames: names.length > 0 ? names : ['Ahmad'],
        customCities: cities.length > 0 ? cities : ['Lahore'],
      },
      offices: officesToSave,
      qrConfig: {
        enabled: qrToSave.enabled,
        showOnOfficeCards: qrToSave.showOnOfficeCards,
        defaultRegistrationUrl: qrToSave.defaultRegistrationUrl,
        registrationLabel: qrToSave.registrationLabel || 'VIP Fast-Track Booking & Office QR',
      },
      socialPages: socialToSave,
      vipSettings: vipToSave,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'portal_config/public');
  }
}

export interface PortalAdminMetaData {
  spreadsheetId: string;
  formWebhookUrl: string;
}

export async function fetchPortalAdminMeta(): Promise<PortalAdminMetaData> {
  if (!dbInstance) return { spreadsheetId: '', formWebhookUrl: '' };
  try {
    const snap = await getDoc(doc(dbInstance, 'portal_config', 'admin_meta'));
    if (!snap.exists()) return { spreadsheetId: '', formWebhookUrl: '' };
    const data = snap.data();
    return {
      spreadsheetId: String(data.spreadsheetId || ''),
      formWebhookUrl: String(data.formWebhookUrl || ''),
    };
  } catch {
    return { spreadsheetId: '', formWebhookUrl: '' };
  }
}

export async function savePortalAdminMeta(
  spreadsheetId: string,
  formWebhookUrl?: string
): Promise<void> {
  if (!dbInstance) throw new Error('Firestore not initialized');
  const payload: {
    spreadsheetId: string;
    formWebhookUrl?: string;
    updatedAt: ReturnType<typeof serverTimestamp>;
  } = {
    spreadsheetId: spreadsheetId.trim().slice(0, 120),
    updatedAt: serverTimestamp(),
  };
  if (formWebhookUrl && formWebhookUrl.trim()) {
    payload.formWebhookUrl = formWebhookUrl.trim().slice(0, 300);
  }
  try {
    await setDoc(doc(dbInstance, 'portal_config', 'admin_meta'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'portal_config/admin_meta');
  }
}

export async function fetchChallengeParticipantsFirestore(): Promise<PublicChallengeParticipant[]> {
  if (!dbInstance) return [];
  try {
    const q = query(
      collection(dbInstance, 'challenge_participants'),
      where('targetRides', '==', 100),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        firstName: String(data.firstName || 'Driver'),
        vehicle: (data.vehicle as VehicleType) || 'Bike',
        ridesCompleted: Number(data.ridesCompleted || 0),
        targetRides: 100,
        status: (data.status as ChallengeStatus) || 'Active',
      };
    });
  } catch {
    return [];
  }
}

export function subscribeToChallengeParticipants(
  onData: (participants: PublicChallengeParticipant[], isEmpty: boolean) => void
): () => void {
  if (!dbInstance) return () => {};
  try {
    const q = query(
      collection(dbInstance, 'challenge_participants'),
      where('targetRides', '==', 100),
      limit(25)
    );
    return onSnapshot(
      q,
      (snap) => {
        if (snap.empty) {
          onData([], true);
          return;
        }
        const list: PublicChallengeParticipant[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            firstName: String(data.firstName || 'Driver'),
            vehicle: (data.vehicle as VehicleType) || 'Bike',
            ridesCompleted: Number(data.ridesCompleted || 0),
            targetRides: 100,
            status: (data.status as ChallengeStatus) || 'Active',
          };
        });
        onData(list, false);
      },
      () => {
        // Ignore transient offline errors
      }
    );
  } catch {
    return () => {};
  }
}

export async function seedTopDriversFirestore(drivers: TopDriverItem[]): Promise<void> {
  for (const driver of drivers.slice(0, 10)) {
    await syncDriverToFirestore(driver);
  }
}

export async function seedChallengeParticipantsFirestore(
  participants: PublicChallengeParticipant[]
): Promise<void> {
  if (!dbInstance) throw new Error('Firestore not initialized');
  for (const p of participants.slice(0, 10)) {
    try {
      await setDoc(doc(dbInstance, 'challenge_participants', p.id), {
        firstName: p.firstName.trim().slice(0, 40) || 'Driver',
        vehicle: p.vehicle,
        ridesCompleted: Math.max(0, Math.min(500, Math.round(p.ridesCompleted))),
        targetRides: 100,
        status: p.status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `challenge_participants/${p.id}`);
    }
  }
}

export async function fetchChallengeParticipantByIdFirestore(
  id: string
): Promise<PublicChallengeParticipant | null> {
  if (!dbInstance) return null;
  try {
    const snap = await getDoc(doc(dbInstance, 'challenge_participants', id));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: snap.id,
      firstName: String(data.firstName || 'Driver'),
      vehicle: (data.vehicle as VehicleType) || 'Bike',
      ridesCompleted: Number(data.ridesCompleted || 0),
      targetRides: 100,
      status: (data.status as ChallengeStatus) || 'Active',
    };
  } catch {
    return null;
  }
}

export async function createChallengeParticipantFirestore(payload: {
  id: string;
  firstName: string;
  vehicle: VehicleType;
  ridesCompleted: number;
}): Promise<PublicChallengeParticipant> {
  if (!dbInstance) throw new Error('Firestore not initialized');
  const firstName = payload.firstName.trim().split(/\s+/)[0].slice(0, 40) || 'Driver';
  const ridesCompleted = Math.max(0, Math.min(60, Math.round(payload.ridesCompleted || 0)));
  try {
    await setDoc(doc(dbInstance, 'challenge_participants', payload.id), {
      firstName,
      vehicle: payload.vehicle,
      ridesCompleted,
      targetRides: 100,
      status: 'Active',
      updatedAt: serverTimestamp(),
    });
    return {
      id: payload.id,
      firstName,
      vehicle: payload.vehicle,
      ridesCompleted,
      targetRides: 100,
      status: 'Active',
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `challenge_participants/${payload.id}`
    );
  }
}

export async function updateChallengeParticipantFirestore(
  id: string,
  payload: {
    firstName: string;
    vehicle: VehicleType;
    ridesCompleted: number;
    status: ChallengeStatus;
  }
): Promise<void> {
  if (!dbInstance) throw new Error('Firestore not initialized');
  try {
    await setDoc(doc(dbInstance, 'challenge_participants', id), {
      firstName: payload.firstName.trim().slice(0, 40) || 'Driver',
      vehicle: payload.vehicle,
      ridesCompleted: Math.max(0, Math.min(500, Math.round(payload.ridesCompleted))),
      targetRides: 100,
      status: payload.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `challenge_participants/${id}`);
  }
}

export interface FirestoreRegistrationInput {
  id: string;
  fullName: string;
  whatsapp: string;
  vehicle: VehicleType;
  licenseType: LicenseType;
  city: string;
  notes?: string;
  cnicAttached?: string;
  vehicleDocsAttached?: string;
  licenseAttached?: string;
}

export async function createRegistrationFirestore(
  input: FirestoreRegistrationInput
): Promise<void> {
  if (!dbInstance) throw new Error('Firestore not initialized');
  const docData: Record<string, unknown> = {
    fullName: input.fullName.trim().slice(0, 80),
    whatsapp: input.whatsapp.trim().slice(0, 24),
    vehicle: input.vehicle,
    licenseType: input.licenseType,
    city: (input.city.trim() || 'Lahore').slice(0, 40),
    status: 'Pending Verification',
    sheetSynced: false,
    createdAt: serverTimestamp(),
  };
  if (input.notes?.trim()) docData.notes = input.notes.trim().slice(0, 300);
  if (input.cnicAttached?.trim()) docData.cnicAttached = input.cnicAttached.trim().slice(0, 120);
  if (input.vehicleDocsAttached?.trim()) {
    docData.vehicleDocsAttached = input.vehicleDocsAttached.trim().slice(0, 120);
  }
  if (input.licenseAttached?.trim()) {
    docData.licenseAttached = input.licenseAttached.trim().slice(0, 120);
  }

  try {
    await setDoc(doc(dbInstance, 'registrations', input.id), docData);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `registrations/${input.id}`);
  }
}

export interface FirestoreRegistrationRow {
  id: string;
  fullName: string;
  whatsapp: string;
  vehicle: VehicleType;
  licenseType: string;
  city: string;
  notes: string;
  cnicAttached: string;
  vehicleDocsAttached: string;
  licenseAttached: string;
  status: string;
  sheetSynced: boolean;
  createdAt: string;
}

export async function fetchRegistrationsFirestore(): Promise<FirestoreRegistrationRow[]> {
  if (!dbInstance) throw new Error('Firestore not initialized');
  try {
    const q = query(
      collection(dbInstance, 'registrations'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        fullName: String(data.fullName || ''),
        whatsapp: String(data.whatsapp || ''),
        vehicle: (data.vehicle as VehicleType) || 'Bike',
        licenseType: String(data.licenseType || 'Learner'),
        city: String(data.city || 'Lahore'),
        notes: String(data.notes || ''),
        cnicAttached: String(data.cnicAttached || 'Not attached'),
        vehicleDocsAttached: String(data.vehicleDocsAttached || 'Not attached'),
        licenseAttached: String(data.licenseAttached || 'Not attached'),
        status: String(data.status || 'Pending Verification'),
        sheetSynced: Boolean(data.sheetSynced),
        createdAt: formatFirestoreTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'registrations');
  }
}

export async function markRegistrationsSyncedFirestore(ids: string[]): Promise<void> {
  if (!dbInstance) throw new Error('Firestore not initialized');
  for (const id of ids) {
    try {
      await updateDoc(doc(dbInstance, 'registrations', id), { sheetSynced: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `registrations/${id}`);
    }
  }
}

export async function createUnblockRequestFirestore(input: {
  id: string;
  name: string;
  phone: string;
  reason: string;
  details?: string;
}): Promise<void> {
  if (!dbInstance) throw new Error('Firestore not initialized');
  const docData: Record<string, unknown> = {
    name: input.name.trim().slice(0, 80),
    phone: input.phone.trim().slice(0, 24),
    reason: input.reason.trim().slice(0, 60),
    status: 'Submitted for Review',
    createdAt: serverTimestamp(),
  };
  if (input.details?.trim()) {
    docData.details = input.details.trim().slice(0, 400);
  }
  try {
    await setDoc(doc(dbInstance, 'unblock_requests', input.id), docData);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `unblock_requests/${input.id}`);
  }
}

export async function fetchUnblockRequestsFirestore() {
  if (!dbInstance) throw new Error('Firestore not initialized');
  try {
    const q = query(
      collection(dbInstance, 'unblock_requests'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        phone: String(data.phone || ''),
        reason: String(data.reason || ''),
        details: String(data.details || ''),
        status: String(data.status || 'Submitted for Review'),
        createdAt: formatFirestoreTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'unblock_requests');
  }
}

export async function createTopupRequestFirestore(input: {
  id: string;
  name: string;
  phone: string;
  office: string;
  issue?: string;
}): Promise<void> {
  if (!dbInstance) throw new Error('Firestore not initialized');
  const docData: Record<string, unknown> = {
    name: input.name.trim().slice(0, 80),
    phone: input.phone.trim().slice(0, 24),
    office: input.office.trim().slice(0, 120),
    status: 'Office Visit Scheduled',
    createdAt: serverTimestamp(),
  };
  if (input.issue?.trim()) {
    docData.issue = input.issue.trim().slice(0, 400);
  }
  try {
    await setDoc(doc(dbInstance, 'topup_requests', input.id), docData);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `topup_requests/${input.id}`);
  }
}

export async function fetchTopupRequestsFirestore() {
  if (!dbInstance) throw new Error('Firestore not initialized');
  try {
    const q = query(
      collection(dbInstance, 'topup_requests'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        phone: String(data.phone || ''),
        office: String(data.office || ''),
        issue: String(data.issue || ''),
        status: String(data.status || 'Office Visit Scheduled'),
        createdAt: formatFirestoreTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'topup_requests');
  }
}

export async function createVipBookingFirestore(input: {
  id: string;
  name: string;
  phone: string;
  vehicle: VehicleType;
  service: VipServiceType;
  sheetAutoSent: boolean;
}): Promise<void> {
  if (!dbInstance) throw new Error('Firestore not initialized');
  try {
    await setDoc(doc(dbInstance, 'vip_bookings', input.id), {
      name: input.name.trim().slice(0, 80),
      phone: input.phone.trim().slice(0, 24),
      vehicle: input.vehicle,
      service: input.service,
      status: 'Booked (Pending Office Visit)',
      sheetAutoSent: Boolean(input.sheetAutoSent),
      sheetSynced: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `vip_bookings/${input.id}`);
  }
}

export async function fetchVipBookingsFirestore(): Promise<VipBookingItem[]> {
  if (!dbInstance) throw new Error('Firestore not initialized');
  try {
    const q = query(
      collection(dbInstance, 'vip_bookings'),
      orderBy('createdAt', 'desc'),
      limit(150)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        phone: String(data.phone || ''),
        vehicle: (data.vehicle as VehicleType) || 'Bike',
        service: (data.service as VipServiceType) || 'new_id',
        status: String(data.status || 'Booked (Pending Office Visit)'),
        sheetAutoSent: Boolean(data.sheetAutoSent),
        sheetSynced: Boolean(data.sheetSynced),
        createdAt: formatFirestoreTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'vip_bookings');
  }
}

export async function updateVipBookingFirestore(
  id: string,
  patch: { status?: string; sheetSynced?: boolean; sheetAutoSent?: boolean }
): Promise<void> {
  if (!dbInstance) throw new Error('Firestore not initialized');
  const payload: Record<string, unknown> = {};
  if (patch.status !== undefined) payload.status = patch.status.trim().slice(0, 60);
  if (patch.sheetSynced !== undefined) payload.sheetSynced = Boolean(patch.sheetSynced);
  if (patch.sheetAutoSent !== undefined) payload.sheetAutoSent = Boolean(patch.sheetAutoSent);
  if (Object.keys(payload).length === 0) return;
  try {
    await updateDoc(doc(dbInstance, 'vip_bookings', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `vip_bookings/${id}`);
  }
}

export async function markVipBookingsSyncedFirestore(ids: string[]): Promise<void> {
  if (!dbInstance) throw new Error('Firestore not initialized');
  for (const id of ids) {
    try {
      await updateDoc(doc(dbInstance, 'vip_bookings', id), { sheetSynced: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `vip_bookings/${id}`);
    }
  }
}
