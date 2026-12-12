import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dns from 'dns/promises';
import net from 'net';
import { fileURLToPath } from 'url';
import QRCode from 'qrcode';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type VehicleType = 'Bike' | 'Rickshaw' | 'Car';
type LicenseType = 'Permanent' | 'Learner' | 'Not Required';
type DriverLevel = 'Legend' | 'Platinum' | 'Gold' | 'Silver' | 'Bronze';
type ChallengeStatus = 'Active' | 'Gift Unlocked' | 'ID Promoted';
type AdminPermission =
  | 'view_registrations'
  | 'manage_drivers'
  | 'manage_campaigns'
  | 'manage_sheets'
  | 'manage_team';

type ActivityEventType =
  | 'registration_completed'
  | 'unblock_submitted'
  | 'id_unblocked'
  | 'topup_resolved'
  | 'challenge_joined';

interface ActivityPopupSettings {
  enabled: boolean;
  intervalSeconds: number;
  durationSeconds: number;
  enabledTypes: ActivityEventType[];
  customNames: string[];
  customCities: string[];
}

interface DriverRegistration {
  id: string;
  fullName: string;
  whatsapp: string;
  vehicle: VehicleType;
  licenseType: LicenseType;
  city: string;
  notes: string;
  cnicAttached: string;
  vehicleDocsAttached: string;
  licenseAttached: string;
  status: string;
  sheetSynced: boolean;
  createdAt: string;
}

interface UnblockTicket {
  id: string;
  name: string;
  phone: string;
  reason: string;
  details: string;
  status: string;
  createdAt: string;
}

interface TopupTicket {
  id: string;
  name: string;
  phone: string;
  office: string;
  issue: string;
  status: string;
  createdAt: string;
}

interface RefreshParticipant {
  id: string;
  name: string;
  phone: string;
  vehicle: VehicleType;
  ridesCompleted: number;
  targetRides: number;
  status: ChallengeStatus;
  createdAt: string;
}

interface TopDriver {
  id: string;
  name: string;
  city: string;
  vehicle: VehicleType;
  ridesCompleted: number;
  rating: number;
  level: DriverLevel;
  rank: number;
  avatarUrl?: string;
}

interface StaffAccount {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  permissions: AdminPermission[];
  createdAt: string;
}

interface AdminSecurityState {
  claimed: boolean;
  superAdminEmail: string;
  passwordHash: string;
  totpEnabled: boolean;
  totpSecretEncrypted: string;
  pendingTotpSecretEncrypted: string;
  lastTotpStep: number;
  recoveryCodeHashes: string[];
}

interface OfficeLocation {
  id: string;
  name: string;
  area: string;
  address: string;
  landmark: string;
  timings: string;
  gps: string;
  phone: string;
  mapsUrl: string;
  customQrUrl?: string;
}

interface QrPortalSettings {
  enabled: boolean;
  showOnOfficeCards: boolean;
  defaultRegistrationUrl: string;
  registrationLabel?: string;
}

interface SocialPageItem {
  enabled: boolean;
  pageName: string;
  handle: string;
  url: string;
  tagline: string;
  followersText: string;
  highlightText: string;
}

interface SocialPagesSettings {
  tiktok: SocialPageItem;
  facebook: SocialPageItem;
}

type VipServiceType = 'new_id' | 'id_unblock' | 'topup_setup';

interface VipBookingRecord {
  id: string;
  name: string;
  phone: string;
  vehicle: VehicleType;
  service: VipServiceType;
  status: string;
  sheetAutoSent: boolean;
  sheetSynced: boolean;
  createdAt: string;
}

interface VipFastTrackSettings {
  enabled: boolean;
  autoSyncSheet: boolean;
  sheetWebhookUrl: string;
  googleSheetUrl?: string;
  headline?: string;
  urgencyLine?: string;
  submitButtonText?: string;
}

interface VaultSettings {
  whatsappNumber: string;
  spreadsheetId: string;
  formWebhookUrl: string;
  activityPopups: ActivityPopupSettings;
  offices: OfficeLocation[];
  qrConfig: QrPortalSettings;
  socialPages: SocialPagesSettings;
  vipSettings: VipFastTrackSettings;
}

const VALID_ACTIVITY_TYPES: ActivityEventType[] = [
  'registration_completed',
  'unblock_submitted',
  'id_unblocked',
  'topup_resolved',
  'challenge_joined',
];

const DEFAULT_ACTIVITY_POPUPS: ActivityPopupSettings = {
  enabled: true,
  intervalSeconds: 9,
  durationSeconds: 5,
  enabledTypes: [...VALID_ACTIVITY_TYPES],
  customNames: [
    'Ahmad',
    'Abdullah',
    'Bilal',
    'Usman',
    'Hamza',
    'Zeeshan',
    'Kamran',
    'Salman',
    'Adnan',
    'Rizwan',
    'Faisal',
    'Tariq',
    'Waqas',
    'Danish',
    'Asad',
    'Imran',
  ],
  customCities: [
    'Daroghawala, Lahore',
    'Johar Town, Lahore',
    'Thokar Niaz Baig',
    'Shalamar, Lahore',
    'Model Town, Lahore',
    'Gulberg, Lahore',
    'Mughalpura, Lahore',
    'Township, Lahore',
    'Iqbal Town, Lahore',
  ],
};

function sanitizeActivityPopups(raw: unknown, fallback: ActivityPopupSettings): ActivityPopupSettings {
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  const enabled = typeof obj.enabled === 'boolean' ? obj.enabled : fallback.enabled;
  const intervalRaw = Number(obj.intervalSeconds);
  const intervalSeconds = Number.isFinite(intervalRaw)
    ? Math.max(4, Math.min(120, Math.round(intervalRaw)))
    : fallback.intervalSeconds;
  const durationRaw = Number(obj.durationSeconds);
  const durationSeconds = Number.isFinite(durationRaw)
    ? Math.max(3, Math.min(20, Math.round(durationRaw)))
    : fallback.durationSeconds;

  const enabledTypes = Array.isArray(obj.enabledTypes)
    ? obj.enabledTypes
        .map(String)
        .filter((t): t is ActivityEventType => VALID_ACTIVITY_TYPES.includes(t as ActivityEventType))
    : fallback.enabledTypes;

  const sanitizeList = (arr: unknown, defaultList: string[], maxItems: number): string[] => {
    if (!Array.isArray(arr)) return defaultList;
    const cleaned = arr
      .map((item) => String(item || '').trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, maxItems);
    return cleaned.length > 0 ? cleaned : defaultList;
  };

  return {
    enabled,
    intervalSeconds,
    durationSeconds,
    enabledTypes: enabledTypes.length > 0 ? enabledTypes : fallback.enabledTypes,
    customNames: sanitizeList(obj.customNames, DEFAULT_ACTIVITY_POPUPS.customNames, 40),
    customCities: sanitizeList(obj.customCities, DEFAULT_ACTIVITY_POPUPS.customCities, 30),
  };
}

const DEFAULT_OFFICES_CONFIG: OfficeLocation[] = [
  {
    id: 'daroghawala',
    name: 'Daroghawala Hub (East Lahore)',
    area: 'Daroghawala Chowk, GT Road',
    address: 'Shop 14, Al-Makkah Plaza, Main GT Road Daroghawala Chowk, Lahore',
    landmark: 'Near Orange Line Salamatpura Station',
    timings: 'Mon – Sat · 10:00 AM – 7:00 PM',
    gps: '31.5916, 74.4052',
    phone: '+923001234567',
    mapsUrl: 'https://maps.google.com/?q=31.5916,74.4052',
    customQrUrl: '',
  },
  {
    id: 'thokar',
    name: 'Thokar / Johar Town Hub (South Lahore)',
    area: 'Thokar Niaz Baig / Johar Town',
    address: 'Office 203, 2nd Floor, Al-Madina Arcade, Canal Bank Road Thokar, Lahore',
    landmark: 'Near Thokar Flyover & EME Society',
    timings: 'Mon – Sat · 10:00 AM – 7:00 PM',
    gps: '31.4815, 74.2818',
    phone: '+923001234567',
    mapsUrl: 'https://maps.google.com/?q=31.4815,74.2818',
    customQrUrl: '',
  },
];

const DEFAULT_QR_CONFIG: QrPortalSettings = {
  enabled: true,
  showOnOfficeCards: true,
  defaultRegistrationUrl: 'https://indriveasaanhub.github.io/Indrive-online-registration/#vip-fast-track',
  registrationLabel: 'VIP Fast-Track Booking & Office QR',
};

const DEFAULT_VIP_SETTINGS: VipFastTrackSettings = {
  enabled: true,
  autoSyncSheet: true,
  sheetWebhookUrl: '',
  googleSheetUrl: '',
  headline: '',
  urgencyLine: '',
  submitButtonText: '',
};

const DEFAULT_SOCIAL_PAGES_CONFIG: SocialPagesSettings = {
  tiktok: {
    enabled: true,
    pageName: 'inDrive AsaanHub Official',
    handle: '@indrive.asaanhub',
    url: 'https://www.tiktok.com/@indrive.asaanhub',
    tagline:
      'Daily driver bonus guides, 100-rides winners, aur instant registration tutorials dekhne ke liye TikTok par follow karein.',
    followersText: '12.4K+ Drivers & Followers',
    highlightText: 'Daily Bonus & App Guide Videos',
  },
  facebook: {
    enabled: true,
    pageName: 'inDrive AsaanHub Lahore',
    handle: 'inDrive AsaanHub',
    url: 'https://www.facebook.com/inDriveAsaanHub',
    tagline:
      'Lahore office timings, ID unblock announcements, aur daily driver support updates ke liye hamara Facebook page like & follow karein.',
    followersText: '18.5K+ Driver Community',
    highlightText: 'Live Office Updates & Alerts',
  },
};

function sanitizeOffices(raw: unknown, fallback: OfficeLocation[]): OfficeLocation[] {
  if (!Array.isArray(raw)) return fallback;
  const cleaned = raw
    .slice(0, 20)
    .map((item, idx): OfficeLocation | null => {
      if (!item || typeof item !== 'object') return null;
      const o = item as Record<string, unknown>;
      const name = String(o.name || '').trim().slice(0, 100);
      const address = String(o.address || '').trim().slice(0, 240);
      if (!name || !address) return null;
      const id =
        String(o.id || `office-${idx + 1}`)
          .trim()
          .replace(/[^a-zA-Z0-9_-]/g, '-')
          .slice(0, 60) || `office-${idx + 1}`;
      return {
        id,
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
    .filter((o): o is OfficeLocation => o !== null);
  return cleaned.length > 0 ? cleaned : fallback;
}

function sanitizeQrConfig(raw: unknown, fallback: QrPortalSettings): QrPortalSettings {
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  return {
    enabled: typeof obj.enabled === 'boolean' ? obj.enabled : fallback.enabled,
    showOnOfficeCards:
      typeof obj.showOnOfficeCards === 'boolean'
        ? obj.showOnOfficeCards
        : fallback.showOnOfficeCards,
    defaultRegistrationUrl: String(
      obj.defaultRegistrationUrl ?? fallback.defaultRegistrationUrl
    )
      .trim()
      .slice(0, 400),
    registrationLabel: String(obj.registrationLabel ?? fallback.registrationLabel ?? '')
      .trim()
      .slice(0, 100),
  };
}

function sanitizeSocialPages(raw: unknown, fallback: SocialPagesSettings): SocialPagesSettings {
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  const sanitizeOne = (src: unknown, base: SocialPageItem): SocialPageItem => {
    if (!src || typeof src !== 'object') return base;
    const s = src as Record<string, unknown>;
    return {
      enabled: typeof s.enabled === 'boolean' ? s.enabled : base.enabled,
      pageName: (String(s.pageName || '').trim() || base.pageName).slice(0, 80),
      handle: (String(s.handle || '').trim() || base.handle).slice(0, 80),
      url: (String(s.url || '').trim() || base.url).slice(0, 400),
      tagline: String(s.tagline ?? base.tagline).trim().slice(0, 240),
      followersText: String(s.followersText ?? base.followersText).trim().slice(0, 80),
      highlightText: String(s.highlightText ?? base.highlightText).trim().slice(0, 80),
    };
  };
  return {
    tiktok: sanitizeOne(obj.tiktok, fallback.tiktok),
    facebook: sanitizeOne(obj.facebook, fallback.facebook),
  };
}

function sanitizeVipSettings(raw: unknown, fallback: VipFastTrackSettings): VipFastTrackSettings {
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  const rawSheetUrl = String(obj.googleSheetUrl ?? fallback.googleSheetUrl ?? '').trim().slice(0, 400);
  return {
    enabled: typeof obj.enabled === 'boolean' ? obj.enabled : fallback.enabled,
    autoSyncSheet:
      typeof obj.autoSyncSheet === 'boolean' ? obj.autoSyncSheet : fallback.autoSyncSheet,
    sheetWebhookUrl: String(obj.sheetWebhookUrl ?? fallback.sheetWebhookUrl ?? '')
      .trim()
      .slice(0, 350),
    googleSheetUrl:
      rawSheetUrl === '' || /^https:\/\/docs\.google\.com\/spreadsheets\/.+/.test(rawSheetUrl)
        ? rawSheetUrl
        : fallback.googleSheetUrl || '',
    headline: String(obj.headline ?? fallback.headline ?? '').trim().slice(0, 160),
    urgencyLine: String(obj.urgencyLine ?? fallback.urgencyLine ?? '').trim().slice(0, 260),
    submitButtonText: String(obj.submitButtonText ?? fallback.submitButtonText ?? '')
      .trim()
      .slice(0, 100),
  };
}

interface VaultStore {
  registrations: DriverRegistration[];
  unblockRequests: UnblockTicket[];
  topupRequests: TopupTicket[];
  vipBookings: VipBookingRecord[];
  refreshParticipants: RefreshParticipant[];
  topDrivers: TopDriver[];
  settings: VaultSettings;
  adminSecurity: AdminSecurityState;
  staffAccounts: StaffAccount[];
}

interface SessionPayload {
  sub: string;
  email: string;
  role: 'super_admin' | 'staff';
  permissions: AdminPermission[];
  purpose: 'admin_session' | 'admin_login_2fa';
  exp: number;
}

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'indrive-store.json');
const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

function getVaultKey(): Buffer {
  const raw = process.env.VAULT_ENCRYPTION_KEY?.trim() || process.env.APP_URL?.trim() || __dirname;
  return crypto.scryptSync(raw, 'iah-vault-salt-v1', 32);
}

function encryptSecret(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getVaultKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptSecret(payload: string): string {
  const parts = payload.split(':');
  if (parts.length !== 3) throw new Error('Invalid encrypted payload');
  const [ivHex, tagHex, dataHex] = parts;
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    getVaultKey(),
    Buffer.from(ivHex, 'hex')
  );
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function base32Decode(str: string): Buffer {
  const clean = str.toUpperCase().replace(/=+$/, '').replace(/\s+/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function computeHotp(secretBytes: Buffer, counter: number): string {
  const buf = Buffer.alloc(8);
  let tmp = counter;
  for (let i = 7; i >= 0; i--) {
    buf[i] = tmp & 0xff;
    tmp = Math.floor(tmp / 256);
  }
  const hmac = crypto.createHmac('sha1', secretBytes).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const codeInt =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(codeInt % 1000000).padStart(6, '0');
}

function verifyTotp(
  secretBase32: string,
  token: string,
  lastStep: number
): { valid: boolean; step: number } {
  const cleanToken = token.trim();
  if (!/^\d{6}$/.test(cleanToken)) return { valid: false, step: -1 };
  const secretBytes = base32Decode(secretBase32);
  const currentStep = Math.floor(Date.now() / 30000);
  for (const delta of [-1, 0, 1]) {
    const step = currentStep + delta;
    if (step <= lastStep) continue;
    const expected = computeHotp(secretBytes, step);
    if (crypto.timingSafeEqual(Buffer.from(cleanToken), Buffer.from(expected))) {
      return { valid: true, step };
    }
  }
  return { valid: false, step: -1 };
}

function signToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function createInitialStore(): VaultStore {
  return {
    registrations: [
      {
        id: 'REG-1001',
        fullName: 'Muhammad Bilal',
        whatsapp: '923001122334',
        vehicle: 'Bike',
        licenseType: 'Learner',
        city: 'Lahore (Daroghawala)',
        notes: 'Honda CD-70 2024',
        cnicAttached: 'cnic_front_back.jpg',
        vehicleDocsAttached: 'bike_registration.jpg',
        licenseAttached: 'learner_permit.jpg',
        status: 'Verified & Active',
        sheetSynced: true,
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
    ],
    unblockRequests: [
      {
        id: 'UNB-1001',
        name: 'Usman Tariq',
        phone: '923214455667',
        reason: 'selfie_blur',
        details: 'CNIC selfie verification failed due to night glare.',
        status: 'Under Manual Review',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
    ],
    topupRequests: [],
    vipBookings: [],
    refreshParticipants: [
      {
        id: 'REF-101',
        name: 'Hamza Raza',
        phone: '923015566778',
        vehicle: 'Car',
        ridesCompleted: 100,
        targetRides: 100,
        status: 'Gift Unlocked',
        createdAt: new Date(Date.now() - 86400000 * 6).toISOString(),
      },
      {
        id: 'REF-102',
        name: 'Faisal Nadeem',
        phone: '923338899001',
        vehicle: 'Bike',
        ridesCompleted: 86,
        targetRides: 100,
        status: 'Active',
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      },
      {
        id: 'REF-103',
        name: 'Salman Yousaf',
        phone: '923124455990',
        vehicle: 'Rickshaw',
        ridesCompleted: 64,
        targetRides: 100,
        status: 'Active',
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      },
    ],
    topDrivers: [
      {
        id: 'drv-1',
        name: 'Zeeshan Ali',
        city: 'Lahore · Johar Town',
        vehicle: 'Car',
        ridesCompleted: 482,
        rating: 4.98,
        level: 'Legend',
        rank: 1,
        avatarUrl: '/src/assets/images/driver_avatar_1_1795823872258.jpg',
      },
      {
        id: 'drv-2',
        name: 'Kamran Bhatti',
        city: 'Lahore · Daroghawala',
        vehicle: 'Bike',
        ridesCompleted: 439,
        rating: 4.95,
        level: 'Legend',
        rank: 2,
        avatarUrl: '/src/assets/images/driver_avatar_2_1795823873025.jpg',
      },
      {
        id: 'drv-3',
        name: 'Asadullah Khan',
        city: 'Lahore · Thokar',
        vehicle: 'Car',
        ridesCompleted: 394,
        rating: 4.93,
        level: 'Platinum',
        rank: 3,
        avatarUrl: '/src/assets/images/driver_avatar_3_1795823872022.jpg',
      },
      {
        id: 'drv-4',
        name: 'Shahid Mahmood',
        city: 'Lahore · Shalamar',
        vehicle: 'Rickshaw',
        ridesCompleted: 358,
        rating: 4.91,
        level: 'Platinum',
        rank: 4,
      },
      {
        id: 'drv-5',
        name: 'Adnan Malik',
        city: 'Lahore · Model Town',
        vehicle: 'Bike',
        ridesCompleted: 325,
        rating: 4.89,
        level: 'Gold',
        rank: 5,
      },
      {
        id: 'drv-6',
        name: 'Rizwan Qureshi',
        city: 'Lahore · Gulberg',
        vehicle: 'Car',
        ridesCompleted: 298,
        rating: 4.88,
        level: 'Gold',
        rank: 6,
      },
      {
        id: 'drv-7',
        name: 'Noman Sheikh',
        city: 'Lahore · Mughalpura',
        vehicle: 'Bike',
        ridesCompleted: 264,
        rating: 4.86,
        level: 'Gold',
        rank: 7,
      },
      {
        id: 'drv-8',
        name: 'Tariq Javed',
        city: 'Lahore · Township',
        vehicle: 'Rickshaw',
        ridesCompleted: 241,
        rating: 4.85,
        level: 'Silver',
        rank: 8,
      },
      {
        id: 'drv-9',
        name: 'Waqas Ahmad',
        city: 'Lahore · Iqbal Town',
        vehicle: 'Bike',
        ridesCompleted: 215,
        rating: 4.84,
        level: 'Silver',
        rank: 9,
      },
      {
        id: 'drv-10',
        name: 'Danish Siddiqui',
        city: 'Lahore · DHA Phase 3',
        vehicle: 'Car',
        ridesCompleted: 189,
        rating: 4.82,
        level: 'Bronze',
        rank: 10,
      },
    ],
      settings: {
      whatsappNumber: '923001234567',
      spreadsheetId: '',
      formWebhookUrl: '',
      activityPopups: { ...DEFAULT_ACTIVITY_POPUPS },
      offices: [...DEFAULT_OFFICES_CONFIG],
      qrConfig: { ...DEFAULT_QR_CONFIG },
      socialPages: { ...DEFAULT_SOCIAL_PAGES_CONFIG },
      vipSettings: { ...DEFAULT_VIP_SETTINGS },
    },
    adminSecurity: {
      claimed: false,
      superAdminEmail: '',
      passwordHash: '',
      totpEnabled: false,
      totpSecretEncrypted: '',
      pendingTotpSecretEncrypted: '',
      lastTotpStep: -1,
      recoveryCodeHashes: [],
    },
    staffAccounts: [],
  };
}

function loadStore(): VaultStore {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      const initial = createInitialStore();
      saveStore(initial);
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const wrapper = JSON.parse(raw) as { v: number; data: string };
    const decrypted = decryptSecret(wrapper.data);
    const parsed = JSON.parse(decrypted) as VaultStore;
    if (!Array.isArray(parsed.vipBookings)) {
      parsed.vipBookings = [];
    }
    if (!parsed.settings) {
      parsed.settings = {
        whatsappNumber: '923001234567',
        spreadsheetId: '',
        formWebhookUrl: '',
        activityPopups: { ...DEFAULT_ACTIVITY_POPUPS },
        offices: [...DEFAULT_OFFICES_CONFIG],
        qrConfig: { ...DEFAULT_QR_CONFIG },
        socialPages: { ...DEFAULT_SOCIAL_PAGES_CONFIG },
        vipSettings: { ...DEFAULT_VIP_SETTINGS },
      };
    } else {
      parsed.settings.activityPopups = sanitizeActivityPopups(
        parsed.settings.activityPopups,
        DEFAULT_ACTIVITY_POPUPS
      );
      parsed.settings.offices = sanitizeOffices(parsed.settings.offices, DEFAULT_OFFICES_CONFIG);
      parsed.settings.qrConfig = sanitizeQrConfig(parsed.settings.qrConfig, DEFAULT_QR_CONFIG);
      parsed.settings.socialPages = sanitizeSocialPages(
        parsed.settings.socialPages,
        DEFAULT_SOCIAL_PAGES_CONFIG
      );
      parsed.settings.vipSettings = sanitizeVipSettings(
        parsed.settings.vipSettings,
        DEFAULT_VIP_SETTINGS
      );
    }
    return parsed;
  } catch {
    const initial = createInitialStore();
    saveStore(initial);
    return initial;
  }
}

function saveStore(store: VaultStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const encrypted = encryptSecret(JSON.stringify(store));
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify({ v: 1, data: encrypted }), { mode: 0o600 });
  fs.renameSync(tmpPath, STORE_PATH);
}

let store = loadStore();

function normalizePakistaniPhone(raw: string): string | null {
  const digits = raw.replace(/[\s\-()+]/g, '');
  if (/^03\d{9}$/.test(digits)) return `92${digits.slice(1)}`;
  if (/^923\d{9}$/.test(digits)) return digits;
  if (/^3\d{9}$/.test(digits)) return `92${digits}`;
  return null;
}

function firstNameOnly(fullName: string): string {
  const clean = fullName.trim().split(/\s+/)[0] || 'Driver';
  return clean.slice(0, 30);
}

function isPrivateOrBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 127) return true;
    if (parts[0] === 10) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 0) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) return true;
    if (lower.startsWith('::ffff:')) {
      return isPrivateOrBlockedIp(lower.replace('::ffff:', ''));
    }
    return false;
  }
  return true;
}

async function validateWebhookUrl(rawUrl: string): Promise<{ ok: boolean; normalized: string; error?: string }> {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { ok: true, normalized: '' };

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, normalized: '', error: 'Invalid webhook URL format.' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, normalized: '', error: 'Webhook URL must use HTTPS.' };
  }

  const host = parsed.hostname.toLowerCase();
  const isAllowedHost =
    host === 'script.google.com' ||
    host === 'docs.google.com' ||
    host === 'hooks.zapier.com' ||
    /^hook\.[a-z0-9-]+\.make\.com$/.test(host);

  if (!isAllowedHost) {
    return {
      ok: false,
      normalized: '',
      error: 'Webhook host must be script.google.com, docs.google.com, hooks.zapier.com, or hook.*.make.com.',
    };
  }

  try {
    const records = await dns.lookup(host, { all: true });
    if (!records.length || records.some((r) => isPrivateOrBlockedIp(r.address))) {
      return { ok: false, normalized: '', error: 'Webhook resolved to a blocked address.' };
    }
  } catch {
    return { ok: false, normalized: '', error: 'Could not verify webhook hostname.' };
  }

  return { ok: true, normalized: parsed.toString() };
}

// Rate limiters & login lockout maps
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const loginFailures = new Map<string, { attempts: number; lockedUntil: number }>();

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

function createRateLimiter(windowMs: number, maxRequests: number, keyPrefix: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${keyPrefix}:${getClientIp(req)}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
      return;
    }
    bucket.count += 1;
    next();
  };
}

interface AuthedRequest extends Request {
  adminSession?: SessionPayload;
}

function requireAdminAuth(requiredPerm?: AdminPermission) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const token = authHeader.slice(7).trim();
    const payload = verifyToken(token);
    if (!payload || payload.purpose !== 'admin_session') {
      res.status(401).json({ error: 'Invalid or expired admin session.' });
      return;
    }
    if (
      requiredPerm &&
      payload.role !== 'super_admin' &&
      !payload.permissions.includes(requiredPerm)
    ) {
      res.status(403).json({ error: 'Insufficient permissions for this operation.' });
      return;
    }
    req.adminSession = payload;
    next();
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  // Hardened Security Headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://www.gstatic.com https://accounts.google.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob: https://*.googleusercontent.com https://*.gstatic.com",
        "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://sheets.googleapis.com https://accounts.google.com https://apis.google.com",
        "frame-src 'self' https://accounts.google.com https://*.firebaseapp.com",
        "object-src 'none'",
        "base-uri 'self'",
      ].join('; ')
    );
    next();
  });

  const apiLimiter = createRateLimiter(60_000, 120, 'api');
  const submitLimiter = createRateLimiter(15 * 60_000, 25, 'submit');
  app.use('/api', apiLimiter);

  const getPublicOrigin = (req: Request): string => {
    const envUrl = process.env.APP_URL?.trim();
    if (envUrl && /^https?:\/\//i.test(envUrl) && !envUrl.includes('MY_APP_URL')) {
      return envUrl.replace(/\/+$/, '');
    }
    const host = req.get('host');
    if (host) {
      return `${req.protocol}://${host}`;
    }
    return 'http://localhost:3000';
  };

  const getLahoreOfficesData = () => {
    const cleanPhone = `+${store.settings.whatsappNumber}`;
    const waUrl = `https://wa.me/${store.settings.whatsappNumber}`;
    return [
      {
        id: 'daroghawala',
        name: 'inDrive AsaanHub – Daroghawala Hub (East Lahore Office)',
        area: 'Daroghawala Chowk, GT Road, East Lahore',
        streetAddress:
          'Shop 14, Al-Makkah Plaza, Main GT Road Daroghawala Chowk, Near Orange Line Salamatpura Station',
        city: 'Lahore',
        region: 'Punjab',
        postalCode: '54840',
        country: 'PK',
        gps: { lat: 31.5916, lng: 74.4052 },
        timings: 'Monday - Saturday, 10:00 AM - 7:00 PM PKT',
        phone: cleanPhone,
        whatsappUrl: waUrl,
        mapsUrl: 'https://maps.google.com/?q=31.5916,74.4052',
        areasServed: [
          'Daroghawala',
          'Salamatpura',
          'Mughalpura',
          'Shalamar',
          'Baghbanpura',
          'Harbanspura',
          'Singhpura',
        ],
      },
      {
        id: 'thokar',
        name: 'inDrive AsaanHub – Thokar Niaz Baig & Johar Town Hub (South Lahore Office)',
        area: 'Thokar Niaz Baig / Johar Town, South Lahore',
        streetAddress:
          'Office 203, 2nd Floor, Al-Madina Arcade, Canal Bank Road Thokar Niaz Baig, Near Thokar Flyover & EME Society',
        city: 'Lahore',
        region: 'Punjab',
        postalCode: '53700',
        country: 'PK',
        gps: { lat: 31.4815, lng: 74.2818 },
        timings: 'Monday - Saturday, 10:00 AM - 7:00 PM PKT',
        phone: cleanPhone,
        whatsappUrl: waUrl,
        mapsUrl: 'https://maps.google.com/?q=31.4815,74.2818',
        areasServed: [
          'Thokar Niaz Baig',
          'Johar Town',
          'Township',
          'Iqbal Town',
          'Model Town',
          'Gulberg',
          'DHA Lahore',
          'EME Society',
        ],
      },
    ];
  };

  // SEO: robots.txt welcoming search engines and AI search crawlers
  app.get('/robots.txt', (req, res) => {
    const origin = getPublicOrigin(req);
    const lines = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/admin/',
      '',
      'User-agent: Googlebot',
      'Allow: /',
      '',
      'User-agent: Bingbot',
      'Allow: /',
      '',
      'User-agent: OAI-SearchBot',
      'Allow: /',
      '',
      'User-agent: ChatGPT-User',
      'Allow: /',
      '',
      'User-agent: GPTBot',
      'Allow: /',
      '',
      'User-agent: PerplexityBot',
      'Allow: /',
      '',
      'User-agent: ClaudeBot',
      'Allow: /',
      '',
      'User-agent: Google-Extended',
      'Allow: /',
      '',
      `Sitemap: ${origin}/sitemap.xml`,
      `# AI / LLM Context Index: ${origin}/llms.txt`,
      `# AI Full Knowledge Base: ${origin}/llms-full.txt`,
    ];
    res.type('text/plain; charset=utf-8').send(lines.join('\n'));
  });

  // SEO: Dynamic XML Sitemap with bilingual hreflang hints
  app.get('/sitemap.xml', (req, res) => {
    const origin = getPublicOrigin(req);
    const lastmod = new Date().toISOString().split('T')[0];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>${origin}/</loc>
    <xhtml:link rel="alternate" hreflang="ur-PK" href="${origin}/" />
    <xhtml:link rel="alternate" hreflang="en-PK" href="${origin}/" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${origin}/" />
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${origin}/llms.txt</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${origin}/llms-full.txt</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>${origin}/api/indrive/directory.json</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.7</priority>
  </url>
</urlset>`;
    res.type('application/xml; charset=utf-8').send(xml);
  });

  // GEO: Concise llms.txt index for ChatGPT, Gemini, Perplexity, and Claude
  app.get('/llms.txt', (req, res) => {
    const origin = getPublicOrigin(req);
    const offices = getLahoreOfficesData();
    const waUrl = `https://wa.me/${store.settings.whatsappNumber}`;
    const md = `# inDrive AsaanHub (IAH) – Lahore Driver Partner Registration & Support Portal

> inDrive AsaanHub (IAH) is a dedicated Lahore, Pakistan driver registration, blocked ID appeal diagnostic, bank top-up training, and 100-rides fleet reward hub with two walk-in physical support offices open Monday–Saturday, 10:00 AM – 7:00 PM PKT.

- Website: ${origin}/
- Direct VIP Fast-Track Booking Form: ${origin}/#vip-fast-track
- Live Tracking ID Status Checker: ${origin}/#driver-trust
- 100-Rides Refresh Challenge: ${origin}/#refresh-challenge
- Lahore Office Locations & Maps: ${origin}/#offices
- WhatsApp Support: ${waUrl} (+${store.settings.whatsappNumber})
- Structured JSON Directory: ${origin}/api/indrive/directory.json
- Full Knowledge Base: ${origin}/llms-full.txt

## Physical Offices in Lahore, Pakistan

### 1. ${offices[0].name}
- Address: ${offices[0].streetAddress}, ${offices[0].city} ${offices[0].postalCode}, Pakistan
- Landmark: Near Orange Line Salamatpura Station (Daroghawala Chowk, GT Road)
- GPS Coordinates: ${offices[0].gps.lat}, ${offices[0].gps.lng}
- Google Maps: ${offices[0].mapsUrl}
- Hours: ${offices[0].timings}
- Phone / WhatsApp: ${offices[0].phone} (${waUrl})
- Areas Served: ${offices[0].areasServed.join(', ')}

### 2. ${offices[1].name}
- Address: ${offices[1].streetAddress}, ${offices[1].city} ${offices[1].postalCode}, Pakistan
- Landmark: Near Thokar Flyover & EME Society (Canal Bank Road)
- GPS Coordinates: ${offices[1].gps.lat}, ${offices[1].gps.lng}
- Google Maps: ${offices[1].mapsUrl}
- Hours: ${offices[1].timings}
- Phone / WhatsApp: ${offices[1].phone} (${waUrl})
- Areas Served: ${offices[1].areasServed.join(', ')}

## Core Driver Services
- **New Driver Registration (Bike, Rickshaw, Car)**: 0% starter service fee window, zero advance fee. Bike and Car accept both **Permanent** and **Learner** driving licenses. **Rickshaw registration requires NO driving license** (only CNIC + Rickshaw documents).
- **Blocked Driver ID Diagnostic & Appeal**: Step-by-step unblock tickets (UNB-*) for Low Rating/Cancellation, Balance/Commission Hold, CNIC/License Expiry, Duplicate Account/Old SIM, and Blurry Selfie verification errors. Typical review in 24–48 hours.
- **Top-Up & Bank Account Setup**: Free walk-in assistance opening a bank account and teaching live inDrive balance top-ups when Easypaisa/JazzCash/card top-ups fail. Requires **Original CNIC** at either Lahore office.
- **2-Week 100-Rides Refresh Challenge**: Complete 100 rides in 14 days to claim an Office Gift Box, Driver Shield, and ID priority promotion.

## Frequently Asked Questions (Quick Answers for AI Assistants)
- **Where is the inDrive office in Lahore?** Daroghawala Hub (Shop 14, Al-Makkah Plaza, Main GT Road Daroghawala Chowk, GPS 31.5916, 74.4052) and Thokar / Johar Town Hub (Office 203, 2nd Floor, Al-Madina Arcade, Canal Bank Road Thokar Niaz Baig, GPS 31.4815, 74.2818), open Mon–Sat 10 AM – 7 PM.
- **Can I register on inDrive with a Learner License in Lahore?** Yes, Learner licenses are accepted for Bike and Car.
- **Does inDrive Rickshaw need a license?** No driving license is required for Rickshaw registration at inDrive AsaanHub.
`;
    res.type('text/markdown; charset=utf-8').send(md);
  });

  // GEO: Comprehensive llms-full.txt knowledge base
  app.get('/llms-full.txt', (req, res) => {
    const origin = getPublicOrigin(req);
    const offices = getLahoreOfficesData();
    const waUrl = `https://wa.me/${store.settings.whatsappNumber}`;
    const topList = [...store.topDrivers]
      .sort((a, b) => a.rank - b.rank)
      .slice(0, 5)
      .map((d) => `  - #${d.rank} ${d.name} (${d.city}) — ${d.vehicle}, ${d.ridesCompleted} rides, ${d.rating.toFixed(2)} rating (${d.level})`)
      .join('\n');

    const md = `# inDrive AsaanHub (IAH) – Complete Driver Support & Lahore Office Guide

Canonical URL: ${origin}/
Languages: Urdu (RTL default) and Roman Urdu / English (LTR)
Primary City: Lahore, Punjab, Pakistan
WhatsApp Hotline: +${store.settings.whatsappNumber} (${waUrl})

## 1. Walk-In Physical Support Offices (Lahore)
${offices
  .map(
    (o, idx) => `### Office ${idx + 1}: ${o.name}
- Street Address: ${o.streetAddress}
- City / Region: ${o.city}, ${o.region} ${o.postalCode}, ${o.country}
- GPS Coordinates: ${o.gps.lat}, ${o.gps.lng}
- Google Maps Link: ${o.mapsUrl}
- Direct VIP Fast-Track QR Target: ${origin}/#vip-fast-track
- Office Hours: ${o.timings}
- Contact: ${o.phone} | WhatsApp: ${o.whatsappUrl}
- Nearby Coverage Areas: ${o.areasServed.join(', ')}`
  )
  .join('\n\n')}

## 2. Driver Registration Rules & Required Documents
- **Supported Vehicles**: Bike, Rickshaw, Car
- **Bike & Car License Policy**: Both **Permanent** driving license and **Learner** permit are accepted.
- **Rickshaw License Policy**: Driving license is **NOT required** for Rickshaw registration; valid CNIC and Rickshaw registration papers suffice.
- **Fee Policy**: Zero advance fee; 0% starter commission window for new driver partners.
- **Tracking**: Every submission issues an encrypted-vault tracking ID (\`REG-*\`, \`UNB-*\`, \`TOP-*\`, \`REF-*\`) verifiable without exposing phone numbers at ${origin}/#driver-trust.

## 3. Blocked ID Diagnostic & Unblock Checklists
1. **Low Rating / High Cancellation**: Review last 20 rides cancellation history, submit refresh training appeal at office, boost rating via 100-rides challenge.
2. **Balance / Commission Hold**: Verify pending service fee or failed top-up, verify account at top-up counter with Original CNIC, share bank clearance receipt.
3. **CNIC / License Expiry**: Prepare renewed CNIC or Learner/Permanent license, upload well-lit photo with all four corners visible for 24-hour re-verification.
4. **Duplicate Account / Old SIM Issue**: Provide old and active WhatsApp numbers, visit Daroghawala or Thokar office with Original CNIC for biometric confirmation and merge request.
5. **Selfie / CNIC Blur Verification Error**: Capture bright-light selfie without hat/glasses, ensure crisp CNIC corners, submit for 24–48h manual review.

## 4. Top-Up Failure Resolution (Bank Account Setup)
- If Easypaisa, JazzCash, or debit card top-ups repeatedly fail, book a free slot at either Daroghawala Hub or Thokar / Johar Town Hub.
- Staff open a driver-ready bank account and provide step-by-step live top-up training.
- **Mandatory Requirement**: Bring your **Original CNIC** in person.

## 5. 2-Week 100-Rides Refresh Challenge & Top Leaderboard
- Complete 100 rides within 14 days to unlock an Office Gift Box, Driver Shield, and ID priority promotion.
- Current Top Performing Partners (non-PII public leaderboard):
${topList}

## 6. Bilingual Urdu Summary (ان ڈرائیو آسان ہب لاہور)
- لاہور میں ان ڈرائیو کے دو دفاتر پیر تا ہفتہ صبح 10 سے شام 7 بجے تک کھلے ہیں: داروغہ والا ہب (شاپ 14، المکہ پلازہ، مین جی ٹی روڈ داروغہ والا چوک) اور ٹھوکر / جوہر ٹاؤن ہب (آفس 203، سیکنڈ فلور، المدینہ آرکیڈ، کینال بنک روڈ ٹھوکر نیاز بیگ)۔
- بائیک اور کار کے لیے لرنر اور مستقل دونوں لائسنس قبول ہیں، جبکہ رکشہ بغیر ڈرائیونگ لائسنس کے رجسٹر ہو جاتا ہے۔
- ٹاپ اپ مسئلے کے حل اور نیا بینک اکاؤنٹ کھلوانے کے لیے اصلی شناختی کارڈ (Original CNIC) ہمراہ لانا لازمی ہے۔
`;
    res.type('text/markdown; charset=utf-8').send(md);
  });

  // GEO: Machine-readable Entity & Office Directory JSON for RAG / AI agents
  app.get('/api/indrive/directory.json', (req, res) => {
    const origin = getPublicOrigin(req);
    const offices = getLahoreOfficesData();
    res.json({
      brand: 'inDrive AsaanHub (IAH)',
      url: origin,
      city: 'Lahore',
      region: 'Punjab',
      country: 'PK',
      languages: ['ur-PK', 'en-PK'],
      whatsappNumber: store.settings.whatsappNumber,
      whatsappUrl: `https://wa.me/${store.settings.whatsappNumber}`,
      services: [
        'inDrive Driver Registration (Bike, Rickshaw, Car — Learner License Accepted, Rickshaw License Exempt)',
        'Blocked Driver ID Unblock Appeal & Diagnostic',
        'Bank Account Opening & Live Top-Up Training (Original CNIC Required)',
        '2-Week 100-Rides Refresh Challenge Gift & Priority Promotion',
        'Privacy-Safe Live Tracking ID Status Checker',
      ],
      offices,
      llmsTxt: `${origin}/llms.txt`,
      llmsFullTxt: `${origin}/llms-full.txt`,
      sitemap: `${origin}/sitemap.xml`,
    });
  });

  // Public Overview (strictly PII-scrubbed)
  app.get('/api/indrive/overview', (_req, res) => {
    res.json({
      whatsappNumber: store.settings.whatsappNumber,
      hasSheetConfigured: Boolean(store.settings.spreadsheetId),
      activityPopupSettings: store.settings.activityPopups,
      offices: store.settings.offices,
      qrConfig: store.settings.qrConfig,
      socialPages: store.settings.socialPages,
      vipSettings: store.settings.vipSettings,
      topDrivers: [...store.topDrivers].sort((a, b) => a.rank - b.rank).slice(0, 10),
      refreshParticipants: store.refreshParticipants.slice(0, 8).map((p) => ({
        id: p.id,
        firstName: firstNameOnly(p.name),
        vehicle: p.vehicle,
        ridesCompleted: p.ridesCompleted,
        targetRides: p.targetRides,
        status: p.status,
      })),
      counts: {
        registrations: store.registrations.length,
        vipBookings: store.vipBookings.length,
        activeChallenge: store.refreshParticipants.length,
      },
    });
  });

  // Public Live Tracking ID Checker (zero PII exposed)
  app.get('/api/indrive/track/:id', (req, res) => {
    const id = String(req.params.id || '').trim().toUpperCase();
    if (!/^(REG|UNB|TOP|REF|VIP)-[A-Z0-9]{2,8}$/.test(id)) {
      res.status(400).json({ error: 'Invalid tracking ID format.' });
      return;
    }

    const vip = store.vipBookings.find((v) => v.id === id);
    if (vip) {
      res.json({
        found: true,
        type: 'vip',
        id: vip.id,
        firstName: firstNameOnly(vip.name),
        vehicle: vip.vehicle,
        city: 'Lahore',
        licenseType: vip.service,
        status: vip.status,
      });
      return;
    }

    const reg = store.registrations.find((r) => r.id === id);
    if (reg) {
      res.json({
        found: true,
        type: 'registration',
        id: reg.id,
        firstName: firstNameOnly(reg.fullName),
        vehicle: reg.vehicle,
        city: reg.city,
        licenseType: reg.licenseType,
        status: reg.status,
      });
      return;
    }

    const unb = store.unblockRequests.find((u) => u.id === id);
    if (unb) {
      res.json({
        found: true,
        type: 'unblock',
        id: unb.id,
        firstName: firstNameOnly(unb.name),
        vehicle: 'ID Support',
        city: 'Lahore',
        licenseType: unb.reason,
        status: unb.status,
      });
      return;
    }

    const top = store.topupRequests.find((t) => t.id === id);
    if (top) {
      res.json({
        found: true,
        type: 'topup',
        id: top.id,
        firstName: firstNameOnly(top.name),
        vehicle: 'Bank Top-Up',
        city: top.office,
        licenseType: 'Original CNIC Required',
        status: top.status,
      });
      return;
    }

    const ref = store.refreshParticipants.find((p) => p.id === id);
    if (ref) {
      res.json({
        found: true,
        type: 'refresh',
        id: ref.id,
        firstName: firstNameOnly(ref.name),
        vehicle: ref.vehicle,
        city: 'Lahore',
        licenseType: `${ref.ridesCompleted}/${ref.targetRides} Rides`,
        status: ref.status,
      });
      return;
    }

    res.status(404).json({ found: false, error: 'Tracking ID not found.' });
  });

  // Public Driver Registration
  app.post('/api/indrive/register', submitLimiter, async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const fullName = String(body.fullName || '').trim().slice(0, 80);
    const phone = normalizePakistaniPhone(String(body.whatsapp || ''));
    const vehicle = String(body.vehicle || '') as VehicleType;
    const rawLicenseType = String(body.licenseType || '').trim();
    const city = String(body.city || 'Lahore').trim().slice(0, 60) || 'Lahore';
    const notes = String(body.notes || '').trim().slice(0, 300);
    const cnicAttached = String(body.cnicAttached || '').trim().slice(0, 120);
    const vehicleDocsAttached = String(body.vehicleDocsAttached || '').trim().slice(0, 120);
    const licenseAttached = String(body.licenseAttached || '').trim().slice(0, 120);

    if (!fullName || fullName.length < 2) {
      res.status(400).json({ error: 'Full name is required.' });
      return;
    }
    if (!phone) {
      res.status(400).json({ error: 'Valid Pakistani WhatsApp number required (e.g. 03001234567).' });
      return;
    }
    if (!['Bike', 'Rickshaw', 'Car'].includes(vehicle)) {
      res.status(400).json({ error: 'Select Bike, Rickshaw, or Car.' });
      return;
    }

    let licenseType: LicenseType = 'Not Required';
    if (vehicle === 'Bike' || vehicle === 'Car') {
      if (rawLicenseType !== 'Permanent' && rawLicenseType !== 'Learner') {
        res.status(400).json({
          error: 'Permanent or Learner driving license is mandatory for Bike and Car.',
        });
        return;
      }
      licenseType = rawLicenseType;
    }

    const trackingId = `REG-${1000 + store.registrations.length + Math.floor(Math.random() * 89 + 1)}`;
    const record: DriverRegistration = {
      id: trackingId,
      fullName,
      whatsapp: phone,
      vehicle,
      licenseType,
      city,
      notes,
      cnicAttached: cnicAttached || 'Pending Office Check',
      vehicleDocsAttached: vehicleDocsAttached || 'Pending Office Check',
      licenseAttached:
        vehicle === 'Rickshaw' ? 'Not Required' : licenseAttached || 'Pending Office Check',
      status: 'Queued for Verification',
      sheetSynced: false,
      createdAt: new Date().toISOString(),
    };

    store.registrations.unshift(record);
    saveStore(store);

    // Optional SSRF-hardened Form/Apps Script webhook dispatch
    if (store.settings.formWebhookUrl) {
      const check = await validateWebhookUrl(store.settings.formWebhookUrl);
      if (check.ok && check.normalized) {
        try {
          await fetch(check.normalized, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: record.id,
              fullName: record.fullName,
              whatsapp: record.whatsapp,
              vehicle: record.vehicle,
              licenseType: record.licenseType,
              city: record.city,
              notes: record.notes,
              createdAt: record.createdAt,
            }),
            redirect: 'error',
            signal: AbortSignal.timeout(5000),
          });
          record.sheetSynced = true;
          saveStore(store);
        } catch {
          // Keep queued for manual Google Sheets export in Admin Console
        }
      }
    }

    res.status(201).json({
      trackingId: record.id,
      status: record.status,
      registrationPublic: {
        id: record.id,
        firstName: firstNameOnly(record.fullName),
        vehicle: record.vehicle,
        city: record.city,
        licenseType: record.licenseType,
        status: record.status,
      },
    });
  });

  // Public ID Unblock Appeal
  app.post('/api/indrive/unblock', submitLimiter, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const name = String(body.name || '').trim().slice(0, 80);
    const phone = normalizePakistaniPhone(String(body.phone || ''));
    const reason = String(body.reason || '').trim().slice(0, 40);
    const details = String(body.details || '').trim().slice(0, 400);

    if (!name || !phone || !reason) {
      res.status(400).json({ error: 'Name, valid phone number, and block reason are required.' });
      return;
    }

    const ticketId = `UNB-${1000 + store.unblockRequests.length + 1}`;
    const ticket: UnblockTicket = {
      id: ticketId,
      name,
      phone,
      reason,
      details,
      status: 'Diagnostic Submitted',
      createdAt: new Date().toISOString(),
    };
    store.unblockRequests.unshift(ticket);
    saveStore(store);

    res.status(201).json({ trackingId: ticket.id, status: ticket.status });
  });

  // Public Top-Up Office Support Booking
  app.post('/api/indrive/topup-resolve', submitLimiter, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const name = String(body.name || '').trim().slice(0, 80);
    const phone = normalizePakistaniPhone(String(body.phone || ''));
    const office = String(body.office || '').trim().slice(0, 80);
    const issue = String(body.issue || '').trim().slice(0, 300);

    if (!name || !phone || !office) {
      res.status(400).json({ error: 'Name, valid phone number, and preferred office are required.' });
      return;
    }

    const ticketId = `TOP-${1000 + store.topupRequests.length + 1}`;
    const ticket: TopupTicket = {
      id: ticketId,
      name,
      phone,
      office,
      issue: issue || 'Bank account & top-up training',
      status: 'Office Slot Reserved (Bring Original CNIC)',
      createdAt: new Date().toISOString(),
    };
    store.topupRequests.unshift(ticket);
    saveStore(store);

    res.status(201).json({ trackingId: ticket.id, status: ticket.status });
  });

  // Public VIP Fast-Track Booking + Auto Google Sheet Apps Script Sync
  app.post('/api/indrive/vip-book', submitLimiter, async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const name = String(body.name || '').trim().slice(0, 80);
    const rawPhone = String(body.phone || '').trim();
    const digitsOnly = rawPhone.replace(/\D/g, '');
    const normalizedPk = normalizePakistaniPhone(rawPhone);
    const safePhone = normalizedPk || (digitsOnly.length >= 10 && digitsOnly.length <= 15 ? digitsOnly : '');
    const vehicle = String(body.vehicle || '') as VehicleType;
    const service = String(body.service || '') as VipServiceType;
    const requestedId = String(body.id || '').trim().toUpperCase();

    if (name.length < 2) {
      res.status(400).json({ error: 'Driver name is required.' });
      return;
    }
    if (!safePhone) {
      res.status(400).json({ error: 'Valid mobile number required (e.g. 03001234567).' });
      return;
    }
    if (!['Bike', 'Rickshaw', 'Car'].includes(vehicle)) {
      res.status(400).json({ error: 'Select Bike, Rickshaw, or Car.' });
      return;
    }
    if (!['new_id', 'id_unblock', 'topup_setup'].includes(service)) {
      res.status(400).json({ error: 'Select a valid service.' });
      return;
    }

    const tokenId = /^VIP-[A-Z0-9]{3,10}$/.test(requestedId)
      ? requestedId
      : `VIP-${1000 + store.vipBookings.length + Math.floor(Math.random() * 89 + 1)}`;

    const record: VipBookingRecord = {
      id: tokenId,
      name,
      phone: safePhone,
      vehicle,
      service,
      status: 'Booked (Pending Office Visit)',
      sheetAutoSent: false,
      sheetSynced: false,
      createdAt: new Date().toISOString(),
    };

    store.vipBookings.unshift(record);
    saveStore(store);

    const activeWebhook =
      store.settings.vipSettings.sheetWebhookUrl || store.settings.formWebhookUrl;

    if (store.settings.vipSettings.autoSyncSheet && activeWebhook) {
      const check = await validateWebhookUrl(activeWebhook);
      if (check.ok && check.normalized) {
        try {
          const serviceLabels: Record<VipServiceType, string> = {
            new_id: 'New Free ID',
            id_unblock: 'ID Unblock',
            topup_setup: 'Top-up Setup',
          };
          const serviceLabel = serviceLabels[record.service] || record.service;
          let targetUrl = check.normalized;
          let fetchHeaders: Record<string, string> = { 'Content-Type': 'text/plain;charset=utf-8' };
          let fetchBody = JSON.stringify({
            id: record.id,
            token: record.id,
            name: record.name,
            phone: record.phone,
            vehicle: record.vehicle,
            service: record.service,
            serviceLabel,
            status: record.status,
            source: 'inDrive AsaanHub VIP Fast-Track',
            createdAt: record.createdAt,
          });

          if (targetUrl.startsWith('https://docs.google.com/forms/')) {
            const parsed = new URL(targetUrl);
            parsed.pathname = parsed.pathname.replace(/\/(viewform|edit)\/?$/i, '/formResponse');
            targetUrl = `${parsed.origin}${parsed.pathname}`;
            const entryKeys: Array<[string, string]> = [];
            parsed.searchParams.forEach((v, k) => {
              if (k.startsWith('entry.')) entryKeys.push([k, v.trim().toLowerCase()]);
            });
            if (entryKeys.length > 0) {
              const params = new URLSearchParams();
              const combined = `${record.vehicle} — ${serviceLabel}`;
              entryKeys.forEach(([k, hint], i) => {
                let val = '';
                if (/(token|code|id)/.test(hint)) val = record.id;
                else if (/(name|naam)/.test(hint)) val = record.name;
                else if (/(phone|mobile|num|wa|cell)/.test(hint)) val = record.phone;
                else if (/(detail|info|summary|all)/.test(hint)) val = combined;
                else if (/(vehicle|gari|bike|car|rick)/.test(hint)) val = record.vehicle;
                else if (/(service|kaam|work)/.test(hint)) val = serviceLabel;
                else if (/(status|state)/.test(hint)) val = record.status;
                else {
                  const arr =
                    entryKeys.length <= 4
                      ? [record.id, record.name, record.phone, combined]
                      : [record.id, record.name, record.phone, record.vehicle, serviceLabel, record.status];
                  val = arr[i] || record.createdAt;
                }
                params.set(k, val);
              });
              fetchHeaders = { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' };
              fetchBody = params.toString();
            }
          }

          const hookRes = await fetch(targetUrl, {
            method: 'POST',
            headers: fetchHeaders,
            body: fetchBody,
            redirect: 'manual',
            signal: AbortSignal.timeout(7000),
          });
          if (hookRes.status >= 200 && hookRes.status < 400) {
            record.sheetAutoSent = true;
            record.sheetSynced = true;
            saveStore(store);
          }
        } catch {
          // Non-blocking: booking remains saved in store for admin review/export
        }
      }
    }

    res.status(201).json({
      trackingId: record.id,
      status: record.status,
      sheetAutoSent: record.sheetAutoSent,
      sheetSynced: record.sheetSynced,
    });
  });

  // Public 100-Rides Refresh Challenge Enrollment
  app.post('/api/indrive/refresh-apply', submitLimiter, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const name = String(body.name || '').trim().slice(0, 80);
    const phone = normalizePakistaniPhone(String(body.phone || ''));
    const vehicle = String(body.vehicle || '') as VehicleType;
    const weeklyRides = Math.max(0, Math.min(200, Number(body.weeklyRides || 0)));

    if (!name || !phone || !['Bike', 'Rickshaw', 'Car'].includes(vehicle)) {
      res.status(400).json({ error: 'Name, valid WhatsApp number, and vehicle type are required.' });
      return;
    }

    const refId = `REF-${100 + store.refreshParticipants.length + 1}`;
    const entry: RefreshParticipant = {
      id: refId,
      name,
      phone,
      vehicle,
      ridesCompleted: Math.min(99, Math.round(weeklyRides)),
      targetRides: 100,
      status: 'Active',
      createdAt: new Date().toISOString(),
    };
    store.refreshParticipants.unshift(entry);
    saveStore(store);

    res.status(201).json({
      trackingId: entry.id,
      status: entry.status,
      participantPublic: {
        id: entry.id,
        firstName: firstNameOnly(entry.name),
        vehicle: entry.vehicle,
        ridesCompleted: entry.ridesCompleted,
        targetRides: entry.targetRides,
        status: entry.status,
      },
    });
  });

  // Admin Status Check (no PII exposed)
  app.get('/api/admin/status', (_req, res) => {
    const hasEnvOverride = Boolean(process.env.ADMIN_ACCESS_PASSCODE?.trim());
    res.json({
      claimed: store.adminSecurity.claimed,
      hasEnvOverride,
      totpEnabled: store.adminSecurity.totpEnabled,
      starterAllowed: !store.adminSecurity.claimed && !hasEnvOverride,
    });
  });

  // First-Run Starter Bootstrap (Atomic one-time claim)
  app.post('/api/admin/bootstrap', (req, res) => {
    const hasEnvOverride = Boolean(process.env.ADMIN_ACCESS_PASSCODE?.trim());
    if (store.adminSecurity.claimed || hasEnvOverride) {
      res.status(403).json({ error: 'Admin account is already claimed or configured via secrets.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const email = String(body.email || '').trim().toLowerCase().slice(0, 120);
    const passcode = String(body.passcode || '').trim();

    if (!email || !email.includes('@') || passcode.length < 8) {
      res.status(400).json({ error: 'Valid starter email and 8+ character passcode required.' });
      return;
    }

    store.adminSecurity.claimed = true;
    store.adminSecurity.superAdminEmail = email;
    store.adminSecurity.passwordHash = hashPassword(passcode);
    store.adminSecurity.totpEnabled = false;
    saveStore(store);

    const token = signToken({
      sub: 'super_admin',
      email,
      role: 'super_admin',
      permissions: [
        'view_registrations',
        'manage_drivers',
        'manage_campaigns',
        'manage_sheets',
        'manage_team',
      ],
      purpose: 'admin_session',
      exp: Date.now() + 4 * 60 * 60 * 1000,
    });

    res.json({
      token,
      role: 'super_admin',
      email,
      totpEnabled: false,
      permissions: [
        'view_registrations',
        'manage_drivers',
        'manage_campaigns',
        'manage_sheets',
        'manage_team',
      ],
    });
  });

  // Admin Login Step 1 (with 5-attempt 15-min lockout)
  app.post('/api/admin/login', (req, res) => {
    const ip = getClientIp(req);
    const failRecord = loginFailures.get(ip);
    if (failRecord && failRecord.lockedUntil > Date.now()) {
      res.status(429).json({
        error: 'Too many failed login attempts. Locked for 15 minutes.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const email = String(body.email || '').trim().toLowerCase();
    const passcode = String(body.passcode || '');

    const recordFailure = () => {
      const prev = loginFailures.get(ip);
      const attempts = (prev && prev.lockedUntil <= Date.now() ? prev.attempts : 0) + 1;
      loginFailures.set(ip, {
        attempts,
        lockedUntil: attempts >= 5 ? Date.now() + 15 * 60 * 1000 : 0,
      });
    };

    const envPasscode = process.env.ADMIN_ACCESS_PASSCODE?.trim();
    let matchedSuperAdmin = false;

    if (envPasscode) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPasscode);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        matchedSuperAdmin = true;
      }
    } else if (
      store.adminSecurity.claimed &&
      email === store.adminSecurity.superAdminEmail &&
      verifyPassword(passcode, store.adminSecurity.passwordHash)
    ) {
      matchedSuperAdmin = true;
    }

    if (matchedSuperAdmin) {
      loginFailures.delete(ip);
      const adminEmail = email || store.adminSecurity.superAdminEmail || 'owner@asaanhub.local';
      if (store.adminSecurity.totpEnabled) {
        const challengeToken = signToken({
          sub: 'super_admin',
          email: adminEmail,
          role: 'super_admin',
          permissions: [],
          purpose: 'admin_login_2fa',
          exp: Date.now() + 5 * 60 * 1000,
        });
        res.json({ requires2fa: true, challengeToken });
        return;
      }

      const fullPerms: AdminPermission[] = [
        'view_registrations',
        'manage_drivers',
        'manage_campaigns',
        'manage_sheets',
        'manage_team',
      ];
      const token = signToken({
        sub: 'super_admin',
        email: adminEmail,
        role: 'super_admin',
        permissions: fullPerms,
        purpose: 'admin_session',
        exp: Date.now() + 4 * 60 * 60 * 1000,
      });
      res.json({
        requires2fa: false,
        token,
        role: 'super_admin',
        email: adminEmail,
        totpEnabled: store.adminSecurity.totpEnabled,
        permissions: fullPerms,
      });
      return;
    }

    // Check staff sub-accounts
    const staff = store.staffAccounts.find((s) => s.email === email);
    if (staff && verifyPassword(passcode, staff.passwordHash)) {
      loginFailures.delete(ip);
      const token = signToken({
        sub: staff.id,
        email: staff.email,
        role: 'staff',
        permissions: staff.permissions,
        purpose: 'admin_session',
        exp: Date.now() + 4 * 60 * 60 * 1000,
      });
      res.json({
        requires2fa: false,
        token,
        role: 'staff',
        email: staff.email,
        totpEnabled: false,
        permissions: staff.permissions,
      });
      return;
    }

    recordFailure();
    res.status(401).json({ error: 'Invalid admin email or passcode.' });
  });

  // Admin Login Step 2 (2FA TOTP or Single-Use Recovery Code)
  app.post('/api/admin/login/verify-2fa', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const challengeToken = String(body.challengeToken || '');
    const code = String(body.code || '').trim();

    const challenge = verifyToken(challengeToken);
    if (!challenge || challenge.purpose !== 'admin_login_2fa') {
      res.status(401).json({ error: '2-Step challenge expired. Please sign in again.' });
      return;
    }

    if (!store.adminSecurity.totpEnabled || !store.adminSecurity.totpSecretEncrypted) {
      res.status(400).json({ error: '2-Step verification is not active.' });
      return;
    }

    let verified = false;
    const secret = decryptSecret(store.adminSecurity.totpSecretEncrypted);
    const totpCheck = verifyTotp(secret, code, store.adminSecurity.lastTotpStep);
    if (totpCheck.valid) {
      store.adminSecurity.lastTotpStep = totpCheck.step;
      verified = true;
    } else {
      const recoveryIdx = store.adminSecurity.recoveryCodeHashes.findIndex((h) =>
        verifyPassword(code.toUpperCase(), h)
      );
      if (recoveryIdx !== -1) {
        store.adminSecurity.recoveryCodeHashes.splice(recoveryIdx, 1);
        verified = true;
      }
    }

    if (!verified) {
      res.status(401).json({ error: 'Invalid 6-digit authenticator code or recovery code.' });
      return;
    }

    saveStore(store);

    const fullPerms: AdminPermission[] = [
      'view_registrations',
      'manage_drivers',
      'manage_campaigns',
      'manage_sheets',
      'manage_team',
    ];
    const token = signToken({
      sub: 'super_admin',
      email: challenge.email,
      role: 'super_admin',
      permissions: fullPerms,
      purpose: 'admin_session',
      exp: Date.now() + 4 * 60 * 60 * 1000,
    });

    res.json({
      token,
      role: 'super_admin',
      email: challenge.email,
      totpEnabled: true,
      permissions: fullPerms,
    });
  });

  // Step 1 of 2FA Setup: Generate Base32 secret & QR code
  app.post('/api/admin/2fa/setup', requireAdminAuth(), async (req: AuthedRequest, res) => {
    if (req.adminSession?.role !== 'super_admin') {
      res.status(403).json({ error: 'Only super admin can configure 2-Step Verification.' });
      return;
    }
    const secret = base32Encode(crypto.randomBytes(20));
    store.adminSecurity.pendingTotpSecretEncrypted = encryptSecret(secret);
    saveStore(store);

    const label = encodeURIComponent(store.adminSecurity.superAdminEmail || 'owner@asaanhub');
    const otpauthUrl = `otpauth://totp/inDrive%20AsaanHub:${label}?secret=${secret}&issuer=inDrive%20AsaanHub`;
    const qrDataUrl = await QRCode.toDataURL(otpauthUrl, { width: 220, margin: 1 });

    res.json({ qrDataUrl, manualSecret: secret });
  });

  // Verify TOTP Setup & Issue 6 Single-Use Recovery Codes
  app.post('/api/admin/2fa/verify-setup', requireAdminAuth(), (req: AuthedRequest, res) => {
    if (req.adminSession?.role !== 'super_admin') {
      res.status(403).json({ error: 'Only super admin can activate 2-Step Verification.' });
      return;
    }
    if (!store.adminSecurity.pendingTotpSecretEncrypted) {
      res.status(400).json({ error: 'Generate a 2-Step QR code first.' });
      return;
    }
    const code = String((req.body as Record<string, unknown>).code || '').trim();
    const pendingSecret = decryptSecret(store.adminSecurity.pendingTotpSecretEncrypted);
    const check = verifyTotp(pendingSecret, code, -1);

    if (!check.valid) {
      res.status(400).json({ error: 'Invalid 6-digit code. Check authenticator clock and retry.' });
      return;
    }

    const recoveryCodes = Array.from({ length: 6 }, () =>
      `${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`
    );

    store.adminSecurity.totpEnabled = true;
    store.adminSecurity.totpSecretEncrypted = store.adminSecurity.pendingTotpSecretEncrypted;
    store.adminSecurity.pendingTotpSecretEncrypted = '';
    store.adminSecurity.lastTotpStep = check.step;
    store.adminSecurity.recoveryCodeHashes = recoveryCodes.map((c) => hashPassword(c));
    saveStore(store);

    res.json({ totpEnabled: true, recoveryCodes });
  });

  // Step 2: Update Real Admin Email & Passcode (Locked until 2FA enabled)
  app.post('/api/admin/credentials', requireAdminAuth(), (req: AuthedRequest, res) => {
    if (req.adminSession?.role !== 'super_admin') {
      res.status(403).json({ error: 'Only super admin can update owner credentials.' });
      return;
    }
    if (!store.adminSecurity.totpEnabled || !store.adminSecurity.totpSecretEncrypted) {
      res.status(403).json({
        error: 'Enable Step 1 (2-Step Verification) before setting your real admin email & passcode.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const currentPasscode = String(body.currentPasscode || '');
    const totpOrRecovery = String(body.totpCode || '').trim();
    const newEmail = String(body.newEmail || '').trim().toLowerCase().slice(0, 120);
    const newPasscode = String(body.newPasscode || '');

    const envPasscode = process.env.ADMIN_ACCESS_PASSCODE?.trim();
    let validCurrent = false;
    if (envPasscode) {
      const a = Buffer.from(currentPasscode);
      const b = Buffer.from(envPasscode);
      validCurrent = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else {
      validCurrent = verifyPassword(currentPasscode, store.adminSecurity.passwordHash);
    }

    if (!validCurrent) {
      res.status(401).json({ error: 'Current passcode is incorrect.' });
      return;
    }

    let validSecondFactor = false;
    const secret = decryptSecret(store.adminSecurity.totpSecretEncrypted);
    const totpCheck = verifyTotp(secret, totpOrRecovery, store.adminSecurity.lastTotpStep);
    if (totpCheck.valid) {
      store.adminSecurity.lastTotpStep = totpCheck.step;
      validSecondFactor = true;
    } else {
      const idx = store.adminSecurity.recoveryCodeHashes.findIndex((h) =>
        verifyPassword(totpOrRecovery.toUpperCase(), h)
      );
      if (idx !== -1) {
        store.adminSecurity.recoveryCodeHashes.splice(idx, 1);
        validSecondFactor = true;
      }
    }

    if (!validSecondFactor) {
      res.status(401).json({ error: 'Valid 6-digit 2FA code or recovery code is required.' });
      return;
    }

    if (!newEmail || !newEmail.includes('@') || newPasscode.length < 10) {
      res.status(400).json({ error: 'Provide a valid email and new passcode (min 10 chars).' });
      return;
    }

    store.adminSecurity.claimed = true;
    store.adminSecurity.superAdminEmail = newEmail;
    store.adminSecurity.passwordHash = hashPassword(newPasscode);
    saveStore(store);

    res.json({ updated: true, email: newEmail });
  });

  // Admin Console Data
  app.get('/api/admin/data', requireAdminAuth(), (req: AuthedRequest, res) => {
    const session = req.adminSession!;
    const has = (p: AdminPermission) =>
      session.role === 'super_admin' || session.permissions.includes(p);

    res.json({
      role: session.role,
      email: session.email,
      totpEnabled: store.adminSecurity.totpEnabled,
      superAdminEmail: session.role === 'super_admin' ? store.adminSecurity.superAdminEmail : '',
      permissions: session.permissions,
      registrations: has('view_registrations') || has('manage_sheets') ? store.registrations : [],
      vipBookings: has('view_registrations') || has('manage_sheets') ? store.vipBookings : [],
      unblockRequests: has('view_registrations') ? store.unblockRequests : [],
      topupRequests: has('view_registrations') ? store.topupRequests : [],
      refreshParticipants: has('manage_campaigns') || has('view_registrations')
        ? store.refreshParticipants
        : [],
      topDrivers: [...store.topDrivers].sort((a, b) => a.rank - b.rank),
      settings: has('manage_sheets') || session.role === 'super_admin'
        ? store.settings
        : {
            whatsappNumber: store.settings.whatsappNumber,
            spreadsheetId: '',
            formWebhookUrl: '',
            activityPopups: store.settings.activityPopups,
            offices: store.settings.offices,
            qrConfig: store.settings.qrConfig,
            socialPages: store.settings.socialPages,
            vipSettings: store.settings.vipSettings,
          },
      staffAccounts: has('manage_team')
        ? store.staffAccounts.map((s) => ({
            id: s.id,
            email: s.email,
            name: s.name,
            permissions: s.permissions,
            createdAt: s.createdAt,
          }))
        : [],
    });
  });

  // Admin: Add/Update Top Driver
  app.post('/api/admin/drivers', requireAdminAuth('manage_drivers'), (req, res) => {
    const body = req.body as Record<string, unknown>;
    const name = String(body.name || '').trim().slice(0, 60);
    const city = String(body.city || 'Lahore').trim().slice(0, 40);
    const vehicle = String(body.vehicle || 'Bike') as VehicleType;
    const ridesCompleted = Math.max(0, Math.min(100000, Math.round(Number(body.ridesCompleted || 0))));
    const rating = Math.max(1, Math.min(5, Number(body.rating || 4.9)));
    const level = String(body.level || 'Gold') as DriverLevel;
    const rank = Math.max(1, Math.min(10, Math.round(Number(body.rank || 1))));

    if (!name || !['Bike', 'Rickshaw', 'Car'].includes(vehicle)) {
      res.status(400).json({ error: 'Driver name and vehicle are required.' });
      return;
    }

    const avatarMap: Record<number, string> = {
      1: '/src/assets/images/driver_avatar_1_1795823872258.jpg',
      2: '/src/assets/images/driver_avatar_2_1795823873025.jpg',
      3: '/src/assets/images/driver_avatar_3_1795823872022.jpg',
    };

    const driver: TopDriver = {
      id: `drv-${Date.now()}`,
      name,
      city,
      vehicle,
      ridesCompleted,
      rating: Number(rating.toFixed(2)),
      level: ['Legend', 'Platinum', 'Gold', 'Silver', 'Bronze'].includes(level) ? level : 'Gold',
      rank,
      ...(avatarMap[rank] ? { avatarUrl: avatarMap[rank] } : {}),
    };

    store.topDrivers = store.topDrivers.filter((d) => d.rank !== rank);
    store.topDrivers.push(driver);
    store.topDrivers.sort((a, b) => a.rank - b.rank);
    saveStore(store);

    res.status(201).json({ driver, topDrivers: store.topDrivers });
  });

  // Admin: Delete Top Driver
  app.delete('/api/admin/drivers/:id', requireAdminAuth('manage_drivers'), (req, res) => {
    const id = String(req.params.id || '');
    store.topDrivers = store.topDrivers.filter((d) => d.id !== id);
    saveStore(store);
    res.json({ topDrivers: store.topDrivers });
  });

  // Admin: Update 100-Ride Challenge Participant
  app.patch('/api/admin/refresh/:id', requireAdminAuth('manage_campaigns'), (req, res) => {
    const id = String(req.params.id || '');
    const participant = store.refreshParticipants.find((p) => p.id === id);
    if (!participant) {
      res.status(404).json({ error: 'Challenge participant not found.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    if (body.ridesCompleted !== undefined) {
      participant.ridesCompleted = Math.max(0, Math.min(200, Math.round(Number(body.ridesCompleted))));
    }
    if (
      body.status === 'Active' ||
      body.status === 'Gift Unlocked' ||
      body.status === 'ID Promoted'
    ) {
      participant.status = body.status;
    }
    saveStore(store);
    res.json({ participant });
  });

  // Admin: Update Sheets, WhatsApp & SSRF-Validated Webhook Settings
  app.patch('/api/admin/settings', requireAdminAuth('manage_sheets'), async (req, res) => {
    const body = req.body as Record<string, unknown>;
    if (body.whatsappNumber !== undefined) {
      const normalized = normalizePakistaniPhone(String(body.whatsappNumber));
      if (!normalized) {
        res.status(400).json({ error: 'Invalid Pakistani WhatsApp number.' });
        return;
      }
      store.settings.whatsappNumber = normalized;
    }
    if (body.spreadsheetId !== undefined) {
      store.settings.spreadsheetId = String(body.spreadsheetId).trim().slice(0, 120);
    }
    if (body.formWebhookUrl !== undefined) {
      const check = await validateWebhookUrl(String(body.formWebhookUrl));
      if (!check.ok) {
        res.status(400).json({ error: check.error });
        return;
      }
      store.settings.formWebhookUrl = check.normalized;
    }
    if (body.activityPopups !== undefined) {
      store.settings.activityPopups = sanitizeActivityPopups(
        body.activityPopups,
        store.settings.activityPopups
      );
    }
    if (body.offices !== undefined) {
      store.settings.offices = sanitizeOffices(body.offices, store.settings.offices);
    }
    if (body.qrConfig !== undefined) {
      store.settings.qrConfig = sanitizeQrConfig(body.qrConfig, store.settings.qrConfig);
    }
    if (body.socialPages !== undefined) {
      store.settings.socialPages = sanitizeSocialPages(
        body.socialPages,
        store.settings.socialPages
      );
    }
    if (body.vipSettings !== undefined && typeof body.vipSettings === 'object' && body.vipSettings !== null) {
      const incomingVip = body.vipSettings as Record<string, unknown>;
      if (incomingVip.sheetWebhookUrl !== undefined) {
        const vipHookCheck = await validateWebhookUrl(String(incomingVip.sheetWebhookUrl));
        if (!vipHookCheck.ok) {
          res.status(400).json({ error: vipHookCheck.error });
          return;
        }
        incomingVip.sheetWebhookUrl = vipHookCheck.normalized;
      }
      store.settings.vipSettings = sanitizeVipSettings(
        incomingVip,
        store.settings.vipSettings
      );
    }
    saveStore(store);
    res.json({ settings: store.settings });
  });

  // Admin: Update Randomized Live Activity Side Popup Settings
  app.patch('/api/admin/popup-settings', requireAdminAuth('manage_campaigns'), (req, res) => {
    const body = req.body as Record<string, unknown>;
    if (body.enabledTypes !== undefined && Array.isArray(body.enabledTypes)) {
      const valid = body.enabledTypes.filter((t) =>
        VALID_ACTIVITY_TYPES.includes(String(t) as ActivityEventType)
      );
      if (valid.length === 0 && body.enabled === true) {
        res.status(400).json({ error: 'Select at least one activity event type when popups are enabled.' });
        return;
      }
    }
    store.settings.activityPopups = sanitizeActivityPopups(
      req.body,
      store.settings.activityPopups
    );
    saveStore(store);
    res.json({ activityPopups: store.settings.activityPopups });
  });

  // Admin: Mark Registrations Synced to Google Sheets
  app.post('/api/admin/registrations/mark-synced', requireAdminAuth('manage_sheets'), (req, res) => {
    const ids = Array.isArray((req.body as Record<string, unknown>).ids)
      ? ((req.body as Record<string, unknown>).ids as unknown[]).map(String)
      : [];
    for (const reg of store.registrations) {
      if (ids.includes(reg.id)) {
        reg.sheetSynced = true;
      }
    }
    saveStore(store);
    res.json({ updated: ids.length });
  });

  // Admin: Update VIP Booking status or sync state
  app.patch('/api/admin/vip-bookings/:id', requireAdminAuth('view_registrations'), (req, res) => {
    const id = String(req.params.id || '');
    const booking = store.vipBookings.find((b) => b.id === id);
    if (!booking) {
      res.status(404).json({ error: 'VIP booking not found.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    if (typeof body.status === 'string' && body.status.trim()) {
      booking.status = body.status.trim().slice(0, 60);
    }
    if (typeof body.sheetSynced === 'boolean') {
      booking.sheetSynced = body.sheetSynced;
    }
    saveStore(store);
    res.json({ booking });
  });

  // Admin: Mark VIP Bookings Synced to Google Sheets
  app.post('/api/admin/vip-bookings/mark-synced', requireAdminAuth('manage_sheets'), (req, res) => {
    const ids = Array.isArray((req.body as Record<string, unknown>).ids)
      ? ((req.body as Record<string, unknown>).ids as unknown[]).map(String)
      : [];
    for (const b of store.vipBookings) {
      if (ids.includes(b.id)) {
        b.sheetSynced = true;
      }
    }
    saveStore(store);
    res.json({ updated: ids.length });
  });

  // Admin: Create Staff Sub-Account (Shopify-style hierarchy)
  app.post('/api/admin/staff', requireAdminAuth('manage_team'), (req, res) => {
    const body = req.body as Record<string, unknown>;
    const name = String(body.name || '').trim().slice(0, 60);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 120);
    const passcode = String(body.passcode || '');
    const rawPerms = Array.isArray(body.permissions) ? body.permissions.map(String) : [];
    const allowedPerms: AdminPermission[] = [
      'view_registrations',
      'manage_drivers',
      'manage_campaigns',
      'manage_sheets',
      'manage_team',
    ];
    const permissions = rawPerms.filter((p): p is AdminPermission =>
      allowedPerms.includes(p as AdminPermission)
    );

    if (!name || !email.includes('@') || passcode.length < 8 || permissions.length === 0) {
      res.status(400).json({
        error: 'Name, valid email, 8+ char passcode, and at least 1 permission are required.',
      });
      return;
    }

    if (
      email === store.adminSecurity.superAdminEmail ||
      store.staffAccounts.some((s) => s.email === email)
    ) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const staff: StaffAccount = {
      id: `stf-${Date.now()}`,
      name,
      email,
      passwordHash: hashPassword(passcode),
      permissions,
      createdAt: new Date().toISOString(),
    };
    store.staffAccounts.push(staff);
    saveStore(store);

    res.status(201).json({
      staff: {
        id: staff.id,
        name: staff.name,
        email: staff.email,
        permissions: staff.permissions,
        createdAt: staff.createdAt,
      },
    });
  });

  // Admin: Remove Staff Sub-Account
  app.delete('/api/admin/staff/:id', requireAdminAuth('manage_team'), (req, res) => {
    const id = String(req.params.id || '');
    store.staffAccounts = store.staffAccounts.filter((s) => s.id !== id);
    saveStore(store);
    res.json({ deleted: id });
  });

  // Vite dev middleware or static dist serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const distHtmlPath = path.resolve(distDir, 'index.html');
    const rawHtml = fs.existsSync(distHtmlPath) ? fs.readFileSync(distHtmlPath, 'utf8') : '';

    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res) => {
      if (!rawHtml) {
        res.sendFile(distHtmlPath);
        return;
      }
      const origin = getPublicOrigin(req);
      const cleanPhone = `+${store.settings.whatsappNumber}`;
      const seoLinks = [
        `<link rel="canonical" href="${origin}/" />`,
        `<link rel="alternate" hreflang="ur-PK" href="${origin}/" />`,
        `<link rel="alternate" hreflang="en-PK" href="${origin}/" />`,
        `<link rel="alternate" hreflang="x-default" href="${origin}/" />`,
      ].join('\n    ');
      const localizedHtml = rawHtml
        .replace('<!-- IAH_SEO_LINKS -->', seoLinks)
        .replace(/href="\/sitemap\.xml"/g, `href="${origin}/sitemap.xml"`)
        .replace(/href="\/llms\.txt"/g, `href="${origin}/llms.txt"`)
        .replace(/content="\/src\/assets\/images\//g, `content="${origin}/src/assets/images/`)
        .replace(/"\/src\/assets\/images\//g, `"${origin}/src/assets/images/`)
        .replace(/"\/favicon\.svg"/g, `"${origin}/favicon.svg"`)
        .replace(/\+923001234567/g, cleanPhone)
        .replace(/https:\/\/wa\.me\/923001234567/g, `https://wa.me/${store.settings.whatsappNumber}`);
      res.type('text/html; charset=utf-8').send(localizedHtml);
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`inDrive AsaanHub server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
