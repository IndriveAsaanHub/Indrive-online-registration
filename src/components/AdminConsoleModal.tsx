import React, { useEffect, useState } from 'react';
import {
  BellRing,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  Plus,
  QrCode,
  RefreshCw,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  OWNER_ADMIN_EMAIL,
  auth,
  deleteDriverFromFirestore,
  fetchChallengeParticipantsFirestore,
  fetchPortalAdminMeta,
  fetchPortalPublicConfig,
  fetchRegistrationsFirestore,
  fetchTopDriversFirestore,
  fetchTopupRequestsFirestore,
  fetchUnblockRequestsFirestore,
  fetchVipBookingsFirestore,
  getCachedSheetsAccessToken,
  googleSignInForSheets,
  initGoogleAuth,
  isStaticHosting,
  markRegistrationsSyncedFirestore,
  markVipBookingsSyncedFirestore,
  savePortalAdminMeta,
  savePortalPublicConfig,
  seedChallengeParticipantsFirestore,
  seedTopDriversFirestore,
  signInAdminWithGoogle,
  signOutGoogle,
  syncDriverToFirestore,
  updateChallengeParticipantFirestore,
  updateVipBookingFirestore,
  verifyAdminAccess,
} from '../firebase';
import {
  DEFAULT_OFFICES,
  DEFAULT_QR_SETTINGS,
  DEFAULT_SOCIAL_PAGES,
  DEFAULT_VIP_SETTINGS,
  STATIC_FALLBACK_PARTICIPANTS,
  STATIC_FALLBACK_TOP_DRIVERS,
} from '../data/staticFallback';
import {
  ActivityEventType,
  ActivityPopupSettings,
  AdminPermission,
  ChallengeStatus,
  DriverLevel,
  OfficeLocation,
  QrPortalSettings,
  SocialPagesSettings,
  TopDriverItem,
  VehicleType,
  VipBookingItem,
  VipFastTrackSettings,
  VipServiceType,
} from '../types';
import { BrandLogo } from './BrandLogo';
import {
  DEFAULT_POPUP_SETTINGS,
  generateRandomActivityEvent,
  RandomizedActivityItem,
} from './LiveActivityPopup';
import { useToast } from './ToastProvider';
import {
  VIP_WEBHOOK_ALLOWED_REGEX,
  dispatchVipToSheetWebhook,
  isGoogleFormUrl,
  normalizeVipWebhookInput,
} from '../utils/sheetWebhook';

interface AdminConsoleModalProps {
  open: boolean;
  onClose: () => void;
  onPublicDataChanged: (source?: 'backend' | 'firebase') => void;
}

type AdminTab =
  | 'vip'
  | 'registrations'
  | 'drivers'
  | 'challenge'
  | 'tickets'
  | 'popups'
  | 'locations'
  | 'sheets'
  | 'staff'
  | 'security';

interface AdminRegistrationRow {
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

interface AdminChallengeRow {
  id: string;
  name: string;
  phone: string;
  vehicle: VehicleType;
  ridesCompleted: number;
  targetRides: number;
  status: ChallengeStatus;
  createdAt: string;
}

interface AdminUnblockRow {
  id: string;
  name: string;
  phone: string;
  reason: string;
  details: string;
  status: string;
  createdAt: string;
}

interface AdminTopupRow {
  id: string;
  name: string;
  phone: string;
  office: string;
  issue: string;
  status: string;
  createdAt: string;
}

interface StaffRow {
  id: string;
  name: string;
  email: string;
  permissions: AdminPermission[];
  createdAt: string;
}

function generateRandomStarter(): { email: string; passcode: string } {
  const hexBytes = new Uint8Array(3);
  crypto.getRandomValues(hexBytes);
  const hex = Array.from(hexBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$';
  const passBytes = new Uint8Array(12);
  crypto.getRandomValues(passBytes);
  const passcode = Array.from(passBytes)
    .map((b) => chars[b % chars.length])
    .join('');

  return {
    email: `starter-${hex}@asaanhub.temp`,
    passcode,
  };
}

function sanitizeSheetCell(val: unknown): string {
  const s = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(s)) {
    return `'${s}`;
  }
  return s;
}

const VIP_SERVICE_LABELS: Record<VipServiceType, string> = {
  new_id: 'New Free ID',
  id_unblock: 'ID Unblock',
  topup_setup: 'Top-up Setup',
};

const VIP_STATUS_OPTIONS = [
  'Booked (Pending Office Visit)',
  'Visited Office',
  'ID Activated / Resolved',
  'Gift Claimed',
  'No Show',
];

const GOOGLE_APPS_SCRIPT_CODE = `function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'VIP Token',
      'Date / Time',
      'Driver Name',
      'Mobile Number',
      'Vehicle',
      'Kaam / Service',
      'Status',
      'Source'
    ]);
  }
  var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
  var data = JSON.parse(raw);
  sheet.appendRow([
    data.id || data.token || '',
    data.createdAt || new Date().toISOString(),
    data.name || '',
    data.phone || '',
    data.vehicle || '',
    data.serviceLabel || data.service || '',
    data.status || 'Booked (Pending Office Visit)',
    data.source || 'VIP Fast-Track'
  ]);
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}`;

const ALL_PERMS: { id: AdminPermission; label: string }[] = [
  { id: 'view_registrations', label: 'View Registrations & Tickets' },
  { id: 'manage_drivers', label: 'Manage Top 10 Drivers' },
  { id: 'manage_campaigns', label: 'Manage 100-Ride Challenge' },
  { id: 'manage_sheets', label: 'Manage Google Sheets & Settings' },
  { id: 'manage_team', label: 'Manage Staff Sub-Accounts' },
];

export const AdminConsoleModal: React.FC<AdminConsoleModalProps> = ({
  open,
  onClose,
  onPublicDataChanged,
}) => {
  // Auth held strictly in React memory (never localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'backend' | 'firebase'>('backend');
  const [backendAvailable, setBackendAvailable] = useState<boolean | null>(null);
  const [role, setRole] = useState<'super_admin' | 'staff'>('super_admin');
  const [adminEmail, setAdminEmail] = useState('');
  const [permissions, setPermissions] = useState<AdminPermission[]>([]);
  const [totpEnabled, setTotpEnabled] = useState(false);

  // Status & Login states
  const [starterAllowed, setStarterAllowed] = useState(false);
  const [starterCreds, setStarterCreds] = useState(() => generateRandomStarter());
  const [copiedKey, setCopiedKey] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPasscode, setLoginPasscode] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [login2faCode, setLogin2faCode] = useState('');
  const [googleAuthError, setGoogleAuthError] = useState('');
  const [authError, setAuthError] = useState('');
  const [showPasscodeForm, setShowPasscodeForm] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  // Console Data
  const [activeTab, setActiveTab] = useState<AdminTab>('vip');
  const [vipRows, setVipRows] = useState<VipBookingItem[]>([]);
  const [vipSettingsDraft, setVipSettingsDraft] =
    useState<VipFastTrackSettings>(DEFAULT_VIP_SETTINGS);
  const [vipSaving, setVipSaving] = useState(false);
  const [vipTestSending, setVipTestSending] = useState(false);
  const [vipOauthSyncing, setVipOauthSyncing] = useState(false);
  const [showAppsScriptCode, setShowAppsScriptCode] = useState(false);
  const [registrations, setRegistrations] = useState<AdminRegistrationRow[]>([]);
  const [topDrivers, setTopDrivers] = useState<TopDriverItem[]>([]);
  const [challengeRows, setChallengeRows] = useState<AdminChallengeRow[]>([]);
  const [unblockRows, setUnblockRows] = useState<AdminUnblockRow[]>([]);
  const [topupRows, setTopupRows] = useState<AdminTopupRow[]>([]);
  const [staffRows, setStaffRows] = useState<StaffRow[]>([]);
  const [whatsappSetting, setWhatsappSetting] = useState('923001234567');
  const [spreadsheetId, setSpreadsheetId] = useState('');
  const [formWebhookUrl, setFormWebhookUrl] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Top Driver Form
  const [drvName, setDrvName] = useState('');
  const [drvCity, setDrvCity] = useState('Lahore');
  const [drvVehicle, setDrvVehicle] = useState<VehicleType>('Bike');
  const [drvRides, setDrvRides] = useState('250');
  const [drvRating, setDrvRating] = useState('4.92');
  const [drvLevel, setDrvLevel] = useState<DriverLevel>('Gold');
  const [drvRank, setDrvRank] = useState('1');
  const [challengeRidesDraft, setChallengeRidesDraft] = useState<Record<string, string>>({});

  // Staff Form
  const [stfName, setStfName] = useState('');
  const [stfEmail, setStfEmail] = useState('');
  const [stfPass, setStfPass] = useState('');
  const [stfPerms, setStfPerms] = useState<AdminPermission[]>(['view_registrations']);

  // 2FA & Credentials State
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [manualSecret, setManualSecret] = useState('');
  const [setupVerifyCode, setSetupVerifyCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [credCurrentPass, setCredCurrentPass] = useState('');
  const [credTotp, setCredTotp] = useState('');
  const [credNewEmail, setCredNewEmail] = useState('');
  const [credNewPass, setCredNewPass] = useState('');

  // Google Sheets OAuth & Confirmation Dialog
  const [googleUserEmail, setGoogleUserEmail] = useState<string | null>(null);
  const [sheetsConfirm, setSheetsConfirm] = useState<{
    action: 'create' | 'append';
    summary: string;
  } | null>(null);

  // Live Activity Side Popups Settings State
  const [popupEnabled, setPopupEnabled] = useState(DEFAULT_POPUP_SETTINGS.enabled);
  const [popupInterval, setPopupInterval] = useState(
    String(DEFAULT_POPUP_SETTINGS.intervalSeconds)
  );
  const [popupDuration, setPopupDuration] = useState(
    String(DEFAULT_POPUP_SETTINGS.durationSeconds)
  );
  const [popupTypes, setPopupTypes] = useState<ActivityEventType[]>(
    DEFAULT_POPUP_SETTINGS.enabledTypes
  );
  const [popupNamesText, setPopupNamesText] = useState(
    DEFAULT_POPUP_SETTINGS.customNames.join(', ')
  );
  const [popupCitiesText, setPopupCitiesText] = useState(
    DEFAULT_POPUP_SETTINGS.customCities.join(', ')
  );
  const [popupPreview, setPopupPreview] = useState<RandomizedActivityItem | null>(() =>
    generateRandomActivityEvent(DEFAULT_POPUP_SETTINGS)
  );
  const [popupSaving, setPopupSaving] = useState(false);

  // Locations, QR Codes & Social Pages Settings State
  const [officesDraft, setOfficesDraft] = useState<OfficeLocation[]>(DEFAULT_OFFICES);
  const [qrConfigDraft, setQrConfigDraft] = useState<QrPortalSettings>(DEFAULT_QR_SETTINGS);
  const [socialPagesDraft, setSocialPagesDraft] =
    useState<SocialPagesSettings>(DEFAULT_SOCIAL_PAGES);
  const [locationsSaving, setLocationsSaving] = useState(false);
  const [adminQrTargetKey, setAdminQrTargetKey] = useState<string>('default');
  const [adminQrMode, setAdminQrMode] = useState<'registration' | 'maps' | 'whatsapp'>(
    'registration'
  );
  const [adminQrDataUrl, setAdminQrDataUrl] = useState<string>('');

  const { showToast } = useToast();

  const resolveAdminPreviewUrl = (): string => {
    const selectedOffice = officesDraft.find((o) => o.id === adminQrTargetKey) || officesDraft[0];
    if (adminQrTargetKey === 'default' || !selectedOffice) {
      return (
        qrConfigDraft.defaultRegistrationUrl.trim() ||
        'https://indriveasaanhub.github.io/Indrive-online-registration/#vip-fast-track'
      );
    }
    if (adminQrMode === 'maps') {
      return selectedOffice.mapsUrl || 'https://maps.google.com/?q=Lahore';
    }
    if (adminQrMode === 'whatsapp') {
      const cleanWa = whatsappSetting.replace(/[^0-9]/g, '') || '923001234567';
      return `https://wa.me/${cleanWa}?text=${encodeURIComponent(
        `Assalam-o-Alaikum! Main ${selectedOffice.name} visit karna chahta hun.`
      )}`;
    }
    return (
      selectedOffice.customQrUrl?.trim() ||
      qrConfigDraft.defaultRegistrationUrl.trim() ||
      'https://indriveasaanhub.github.io/Indrive-online-registration/#vip-fast-track'
    );
  };

  useEffect(() => {
    if (!open || activeTab !== 'locations') {
      return;
    }
    let cancelled = false;
    const url = resolveAdminPreviewUrl();
    import('qrcode')
      .then((QRCodeMod) => {
        const QRCode = QRCodeMod.default ?? QRCodeMod;
        return QRCode.toDataURL(url, { width: 220, margin: 2 });
      })
      .then((dataUrl) => {
        if (!cancelled) setAdminQrDataUrl(dataUrl || '');
      })
      .catch(() => {
        if (!cancelled) setAdminQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [open, activeTab, adminQrTargetKey, adminQrMode, officesDraft, qrConfigDraft, whatsappSetting]);

  useEffect(() => {
    const unsub = initGoogleAuth(
      (user) => setGoogleUserEmail(user.email || 'Google Connected'),
      () => setGoogleUserEmail(null)
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!open || token) return;
    if (isStaticHosting()) {
      setBackendAvailable(false);
      setStarterAllowed(false);
      return;
    }
    let cancelled = false;
    fetch('/api/admin/status')
      .then(async (r) => {
        const ct = r.headers.get('content-type') || '';
        if (!r.ok || !ct.includes('application/json')) {
          if (!cancelled) {
            setBackendAvailable(false);
            setStarterAllowed(false);
          }
          return;
        }
        const data = await r.json();
        if (!cancelled) {
          setBackendAvailable(true);
          setStarterAllowed(Boolean(data.starterAllowed));
          setTotpEnabled(Boolean(data.totpEnabled));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBackendAvailable(false);
          setStarterAllowed(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, token]);

  const applyPopupSettingsToForm = (cfg?: ActivityPopupSettings) => {
    if (!cfg) return;
    setPopupEnabled(Boolean(cfg.enabled));
    setPopupInterval(String(cfg.intervalSeconds ?? DEFAULT_POPUP_SETTINGS.intervalSeconds));
    setPopupDuration(String(cfg.durationSeconds ?? DEFAULT_POPUP_SETTINGS.durationSeconds));
    setPopupTypes(
      Array.isArray(cfg.enabledTypes) && cfg.enabledTypes.length > 0
        ? cfg.enabledTypes
        : DEFAULT_POPUP_SETTINGS.enabledTypes
    );
    setPopupNamesText(
      (Array.isArray(cfg.customNames) && cfg.customNames.length > 0
        ? cfg.customNames
        : DEFAULT_POPUP_SETTINGS.customNames
      ).join(', ')
    );
    setPopupCitiesText(
      (Array.isArray(cfg.customCities) && cfg.customCities.length > 0
        ? cfg.customCities
        : DEFAULT_POPUP_SETTINGS.customCities
      ).join(', ')
    );
  };

  const loadFirebaseAdminData = async () => {
    try {
      const [vips, regs, drivers, challenge, unblocks, topups, pubCfg, adminMeta] =
        await Promise.all([
          fetchVipBookingsFirestore(),
          fetchRegistrationsFirestore(),
          fetchTopDriversFirestore(),
          fetchChallengeParticipantsFirestore(),
          fetchUnblockRequestsFirestore(),
          fetchTopupRequestsFirestore(),
          fetchPortalPublicConfig(),
          fetchPortalAdminMeta(),
        ]);
      setVipRows(vips);
      setRegistrations(regs);
      setTopDrivers(drivers);
      setChallengeRows(
        challenge.map((c) => ({
          id: c.id,
          name: c.firstName,
          phone: 'Verified via Hub',
          vehicle: c.vehicle,
          ridesCompleted: c.ridesCompleted,
          targetRides: c.targetRides,
          status: c.status,
          createdAt: '',
        }))
      );
      setUnblockRows(unblocks);
      setTopupRows(topups);
      setStaffRows([]);
      setTotpEnabled(true);
      if (pubCfg) {
        setWhatsappSetting(pubCfg.whatsappNumber || '923001234567');
        applyPopupSettingsToForm(pubCfg.activityPopups);
        if (pubCfg.offices && pubCfg.offices.length > 0) setOfficesDraft(pubCfg.offices);
        if (pubCfg.qrConfig) setQrConfigDraft(pubCfg.qrConfig);
        if (pubCfg.socialPages) setSocialPagesDraft(pubCfg.socialPages);
        if (pubCfg.vipSettings) setVipSettingsDraft(pubCfg.vipSettings);
      }
      setSpreadsheetId(adminMeta.spreadsheetId || '');
      setFormWebhookUrl(adminMeta.formWebhookUrl || '');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not load Firestore admin collections.'
      );
    }
  };

  const loadAdminData = async (authToken: string, modeOverride?: 'backend' | 'firebase') => {
    const mode = modeOverride || authMode;
    if (mode === 'firebase') {
      await loadFirebaseAdminData();
      return;
    }
    const res = await fetch('/api/admin/data', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!res.ok) {
      if (res.status === 401) {
        setToken(null);
      }
      return;
    }
    const data = await res.json();
    setVipRows(data.vipBookings || []);
    setRegistrations(data.registrations || []);
    setTopDrivers(data.topDrivers || []);
    setChallengeRows(data.refreshParticipants || []);
    setUnblockRows(data.unblockRequests || []);
    setTopupRows(data.topupRequests || []);
    setStaffRows(data.staffAccounts || []);
    setTotpEnabled(Boolean(data.totpEnabled));
    if (data.settings) {
      setWhatsappSetting(data.settings.whatsappNumber || '923001234567');
      setSpreadsheetId(data.settings.spreadsheetId || '');
      setFormWebhookUrl(data.settings.formWebhookUrl || '');
      applyPopupSettingsToForm(data.settings.activityPopups);
      if (data.settings.offices && data.settings.offices.length > 0) {
        setOfficesDraft(data.settings.offices);
      }
      if (data.settings.qrConfig) setQrConfigDraft(data.settings.qrConfig);
      if (data.settings.socialPages) setSocialPagesDraft(data.settings.socialPages);
      if (data.settings.vipSettings) setVipSettingsDraft(data.settings.vipSettings);
    }
  };

  const handleAdminGoogleSignIn = async (useExistingSession = false) => {
    setGoogleAuthError('');
    setAuthError('');
    setErrorMsg('');
    setAuthBusy(true);
    try {
      let user = useExistingSession ? auth?.currentUser || null : null;
      if (user) {
        const ok = await verifyAdminAccess(user);
        if (!ok) {
          user = await signInAdminWithGoogle();
        }
      } else {
        user = await signInAdminWithGoogle();
      }
      setAuthMode('firebase');
      setToken('firebase-admin');
      setRole('super_admin');
      setAdminEmail(user.email || OWNER_ADMIN_EMAIL);
      setGoogleUserEmail(user.email || OWNER_ADMIN_EMAIL);
      setPermissions([]);
      setTotpEnabled(true);
      showToast({
        type: 'success',
        title: 'Signed in via Google Owner Account',
        message: user.email || OWNER_ADMIN_EMAIL,
      });
      await loadFirebaseAdminData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Admin Sign-In failed.';
      setGoogleAuthError(msg);
      showToast({ type: 'error', title: 'Google Sign-In Failed', message: msg });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleBootstrap = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(starterCreds),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        setBackendAvailable(false);
        setAuthError(
          `Static hosting detected (no backend server). Please use "Sign in with Google (${OWNER_ADMIN_EMAIL})" above.`
        );
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Could not initialize starter admin.');
        return;
      }
      setAuthMode('backend');
      setToken(data.token);
      setRole(data.role);
      setAdminEmail(data.email);
      setPermissions(data.permissions || []);
      setTotpEnabled(false);
      setCredCurrentPass(starterCreds.passcode);
      setActiveTab('security');
      showToast({
        type: 'success',
        title: 'Starter Admin Claimed',
        message: 'Complete Step 1 (2-Step Verification) before setting owner credentials.',
      });
      await loadAdminData(data.token, 'backend');
    } catch {
      setAuthError(
        `Backend server unavailable. Use "Sign in with Google (${OWNER_ADMIN_EMAIL})" above.`
      );
      showToast({ type: 'error', title: 'Backend server unavailable' });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, passcode: loginPasscode }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        setBackendAvailable(false);
        const msg = `Static hosting (GitHub Pages) has no passcode server. Please sign in with Google (${OWNER_ADMIN_EMAIL}) above.`;
        setAuthError(msg);
        showToast({ type: 'error', title: 'Use Google Sign-In on GitHub Pages', message: msg });
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Login failed.';
        setAuthError(msg);
        showToast({ type: 'error', title: msg });
        return;
      }
      if (data.requires2fa) {
        setChallengeToken(data.challengeToken);
        showToast({ type: 'info', title: '2-Step Verification Required' });
        return;
      }
      setAuthMode('backend');
      setToken(data.token);
      setRole(data.role);
      setAdminEmail(data.email);
      setPermissions(data.permissions || []);
      setTotpEnabled(Boolean(data.totpEnabled));
      showToast({ type: 'success', title: 'Signed in to Admin Console' });
      await loadAdminData(data.token, 'backend');
    } catch {
      const msg = `Backend passcode endpoint is unreachable. Use "Sign in with Google (${OWNER_ADMIN_EMAIL})" above.`;
      setAuthError(msg);
      showToast({ type: 'error', title: 'Use Google Sign-In Above', message: msg });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyLogin2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/login/verify-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeToken, code: login2faCode }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        setBackendAvailable(false);
        setAuthError(`Backend unavailable. Use Google Sign-In (${OWNER_ADMIN_EMAIL}).`);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Invalid 2FA code.');
        return;
      }
      setChallengeToken('');
      setLogin2faCode('');
      setAuthMode('backend');
      setToken(data.token);
      setRole(data.role);
      setAdminEmail(data.email);
      setPermissions(data.permissions || []);
      setTotpEnabled(true);
      await loadAdminData(data.token, 'backend');
    } catch {
      setAuthError('2FA verification failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1800);
  };

  const hasPerm = (p: AdminPermission) =>
    role === 'super_admin' || permissions.includes(p);

  const handleAddDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setErrorMsg('');
    setStatusMsg('');

    if (drvName.trim().length < 2) {
      const msg = 'Driver name must be at least 2 characters.';
      setErrorMsg(msg);
      showToast({ type: 'error', title: msg });
      return;
    }

    if (authMode === 'firebase') {
      try {
        const safeRank = Math.max(1, Math.min(100, Math.round(Number(drvRank) || 1)));
        const safeCity = drvCity.trim().length >= 2 ? drvCity.trim() : 'Lahore';
        const driver: TopDriverItem = {
          id: `drv-rank-${safeRank}`,
          name: drvName.trim(),
          city: safeCity,
          vehicle: drvVehicle,
          ridesCompleted: Math.max(0, Math.round(Number(drvRides) || 0)),
          rating: Math.max(1, Math.min(5, Number(drvRating) || 5)),
          level: drvLevel,
          rank: safeRank,
        };
        await syncDriverToFirestore(driver);
        await loadFirebaseAdminData();
        setDrvName('');
        setStatusMsg('Top Driver updated in Cloud Firestore — live panel synced.');
        showToast({ type: 'success', title: 'Top Driver updated live.' });
        onPublicDataChanged('firebase');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to save driver.';
        setErrorMsg(msg);
        showToast({ type: 'error', title: msg });
      }
      return;
    }

    const res = await fetch('/api/admin/drivers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: drvName,
        city: drvCity,
        vehicle: drvVehicle,
        ridesCompleted: Number(drvRides),
        rating: Number(drvRating),
        level: drvLevel,
        rank: Number(drvRank),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      const msg = data.error || 'Failed to save driver.';
      setErrorMsg(msg);
      showToast({ type: 'error', title: msg });
      return;
    }
    setTopDrivers(data.topDrivers || []);
    if (googleUserEmail && data.driver) {
      try {
        await syncDriverToFirestore(data.driver);
      } catch {
        // Fallback already persisted in server vault
      }
    }
    setDrvName('');
    setStatusMsg('Top Driver updated.');
    showToast({ type: 'success', title: 'Top Driver updated.' });
    onPublicDataChanged('backend');
  };

  const handleSeedStarterDrivers = async () => {
    if (!token || authMode !== 'firebase') return;
    setErrorMsg('');
    setStatusMsg('');
    try {
      await seedTopDriversFirestore(STATIC_FALLBACK_TOP_DRIVERS);
      await loadFirebaseAdminData();
      onPublicDataChanged('firebase');
      setStatusMsg('Default 10 drivers synced to Cloud Firestore.');
      showToast({ type: 'success', title: '10 starter drivers synced to live cloud.' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not sync starter drivers.';
      setErrorMsg(msg);
      showToast({ type: 'error', title: msg });
    }
  };

  const handleSeedStarterChallenge = async () => {
    if (!token || authMode !== 'firebase') return;
    setErrorMsg('');
    setStatusMsg('');
    try {
      await seedChallengeParticipantsFirestore(STATIC_FALLBACK_PARTICIPANTS);
      await loadFirebaseAdminData();
      onPublicDataChanged('firebase');
      setStatusMsg('Starter challenge participants synced to Cloud Firestore.');
      showToast({ type: 'success', title: 'Challenge participants synced to live cloud.' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not sync challenge participants.';
      setErrorMsg(msg);
      showToast({ type: 'error', title: msg });
    }
  };

  const handleDeleteDriver = async (id: string) => {
    if (!token) return;
    if (authMode === 'firebase') {
      try {
        await deleteDriverFromFirestore(id);
        await loadFirebaseAdminData();
        showToast({ type: 'info', title: 'Driver removed from leaderboard.' });
        onPublicDataChanged('firebase');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Could not delete driver.');
      }
      return;
    }
    const res = await fetch(`/api/admin/drivers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (res.ok) {
      setTopDrivers(data.topDrivers || []);
      if (googleUserEmail) {
        try {
          await deleteDriverFromFirestore(id);
        } catch {
          // Ignore if Firestore rules restrict non-owner
        }
      }
      showToast({ type: 'info', title: 'Driver removed from leaderboard.' });
      onPublicDataChanged('backend');
    }
  };

  const handleUpdateChallenge = async (
    id: string,
    ridesCompleted: number,
    status: ChallengeStatus
  ) => {
    if (!token) return;
    if (authMode === 'firebase') {
      const existing = challengeRows.find((c) => c.id === id);
      if (!existing) return;
      try {
        await updateChallengeParticipantFirestore(id, {
          firstName: existing.name,
          vehicle: existing.vehicle,
          ridesCompleted,
          status,
        });
        await loadFirebaseAdminData();
        onPublicDataChanged('firebase');
        setStatusMsg(`Updated ${id} live.`);
        showToast({
          type: 'success',
          title: `Updated ${id}`,
          message: `${ridesCompleted} rides · ${status}`,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not update challenge.';
        setErrorMsg(msg);
        showToast({ type: 'error', title: msg });
      }
      return;
    }
    const res = await fetch(`/api/admin/refresh/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ ridesCompleted, status }),
    });
    if (res.ok) {
      await loadAdminData(token);
      onPublicDataChanged('backend');
      setStatusMsg(`Updated ${id}.`);
      showToast({ type: 'success', title: `Updated ${id}`, message: `${ridesCompleted} rides · ${status}` });
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setErrorMsg('');
    setStatusMsg('');

    if (authMode === 'firebase') {
      try {
        const draftPopups = buildPopupSettingsDraft();
        await Promise.all([
          savePortalPublicConfig(whatsappSetting, draftPopups, {
            offices: officesDraft,
            qrConfig: qrConfigDraft,
            socialPages: socialPagesDraft,
            vipSettings: vipSettingsDraft,
          }),
          savePortalAdminMeta(spreadsheetId, formWebhookUrl),
        ]);
        setStatusMsg('Settings saved to Cloud Firestore — live panel updated.');
        showToast({ type: 'success', title: 'Settings saved live.' });
        onPublicDataChanged('firebase');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to save settings.';
        setErrorMsg(msg);
        showToast({ type: 'error', title: msg });
      }
      return;
    }

    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        whatsappNumber: whatsappSetting,
        spreadsheetId,
        formWebhookUrl,
        vipSettings: vipSettingsDraft,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      const msg = data.error || 'Failed to save settings.';
      setErrorMsg(msg);
      showToast({ type: 'error', title: msg });
      return;
    }
    if (googleUserEmail) {
      savePortalPublicConfig(whatsappSetting, buildPopupSettingsDraft(), {
        offices: officesDraft,
        qrConfig: qrConfigDraft,
        socialPages: socialPagesDraft,
        vipSettings: vipSettingsDraft,
      }).catch(() => {});
    }
    setStatusMsg('Settings saved.');
    showToast({ type: 'success', title: 'Settings saved.' });
    onPublicDataChanged('backend');
  };

  const handleSaveVipSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!token) return;
    setErrorMsg('');
    setStatusMsg('');

    const cleanHook = normalizeVipWebhookInput(vipSettingsDraft.sheetWebhookUrl || '');
    if (cleanHook && !VIP_WEBHOOK_ALLOWED_REGEX.test(cleanHook)) {
      const msg =
        'Paste a valid Google Apps Script URL (script.google.com/...) OR Google Form Pre-Filled Link (docs.google.com/forms/...).';
      setErrorMsg(msg);
      showToast({ type: 'error', title: 'Invalid Sheet Sync URL', message: msg });
      return;
    }
    if (cleanHook && isGoogleFormUrl(cleanHook) && !cleanHook.includes('entry.')) {
      const msg =
        'For Google Form auto-sync, use "Get pre-filled link" (it contains entry.12345 fields) instead of the plain form link.';
      setErrorMsg(msg);
      showToast({ type: 'error', title: 'Use Pre-Filled Google Form Link', message: msg });
      return;
    }

    setVipSaving(true);
    try {
      const popupDraft = buildPopupSettingsDraft();
      const cleanedVip: VipFastTrackSettings = {
        ...vipSettingsDraft,
        sheetWebhookUrl: cleanHook,
        googleSheetUrl: (vipSettingsDraft.googleSheetUrl || '').trim(),
        headline: (vipSettingsDraft.headline || '').trim(),
        urgencyLine: (vipSettingsDraft.urgencyLine || '').trim(),
        submitButtonText: (vipSettingsDraft.submitButtonText || '').trim(),
      };
      if (authMode === 'firebase') {
        await savePortalPublicConfig(whatsappSetting, popupDraft, {
          offices: officesDraft,
          qrConfig: qrConfigDraft,
          socialPages: socialPagesDraft,
          vipSettings: cleanedVip,
        });
        setVipSettingsDraft(cleanedVip);
        setStatusMsg('VIP Fast-Track & Google Sheet Auto-Sync saved live to Cloud Firestore.');
        showToast({
          type: 'success',
          title: 'VIP & Google Sheet Auto-Sync Saved!',
          message: cleanedVip.sheetWebhookUrl
            ? 'New submissions will auto-send to your Google Sheet.'
            : 'VIP settings updated.',
        });
        onPublicDataChanged('firebase');
        return;
      }

      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          vipSettings: cleanedVip,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Failed to save VIP & Sheet settings.';
        setErrorMsg(msg);
        showToast({ type: 'error', title: msg });
        return;
      }
      if (data.settings?.vipSettings) {
        setVipSettingsDraft(data.settings.vipSettings);
      }
      if (googleUserEmail) {
        savePortalPublicConfig(whatsappSetting, popupDraft, {
          offices: officesDraft,
          qrConfig: qrConfigDraft,
          socialPages: socialPagesDraft,
          vipSettings: cleanedVip,
        }).catch(() => {});
      }
      setStatusMsg('VIP Fast-Track & Google Sheet Auto-Sync saved.');
      showToast({
        type: 'success',
        title: 'VIP & Google Sheet Auto-Sync Saved!',
      });
      onPublicDataChanged('backend');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save VIP settings.';
      setErrorMsg(msg);
      showToast({ type: 'error', title: 'Save failed', message: msg });
    } finally {
      setVipSaving(false);
    }
  };

  const handleTestVipWebhook = async () => {
    const cleanHook = normalizeVipWebhookInput(vipSettingsDraft.sheetWebhookUrl || '');
    if (!cleanHook || !VIP_WEBHOOK_ALLOWED_REGEX.test(cleanHook)) {
      const msg =
        'Paste a valid Google Apps Script URL OR Google Form Pre-Filled Link first.';
      setErrorMsg(msg);
      showToast({ type: 'error', title: 'Missing Auto-Sync URL', message: msg });
      return;
    }
    if (isGoogleFormUrl(cleanHook) && !cleanHook.includes('entry.')) {
      const msg =
        'Google Form link must be a "Get pre-filled link" with entry.XXXXX field IDs.';
      setErrorMsg(msg);
      showToast({ type: 'error', title: 'Use Pre-Filled Form Link', message: msg });
      return;
    }
    setErrorMsg('');
    setStatusMsg('');
    setVipTestSending(true);
    try {
      const sent = await dispatchVipToSheetWebhook(cleanHook, {
        id: 'VIP-TEST01',
        token: 'VIP-TEST01',
        createdAt: new Date().toISOString(),
        name: 'Test Driver (AsaanHub)',
        phone: '03001234567',
        vehicle: 'Bike',
        service: 'new_id',
        serviceLabel: 'New Free ID',
        status: 'Test Row (Safe to Delete)',
        source: 'Admin Panel Test',
      });
      if (!sent) {
        throw new Error('Could not format webhook payload.');
      }
      const msg =
        'Test row sent! Open your Google Sheet in 2–3 seconds to confirm the new row appeared.';
      setStatusMsg(msg);
      showToast({ type: 'success', title: 'Test Row Sent to Google Sheet!', message: msg });
    } catch {
      const msg = 'Could not reach webhook URL. Verify the link and try again.';
      setErrorMsg(msg);
      showToast({ type: 'error', title: 'Test Failed', message: msg });
    } finally {
      setVipTestSending(false);
    }
  };

  const handleUpdateVipStatus = async (id: string, nextStatus: string) => {
    if (!token) return;
    setErrorMsg('');
    try {
      if (authMode === 'firebase') {
        await updateVipBookingFirestore(id, { status: nextStatus });
      } else {
        const res = await fetch(`/api/admin/vip-bookings/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: nextStatus }),
        });
        if (!res.ok) {
          throw new Error('Could not update VIP status.');
        }
      }
      setVipRows((prev) => prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r)));
      showToast({ type: 'success', title: `Updated ${id}`, message: nextStatus });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Status update failed.';
      setErrorMsg(msg);
      showToast({ type: 'error', title: msg });
    }
  };

  const handleExportVipCsv = () => {
    const header = [
      'VIP Token',
      'Date / Time',
      'Driver Name',
      'Mobile Number',
      'Vehicle',
      'Kaam / Service',
      'Status',
      'Sheet Auto-Sent',
      'Sheet Synced',
    ];
    const escapeCsv = (val: string) => `"${sanitizeSheetCell(val).replace(/"/g, '""')}"`;
    const lines = [
      header.map(escapeCsv).join(','),
      ...vipRows.map((v) =>
        [
          v.id,
          v.createdAt,
          v.name,
          v.phone,
          v.vehicle,
          VIP_SERVICE_LABELS[v.service] || v.service,
          v.status,
          v.sheetAutoSent ? 'Yes' : 'No',
          v.sheetSynced ? 'Yes' : 'No',
        ]
          .map((cell) => escapeCsv(String(cell)))
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `asaanhub-vip-tokens-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast({ type: 'success', title: 'VIP CSV Exported', message: `${vipRows.length} rows downloaded.` });
  };

  const handleOAuthSyncVipToSheet = async () => {
    if (!token) return;
    setErrorMsg('');
    setStatusMsg('');

    setVipOauthSyncing(true);
    try {
      let accessToken = getCachedSheetsAccessToken();
      if (!accessToken) {
        const res = await googleSignInForSheets();
        accessToken = res.accessToken;
        setGoogleUserEmail(res.user.email || 'Google Connected');
      }

      let activeSheetId = spreadsheetId.trim();
      let firstTab = 'Sheet1';

      if (!activeSheetId) {
        const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            properties: { title: 'inDrive AsaanHub VIP Fast-Track Leads' },
          }),
        });
        const created = await createRes.json();
        if (!createRes.ok || !created.spreadsheetId) {
          throw new Error(created.error?.message || 'Failed to create Google Sheet.');
        }
        activeSheetId = String(created.spreadsheetId);
        firstTab = created.sheets?.[0]?.properties?.title || 'Sheet1';

        await fetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
            activeSheetId
          )}/values/${encodeURIComponent(`${firstTab}!A1`)}?valueInputOption=RAW`,
          {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              values: [
                [
                  'VIP Token',
                  'Date / Time',
                  'Driver Name',
                  'Mobile Number',
                  'Vehicle',
                  'Kaam / Service',
                  'Status',
                  'Source',
                ],
              ],
            }),
          }
        );

        setSpreadsheetId(activeSheetId);
        const sheetLink = `https://docs.google.com/spreadsheets/d/${activeSheetId}`;
        const nextVipSettings: VipFastTrackSettings = {
          ...vipSettingsDraft,
          googleSheetUrl: vipSettingsDraft.googleSheetUrl?.trim() || sheetLink,
        };
        setVipSettingsDraft(nextVipSettings);

        if (authMode === 'firebase') {
          await Promise.all([
            savePortalAdminMeta(activeSheetId, formWebhookUrl),
            savePortalPublicConfig(whatsappSetting, buildPopupSettingsDraft(), {
              offices: officesDraft,
              qrConfig: qrConfigDraft,
              socialPages: socialPagesDraft,
              vipSettings: nextVipSettings,
            }),
          ]);
        } else {
          await fetch('/api/admin/settings', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              spreadsheetId: activeSheetId,
              vipSettings: nextVipSettings,
            }),
          });
        }
      } else {
        const metaRes = await fetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
            activeSheetId
          )}?fields=sheets.properties.title`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const meta = await metaRes.json();
        if (!metaRes.ok) {
          throw new Error(meta.error?.message || 'Could not read spreadsheet metadata.');
        }
        firstTab = meta.sheets?.[0]?.properties?.title || 'Sheet1';
      }

      const unsynced = vipRows.filter((v) => !v.sheetSynced && !v.sheetAutoSent);
      const targetRows = unsynced.length > 0 ? unsynced : vipRows.filter((v) => !v.sheetSynced);

      if (targetRows.length === 0) {
        const okMsg =
          'Google Sheet created & linked! New VIP bookings can be synced here anytime in 1 click.';
        setStatusMsg(okMsg);
        showToast({ type: 'success', title: 'Google Sheet Ready', message: okMsg });
        return;
      }

      const rows = targetRows.map((v) => [
        sanitizeSheetCell(v.id),
        sanitizeSheetCell(v.createdAt),
        sanitizeSheetCell(v.name),
        sanitizeSheetCell(v.phone),
        sanitizeSheetCell(v.vehicle),
        sanitizeSheetCell(VIP_SERVICE_LABELS[v.service] || v.service),
        sanitizeSheetCell(v.status),
        'VIP Fast-Track',
      ]);

      const appendRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
          activeSheetId
        )}/values/${encodeURIComponent(`${firstTab}!A:H`)}:append?valueInputOption=RAW`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ values: rows }),
        }
      );
      const appendData = await appendRes.json();
      if (!appendRes.ok) {
        throw new Error(appendData.error?.message || 'Failed to append VIP rows.');
      }

      const syncedIds = targetRows.map((v) => v.id);
      if (authMode === 'firebase') {
        await markVipBookingsSyncedFirestore(syncedIds);
      } else {
        await fetch('/api/admin/vip-bookings/mark-synced', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ ids: syncedIds }),
        });
      }
      setVipRows((prev) =>
        prev.map((r) => (syncedIds.includes(r.id) ? { ...r, sheetSynced: true } : r))
      );
      const okMsg = `Synced ${targetRows.length} VIP token(s) to your Google Sheet!`;
      setStatusMsg(okMsg);
      showToast({ type: 'success', title: okMsg });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sheet OAuth sync failed.';
      setErrorMsg(msg);
      showToast({ type: 'error', title: msg });
    } finally {
      setVipOauthSyncing(false);
    }
  };

  const buildPopupSettingsDraft = (): ActivityPopupSettings => {
    const names = popupNamesText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const cities = popupCitiesText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    return {
      enabled: popupEnabled,
      intervalSeconds: Math.max(4, Math.min(120, Math.round(Number(popupInterval) || 9))),
      durationSeconds: Math.max(3, Math.min(20, Math.round(Number(popupDuration) || 5))),
      enabledTypes: popupTypes,
      customNames: names.length > 0 ? names : DEFAULT_POPUP_SETTINGS.customNames,
      customCities: cities.length > 0 ? cities : DEFAULT_POPUP_SETTINGS.customCities,
    };
  };

  const handleSavePopupSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setErrorMsg('');
    setStatusMsg('');

    if (popupEnabled && popupTypes.length === 0) {
      const msg = 'Select at least one popup event type when live popups are enabled.';
      setErrorMsg(msg);
      showToast({ type: 'error', title: msg });
      return;
    }

    setPopupSaving(true);
    try {
      const draft = buildPopupSettingsDraft();
      if (authMode === 'firebase') {
        await savePortalPublicConfig(whatsappSetting, draft, {
          offices: officesDraft,
          qrConfig: qrConfigDraft,
          socialPages: socialPagesDraft,
          vipSettings: vipSettingsDraft,
        });
        applyPopupSettingsToForm(draft);
        setStatusMsg('Live Activity Side Popup settings saved to Cloud Firestore.');
        showToast({
          type: 'success',
          title: draft.enabled ? 'Live Popups Enabled & Saved' : 'Live Popups Paused & Saved',
          message: `Every ${draft.intervalSeconds}s · Visible ${draft.durationSeconds}s`,
        });
        onPublicDataChanged('firebase');
        return;
      }

      const res = await fetch('/api/admin/popup-settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Failed to save popup settings.';
        setErrorMsg(msg);
        showToast({ type: 'error', title: msg });
        return;
      }
      if (googleUserEmail) {
        savePortalPublicConfig(whatsappSetting, draft, {
          offices: officesDraft,
          qrConfig: qrConfigDraft,
          socialPages: socialPagesDraft,
          vipSettings: vipSettingsDraft,
        }).catch(() => {});
      }
      applyPopupSettingsToForm(data.activityPopups);
      setStatusMsg('Live Activity Side Popup settings saved.');
      showToast({
        type: 'success',
        title: draft.enabled ? 'Live Popups Enabled & Saved' : 'Live Popups Paused & Saved',
        message: `Every ${draft.intervalSeconds}s · Visible ${draft.durationSeconds}s`,
      });
      onPublicDataChanged('backend');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save popup settings.';
      setErrorMsg(msg);
      showToast({ type: 'error', title: 'Save failed', message: msg });
    } finally {
      setPopupSaving(false);
    }
  };

  const handleSaveLocationsAndSocial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setErrorMsg('');
    setStatusMsg('');

    const validOffices = officesDraft.filter((o) => o.name.trim() && o.address.trim());
    if (validOffices.length === 0) {
      const msg = 'Keep at least one office location with Name and Street Address.';
      setErrorMsg(msg);
      showToast({ type: 'error', title: msg });
      return;
    }

    setLocationsSaving(true);
    try {
      const popupDraft = buildPopupSettingsDraft();
      if (authMode === 'firebase') {
        await savePortalPublicConfig(whatsappSetting, popupDraft, {
          offices: validOffices,
          qrConfig: qrConfigDraft,
          socialPages: socialPagesDraft,
          vipSettings: vipSettingsDraft,
        });
        setOfficesDraft(validOffices);
        setStatusMsg('Locations, QR Codes & Social Pages saved live to Cloud Firestore.');
        showToast({
          type: 'success',
          title: 'Locations, QR & Social Saved Live!',
          message: `${validOffices.length} offices & TikTok/FB previews updated.`,
        });
        onPublicDataChanged('firebase');
        return;
      }

      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          offices: validOffices,
          qrConfig: qrConfigDraft,
          socialPages: socialPagesDraft,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Failed to save locations and QR settings.';
        setErrorMsg(msg);
        showToast({ type: 'error', title: msg });
        return;
      }
      if (data.settings?.offices) setOfficesDraft(data.settings.offices);
      if (data.settings?.qrConfig) setQrConfigDraft(data.settings.qrConfig);
      if (data.settings?.socialPages) setSocialPagesDraft(data.settings.socialPages);

      if (googleUserEmail) {
        savePortalPublicConfig(whatsappSetting, popupDraft, {
          offices: validOffices,
          qrConfig: qrConfigDraft,
          socialPages: socialPagesDraft,
          vipSettings: vipSettingsDraft,
        }).catch(() => {});
      }
      setStatusMsg('Locations, QR Codes & Social Pages saved.');
      showToast({
        type: 'success',
        title: 'Locations, QR & Social Saved!',
        message: `${validOffices.length} offices & TikTok/FB previews updated.`,
      });
      onPublicDataChanged('backend');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save locations & QR settings.';
      setErrorMsg(msg);
      showToast({ type: 'error', title: 'Save failed', message: msg });
    } finally {
      setLocationsSaving(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    try {
      const result = await googleSignInForSheets();
      setGoogleUserEmail(result.user.email || 'Google Connected');
      setStatusMsg('Google Sheets authorization active in memory.');
    } catch {
      setErrorMsg('Google sign-in was cancelled or blocked.');
    }
  };

  const executeConfirmedSheetsAction = async () => {
    if (!sheetsConfirm || !token) return;
    const action = sheetsConfirm.action;
    setSheetsConfirm(null);
    setErrorMsg('');
    setStatusMsg('');

    let accessToken = getCachedSheetsAccessToken();
    if (!accessToken) {
      try {
        const res = await googleSignInForSheets();
        accessToken = res.accessToken;
        setGoogleUserEmail(res.user.email || 'Google Connected');
      } catch {
        setErrorMsg('Please sign in with Google to authorize Sheets access.');
        return;
      }
    }

    try {
      if (action === 'create') {
        const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            properties: { title: 'inDrive AsaanHub VIP Fast-Track Leads' },
          }),
        });
        const created = await createRes.json();
        if (!createRes.ok || !created.spreadsheetId) {
          setErrorMsg(created.error?.message || 'Failed to create Google Sheet.');
          return;
        }
        const newId = String(created.spreadsheetId);
        const firstTab = created.sheets?.[0]?.properties?.title || 'Sheet1';
        await fetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
            newId
          )}/values/${encodeURIComponent(`${firstTab}!A1`)}?valueInputOption=RAW`,
          {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              values: [
                [
                  'VIP Token',
                  'Date / Time',
                  'Driver Name',
                  'Mobile Number',
                  'Vehicle',
                  'Kaam / Service',
                  'Status',
                  'Source',
                ],
              ],
            }),
          }
        );

        setSpreadsheetId(newId);
        if (authMode === 'firebase') {
          await savePortalAdminMeta(newId, formWebhookUrl);
        } else {
          await fetch('/api/admin/settings', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ spreadsheetId: newId }),
          });
        }
        setStatusMsg(`Created Spreadsheet ${newId} and linked it.`);
        showToast({ type: 'success', title: 'Google Spreadsheet Created', trackingId: newId });
      } else {
        if (!spreadsheetId.trim()) {
          const msg = 'Enter or create a Spreadsheet ID first.';
          setErrorMsg(msg);
          showToast({ type: 'error', title: msg });
          return;
        }
        const unsynced = registrations.filter((r) => !r.sheetSynced);
        if (unsynced.length === 0) {
          setStatusMsg('All registration rows are already synced.');
          showToast({ type: 'info', title: 'All registration rows are already synced.' });
          return;
        }

        const metaRes = await fetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
            spreadsheetId.trim()
          )}?fields=sheets.properties.title`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const meta = await metaRes.json();
        if (!metaRes.ok) {
          const msg = meta.error?.message || 'Could not read spreadsheet metadata.';
          setErrorMsg(msg);
          showToast({ type: 'error', title: msg });
          return;
        }
        const firstTab = meta.sheets?.[0]?.properties?.title || 'Sheet1';
        const rows = unsynced.map((r) => [
          sanitizeSheetCell(r.id),
          sanitizeSheetCell(r.fullName),
          sanitizeSheetCell(r.whatsapp),
          sanitizeSheetCell(r.vehicle),
          sanitizeSheetCell(r.licenseType),
          sanitizeSheetCell(r.city),
          sanitizeSheetCell(r.notes),
          sanitizeSheetCell(r.status),
          sanitizeSheetCell(r.createdAt),
        ]);

        const appendRes = await fetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
            spreadsheetId.trim()
          )}/values/${encodeURIComponent(`${firstTab}!A:I`)}:append?valueInputOption=RAW`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ values: rows }),
          }
        );
        const appendData = await appendRes.json();
        if (!appendRes.ok) {
          const msg = appendData.error?.message || 'Failed to append rows.';
          setErrorMsg(msg);
          showToast({ type: 'error', title: msg });
          return;
        }

        const syncedIds = unsynced.map((u) => u.id);
        if (authMode === 'firebase') {
          await markRegistrationsSyncedFirestore(syncedIds);
        } else {
          await fetch('/api/admin/registrations/mark-synced', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ ids: syncedIds }),
          });
        }
        await loadAdminData(token);
        const successText = `Appended ${unsynced.length} row(s) safely with RAW mode.`;
        setStatusMsg(successText);
        showToast({ type: 'success', title: successText });
      }
    } catch {
      setErrorMsg('Google Sheets operation failed.');
      showToast({ type: 'error', title: 'Google Sheets operation failed.' });
    }
  };

  const handleGenerate2faQr = async () => {
    if (!token) return;
    setErrorMsg('');
    const res = await fetch('/api/admin/2fa/setup', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok) {
      const msg = data.error || 'Could not generate 2FA QR.';
      setErrorMsg(msg);
      showToast({ type: 'error', title: msg });
      return;
    }
    setQrDataUrl(data.qrDataUrl);
    setManualSecret(data.manualSecret);
    showToast({ type: 'info', title: 'Authenticator QR Code Ready' });
  };

  const handleVerify2faSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setErrorMsg('');
    const res = await fetch('/api/admin/2fa/verify-setup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ code: setupVerifyCode }),
    });
    const data = await res.json();
    if (!res.ok) {
      const msg = data.error || '2FA verification failed.';
      setErrorMsg(msg);
      showToast({ type: 'error', title: msg });
      return;
    }
    setTotpEnabled(true);
    setRecoveryCodes(data.recoveryCodes || []);
    setSetupVerifyCode('');
    setStatusMsg('Step 1 complete! 2-Step Verification is active. Step 2 is now unlocked.');
    showToast({ type: 'success', title: '2-Step Verification Active' });
  };

  const handleUpdateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setErrorMsg('');
    setStatusMsg('');
    const res = await fetch('/api/admin/credentials', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        currentPasscode: credCurrentPass,
        totpCode: credTotp,
        newEmail: credNewEmail,
        newPasscode: credNewPass,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || 'Could not update credentials.');
      return;
    }
    setAdminEmail(data.email);
    setCredCurrentPass('');
    setCredTotp('');
    setCredNewPass('');
    setStatusMsg(`Real admin email & passcode saved for ${data.email}.`);
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setErrorMsg('');
    const res = await fetch('/api/admin/staff', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: stfName,
        email: stfEmail,
        passcode: stfPass,
        permissions: stfPerms,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || 'Failed to create staff account.');
      return;
    }
    setStfName('');
    setStfEmail('');
    setStfPass('');
    await loadAdminData(token);
    setStatusMsg('Staff sub-account created.');
  };

  const handleDeleteStaff = async (id: string) => {
    if (!token) return;
    await fetch(`/api/admin/staff/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await loadAdminData(token);
  };

  if (!open) return null;

  return (
    <div
      dir="ltr"
      className="fixed inset-0 z-50 bg-[#141414]/65 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
    >
      <div className="w-full max-w-5xl max-h-[92vh] rounded-3xl bg-[#fafcf6] dark:bg-[#161616] text-[#141414] dark:text-white shadow-2xl border border-[#141414]/15 dark:border-[#C0F11C]/30 flex flex-col overflow-hidden">
        {/* Top Bar with BrandLogo */}
        <div className="bg-[#141414] text-white px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo size="sm" variant="light" />
            <div className="min-w-0">
              <div className="font-display font-extrabold text-sm sm:text-base truncate">
                inDrive AsaanHub — Admin Console
              </div>
              {token && (
                <div className="text-[11px] text-[#C0F11C] truncate">
                  {adminEmail} · {role === 'super_admin' ? 'Owner (Super Admin)' : 'Staff Sub-Account'}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {token && (
              <button
                type="button"
                onClick={() => {
                  if (authMode === 'firebase') {
                    signOutGoogle().catch(() => {});
                  }
                  setToken(null);
                  setChallengeToken('');
                  setQrDataUrl('');
                }}
                className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Admin Console"
              className="min-h-[38px] min-w-[38px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {!token ? (
            <div className="max-w-md mx-auto space-y-5 py-4">
              {/* Primary Google Owner Sign-In (Works on GitHub Pages + Cloud Deployments) */}
              <div className="glass-card rounded-2xl p-5 sm:p-6 space-y-3.5 border border-[#C0F11C]/45">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[#141414] dark:text-[#C0F11C]" />
                    <h3 className="font-display font-extrabold text-base sm:text-lg dark:text-white">
                      Owner Google Sign-In
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#C0F11C] text-[#141414] text-[10px] font-extrabold uppercase tracking-wide">
                    GitHub Pages Ready
                  </span>
                </div>

                <p className="text-xs text-[#141414]/75 dark:text-white/75 leading-relaxed">
                  Sign in securely with your authorized Google account (
                  <span className="font-mono font-bold text-[#141414] dark:text-[#C0F11C]">
                    {OWNER_ADMIN_EMAIL}
                  </span>
                  ). Works directly via Cloud Firestore on GitHub Pages without a Node server.
                </p>

                {googleUserEmail && googleUserEmail.toLowerCase() === OWNER_ADMIN_EMAIL && (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => handleAdminGoogleSignIn(true)}
                    className="w-full min-h-[44px] rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Continue as {googleUserEmail}</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => handleAdminGoogleSignIn(false)}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-white dark:bg-[#222222] border border-[#141414]/20 dark:border-white/20 hover:bg-[#141414]/5 dark:hover:bg-white/10 text-[#141414] dark:text-white text-sm font-extrabold inline-flex items-center justify-center gap-2.5 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                  <span>{authBusy ? 'Signing in...' : 'Sign in with Google'}</span>
                </button>

                {googleAuthError && (
                  <div className="rounded-xl bg-red-50 dark:bg-red-950/70 border border-red-200 dark:border-red-500/40 px-3 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300 leading-relaxed">
                    {googleAuthError}
                  </div>
                )}

                {backendAvailable === false && (
                  <div className="rounded-xl bg-[#141414]/5 dark:bg-white/[0.06] px-3 py-2 text-[11px] text-[#141414]/70 dark:text-white/70 leading-relaxed">
                    Static GitHub Pages hosting detected: Email/Passcode login requires the Node server, so Google Sign-In above is used to authenticate directly with Firestore.
                  </div>
                )}
              </div>

              {backendAvailable === true && !challengeToken && !starterAllowed && !showPasscodeForm && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setShowPasscodeForm(true)}
                    className="text-xs font-bold text-[#141414]/65 dark:text-white/65 hover:text-[#141414] dark:hover:text-[#C0F11C] underline underline-offset-4 cursor-pointer"
                  >
                    Staff / Server Passcode Login (Not for Gmail Password)
                  </button>
                </div>
              )}

              {backendAvailable === true && (challengeToken || starterAllowed || showPasscodeForm) && (
                challengeToken ? (
                  <form
                    onSubmit={handleVerifyLogin2fa}
                    className="glass-card rounded-2xl p-6 space-y-4"
                  >
                    <div className="flex items-center gap-2 text-[#141414] dark:text-white">
                      <ShieldCheck className="w-5 h-5 dark:text-[#C0F11C]" />
                      <h3 className="font-display font-extrabold text-lg">
                        Step 2: 2-Step Verification
                      </h3>
                    </div>
                    <p className="text-xs text-[#141414]/70 dark:text-white/75">
                      Enter the 6-digit code from your Authenticator app or an unused single-use recovery code.
                    </p>
                    <input
                      type="text"
                      required
                      value={login2faCode}
                      onChange={(e) => setLogin2faCode(e.target.value)}
                      placeholder="6-digit code or XXXX-XXXX"
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-[#141414]/20 font-mono text-sm text-[#141414]"
                    />
                    {authError && (
                      <div className="rounded-xl bg-red-50 dark:bg-red-950/70 border border-red-200 dark:border-red-500/40 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-300">
                        {authError}
                      </div>
                    )}
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={authBusy}
                        className="flex-1 min-h-[44px] rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-sm cursor-pointer"
                      >
                        Verify & Enter
                      </button>
                      <button
                        type="button"
                        onClick={() => setChallengeToken('')}
                        className="min-h-[44px] px-4 rounded-xl border border-[#141414]/15 dark:border-white/15 text-xs font-bold dark:text-white cursor-pointer"
                      >
                        Back
                      </button>
                    </div>
                  </form>
                ) : starterAllowed ? (
                  <div className="glass-card rounded-2xl p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-[#141414]/60 dark:text-[#C0F11C]">
                          First-Run Starter Setup
                        </div>
                        <h3 className="font-display font-extrabold text-lg dark:text-white">
                          Random Starter Credentials Generated
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStarterCreds(generateRandomStarter())}
                        className="min-h-[38px] px-3 rounded-xl bg-[#141414]/5 dark:bg-white/10 hover:bg-[#141414]/10 dark:hover:bg-white/15 text-xs font-bold dark:text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 dark:text-[#C0F11C]" />
                        <span>Regenerate</span>
                      </button>
                    </div>

                    <p className="text-xs text-[#141414]/70 dark:text-white/75 leading-relaxed">
                      Save these starter credentials, claim access, then enable 2-Step Verification (Step 1) before setting your permanent email & passcode (Step 2).
                    </p>

                    <div className="space-y-2.5 text-xs">
                      <div className="rounded-xl bg-white dark:bg-[#1f1f1f] border border-[#141414]/15 dark:border-white/15 p-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[#141414]/55 dark:text-white/60">Starter Email</div>
                          <div className="font-mono font-bold truncate dark:text-white">
                            {starterCreds.email}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText('email', starterCreds.email)}
                          className="min-h-[34px] px-2.5 rounded-lg bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedKey === 'email' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>Copy</span>
                        </button>
                      </div>

                      <div className="rounded-xl bg-white dark:bg-[#1f1f1f] border border-[#141414]/15 dark:border-white/15 p-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[#141414]/55 dark:text-white/60">Starter Passcode</div>
                          <div className="font-mono font-bold truncate dark:text-white">
                            {starterCreds.passcode}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText('pass', starterCreds.passcode)}
                          className="min-h-[34px] px-2.5 rounded-lg bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedKey === 'pass' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>Copy</span>
                        </button>
                      </div>
                    </div>

                    {authError && (
                      <div className="rounded-xl bg-red-50 dark:bg-red-950/70 border border-red-200 dark:border-red-500/40 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-300">
                        {authError}
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={handleBootstrap}
                      className="w-full min-h-[46px] rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-sm transition-colors cursor-pointer"
                    >
                      Claim Starter Admin & Configure 2-Step
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleLogin}
                    className="glass-card rounded-2xl p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Lock className="w-5 h-5" />
                        <h3 className="font-display font-extrabold text-lg">
                          Staff / Server Passcode Login
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowPasscodeForm(false)}
                        className="text-xs font-bold text-[#141414]/60 dark:text-white/65 hover:underline cursor-pointer"
                      >
                        Hide
                      </button>
                    </div>

                    <p className="text-[11px] text-[#141414]/70 dark:text-white/70 leading-relaxed">
                      Do not enter your Gmail password here. To sign in with{' '}
                      <span className="font-mono font-bold">{OWNER_ADMIN_EMAIL}</span>, click{' '}
                      <strong>Sign in with Google</strong> above.
                    </p>

                    <div>
                      <label className="block text-xs font-bold mb-1">Staff / Server Email</label>
                      <input
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="staff@asaanhub.pk"
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-[#141414]/15 text-sm text-[#141414]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1">Server / Staff Passcode</label>
                      <input
                        type="password"
                        required
                        value={loginPasscode}
                        onChange={(e) => setLoginPasscode(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-[#141414]/15 text-sm text-[#141414]"
                      />
                    </div>

                    {authError && (
                      <div className="rounded-xl bg-red-50 dark:bg-red-950/70 border border-red-200 dark:border-red-500/40 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-300">
                        {authError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full min-h-[46px] rounded-xl bg-[#141414] dark:bg-[#C0F11C] hover:bg-[#242424] dark:hover:bg-[#aee008] text-[#C0F11C] dark:text-[#141414] font-extrabold text-sm cursor-pointer"
                    >
                      Sign In with Passcode
                    </button>
                  </form>
                )
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Navigation Tabs */}
              <div className="flex flex-wrap gap-1.5 bg-[#141414]/5 dark:bg-white/5 p-1.5 rounded-2xl">
                {hasPerm('view_registrations') && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('vip')}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${
                      activeTab === 'vip'
                        ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414]'
                        : 'text-[#141414]/75 dark:text-white/75 hover:text-[#141414] dark:hover:text-white'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>VIP Tokens ({vipRows.length})</span>
                  </button>
                )}
                {hasPerm('view_registrations') && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('registrations')}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-bold cursor-pointer ${
                      activeTab === 'registrations'
                        ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414]'
                        : 'text-[#141414]/75 dark:text-white/75 hover:text-[#141414] dark:hover:text-white'
                    }`}
                  >
                    Legacy Regs ({registrations.length})
                  </button>
                )}
                {hasPerm('manage_drivers') && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('drivers')}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-bold cursor-pointer ${
                      activeTab === 'drivers'
                        ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414]'
                        : 'text-[#141414]/75 dark:text-white/75 hover:text-[#141414] dark:hover:text-white'
                    }`}
                  >
                    Top Drivers
                  </button>
                )}
                {hasPerm('manage_campaigns') && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('challenge')}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-bold cursor-pointer ${
                      activeTab === 'challenge'
                        ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414]'
                        : 'text-[#141414]/75 dark:text-white/75 hover:text-[#141414] dark:hover:text-white'
                    }`}
                  >
                    100-Ride Challenge
                  </button>
                )}
                {hasPerm('view_registrations') && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('tickets')}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-bold cursor-pointer ${
                      activeTab === 'tickets'
                        ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414]'
                        : 'text-[#141414]/75 dark:text-white/75 hover:text-[#141414] dark:hover:text-white'
                    }`}
                  >
                    Top-Up & Appeals
                  </button>
                )}
                {hasPerm('manage_campaigns') && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('popups')}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${
                      activeTab === 'popups'
                        ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414]'
                        : 'text-[#141414]/75 dark:text-white/75 hover:text-[#141414] dark:hover:text-white'
                    }`}
                  >
                    <BellRing className="w-3.5 h-3.5" />
                    <span>Live Popups {popupEnabled ? '· ON' : '· OFF'}</span>
                  </button>
                )}
                {hasPerm('manage_sheets') && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('locations')}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${
                      activeTab === 'locations'
                        ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414]'
                        : 'text-[#141414]/75 dark:text-white/75 hover:text-[#141414] dark:hover:text-white'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Locations, QR & Social</span>
                  </button>
                )}
                {hasPerm('manage_sheets') && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('sheets')}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${
                      activeTab === 'sheets'
                        ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414]'
                        : 'text-[#141414]/75 dark:text-white/75 hover:text-[#141414] dark:hover:text-white'
                    }`}
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>VIP Sheet & Settings</span>
                  </button>
                )}
                {authMode === 'backend' && hasPerm('manage_team') && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('staff')}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-bold cursor-pointer ${
                      activeTab === 'staff'
                        ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414]'
                        : 'text-[#141414]/75 dark:text-white/75 hover:text-[#141414] dark:hover:text-white'
                    }`}
                  >
                    Staff Accounts
                  </button>
                )}
                {authMode === 'backend' && role === 'super_admin' && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('security')}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-bold cursor-pointer ${
                      activeTab === 'security'
                        ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414]'
                        : 'text-[#141414]/75 dark:text-white/75 hover:text-[#141414] dark:hover:text-white'
                    }`}
                  >
                    2-Step & Security {!totpEnabled ? '(!)' : ''}
                  </button>
                )}
              </div>

              {statusMsg && (
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/35 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  {statusMsg}
                </div>
              )}
              {errorMsg && (
                <div className="rounded-xl bg-red-50 dark:bg-red-950/70 border border-red-200 dark:border-red-500/40 px-4 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300">
                  {errorMsg}
                </div>
              )}

              {/* Tab 0: VIP Fast-Track Bookings */}
              {activeTab === 'vip' && (
                <div className="space-y-4">
                  {/* Top Summary & Actions */}
                  <div className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold text-sm dark:text-white flex items-center gap-1.5">
                          <Zap className="w-4 h-4 dark:text-[#C0F11C]" />
                          <span>VIP Fast-Track Token Bookings ({vipRows.length})</span>
                        </h4>
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold ${
                            vipSettingsDraft.autoSyncSheet && vipSettingsDraft.sheetWebhookUrl
                              ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                              : 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {vipSettingsDraft.autoSyncSheet && vipSettingsDraft.sheetWebhookUrl
                            ? 'Google Sheet Auto-Sync: ON'
                            : 'Google Sheet Auto-Sync: Setup Needed'}
                        </span>
                      </div>
                      <p className="text-xs text-[#141414]/65 dark:text-white/70">
                        Separated Name &amp; Mobile Number submissions from the top VIP Fast-Track form.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(vipSettingsDraft.googleSheetUrl || spreadsheetId.trim()) && (
                        <a
                          href={
                            vipSettingsDraft.googleSheetUrl?.trim() ||
                            `https://docs.google.com/spreadsheets/d/${spreadsheetId.trim()}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[38px] px-3.5 rounded-xl bg-white dark:bg-[#222222] border border-[#141414]/15 dark:border-white/15 hover:bg-[#141414]/5 dark:hover:bg-white/10 text-xs font-bold dark:text-[#C0F11C] inline-flex items-center gap-1.5"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open Google Sheet</span>
                        </a>
                      )}
                      {hasPerm('manage_sheets') && (
                        <button
                          type="button"
                          onClick={handleOAuthSyncVipToSheet}
                          disabled={vipOauthSyncing}
                          className="min-h-[38px] px-3.5 rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${vipOauthSyncing ? 'animate-spin' : ''}`} />
                          <span>
                            {vipOauthSyncing
                              ? 'Syncing...'
                              : spreadsheetId.trim()
                                ? 'Sync Pending to Sheet'
                                : '1-Click Create & Sync Google Sheet'}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleExportVipCsv}
                        disabled={vipRows.length === 0}
                        className="min-h-[38px] px-3.5 rounded-xl bg-white dark:bg-[#222222] border border-[#141414]/15 dark:border-white/15 hover:bg-[#141414]/5 dark:hover:bg-white/10 text-xs font-bold dark:text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export CSV</span>
                      </button>
                      {hasPerm('manage_sheets') && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('sheets')}
                          className="min-h-[38px] px-3.5 rounded-xl bg-[#141414] dark:bg-white/10 text-[#C0F11C] border border-transparent dark:border-[#C0F11C]/30 font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          <span>Auto-Sync Setup</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Bookings Table */}
                  <div className="glass-card rounded-2xl overflow-x-auto">
                    {vipRows.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[#141414]/65 dark:text-white/70 space-y-2">
                        <div>No VIP Fast-Track tokens booked yet.</div>
                        <div>
                          When a driver fills out the VIP form (Name + Mobile Number + Vehicle + Kaam), it appears here and auto-syncs to your Google Sheet.
                        </div>
                      </div>
                    ) : (
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-[#141414]/10 dark:border-white/10 bg-[#141414]/5 dark:bg-white/[0.04] text-[#141414]/70 dark:text-[#C0F11C]">
                            <th className="p-3 text-left">VIP Token</th>
                            <th className="p-3 text-left">Driver Name</th>
                            <th className="p-3 text-left">Mobile Number</th>
                            <th className="p-3 text-left">Vehicle &amp; Kaam</th>
                            <th className="p-3 text-left">Visit Status</th>
                            <th className="p-3 text-left">Google Sheet</th>
                            <th className="p-3 text-left">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#141414]/10 dark:divide-white/10">
                          {vipRows.map((v) => (
                            <tr key={v.id}>
                              <td className="p-3 font-mono font-extrabold dark:text-[#C0F11C] whitespace-nowrap">
                                {v.id}
                              </td>
                              <td className="p-3 font-bold dark:text-white">{v.name}</td>
                              <td className="p-3 font-mono dark:text-white/85 whitespace-nowrap">
                                {v.phone}
                              </td>
                              <td className="p-3">
                                <div className="font-bold dark:text-white">{v.vehicle}</div>
                                <div className="text-[11px] text-[#141414]/70 dark:text-white/70">
                                  {VIP_SERVICE_LABELS[v.service] || v.service}
                                </div>
                              </td>
                              <td className="p-3">
                                <select
                                  value={v.status}
                                  onChange={(e) => handleUpdateVipStatus(v.id, e.target.value)}
                                  className="min-h-[34px] px-2.5 rounded-lg bg-white border border-[#141414]/15 text-[11px] font-bold text-[#141414]"
                                >
                                  {!VIP_STATUS_OPTIONS.includes(v.status) && (
                                    <option value={v.status}>{v.status}</option>
                                  )}
                                  {VIP_STATUS_OPTIONS.map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="p-3 whitespace-nowrap">
                                {v.sheetSynced || v.sheetAutoSent ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 font-bold text-[11px]">
                                    <Check className="w-3 h-3" />
                                    <span>{v.sheetSynced ? 'Synced' : 'Auto-Sent'}</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 font-bold text-[11px]">
                                    Pending
                                  </span>
                                )}
                              </td>
                              <td className="p-3 font-mono text-[11px] text-[#141414]/65 dark:text-white/65 whitespace-nowrap">
                                {v.createdAt ? new Date(v.createdAt).toLocaleString() : 'Just now'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 1: Legacy Registrations */}
              {activeTab === 'registrations' && (
                <div className="glass-card rounded-2xl overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#141414]/10 dark:border-white/10 bg-[#141414]/5 dark:bg-white/[0.04] text-[#141414]/70 dark:text-[#C0F11C]">
                        <th className="p-3 text-left">ID</th>
                        <th className="p-3 text-left">Driver & WhatsApp</th>
                        <th className="p-3 text-left">Vehicle & License</th>
                        <th className="p-3 text-left">Docs Attached</th>
                        <th className="p-3 text-left">Sheet Sync</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#141414]/10 dark:divide-white/10">
                      {registrations.map((r) => (
                        <tr key={r.id}>
                          <td className="p-3 font-mono font-bold dark:text-[#C0F11C]">{r.id}</td>
                          <td className="p-3">
                            <div className="font-bold dark:text-white">{r.fullName}</div>
                            <div className="font-mono text-[#141414]/70 dark:text-white/75">{r.whatsapp}</div>
                            <div className="text-[#141414]/60 dark:text-white/60">{r.city}</div>
                          </td>
                          <td className="p-3">
                            <div className="font-bold dark:text-white">{r.vehicle}</div>
                            <div className="text-[#141414]/70 dark:text-white/75">{r.licenseType}</div>
                          </td>
                          <td className="p-3 text-[11px] text-[#141414]/75 dark:text-white/75">
                            <div>CNIC: {r.cnicAttached}</div>
                            <div>Vehicle: {r.vehicleDocsAttached}</div>
                            <div>License: {r.licenseAttached}</div>
                          </td>
                          <td className="p-3 font-bold dark:text-white">
                            {r.sheetSynced ? 'Synced' : 'Pending Sync'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Tab 2: Top Drivers */}
              {activeTab === 'drivers' && (
                <div className="space-y-4">
                  <form
                    onSubmit={handleAddDriver}
                    className="glass-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 items-end"
                  >
                    <div>
                      <label className="block text-[11px] font-bold mb-1">Rank (1-10)</label>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={drvRank}
                        onChange={(e) => setDrvRank(e.target.value)}
                        className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1">Driver Name</label>
                      <input
                        type="text"
                        required
                        value={drvName}
                        onChange={(e) => setDrvName(e.target.value)}
                        className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1">City / Area</label>
                      <input
                        type="text"
                        value={drvCity}
                        onChange={(e) => setDrvCity(e.target.value)}
                        className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1">Vehicle</label>
                      <select
                        value={drvVehicle}
                        onChange={(e) => setDrvVehicle(e.target.value as VehicleType)}
                        className="w-full min-h-[40px] px-2.5 rounded-xl bg-white border border-[#141414]/15 text-xs"
                      >
                        <option value="Bike">Bike</option>
                        <option value="Rickshaw">Rickshaw</option>
                        <option value="Car">Car</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1">Rides / Rating</label>
                      <div className="flex gap-1.5">
                        <input
                          type="number"
                          value={drvRides}
                          onChange={(e) => setDrvRides(e.target.value)}
                          className="w-1/2 min-h-[40px] px-2 rounded-xl bg-white border border-[#141414]/15 text-xs font-mono"
                        />
                        <input
                          type="number"
                          step="0.01"
                          min={1}
                          max={5}
                          value={drvRating}
                          onChange={(e) => setDrvRating(e.target.value)}
                          className="w-1/2 min-h-[40px] px-2 rounded-xl bg-white border border-[#141414]/15 text-xs font-mono"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1">Level</label>
                      <select
                        value={drvLevel}
                        onChange={(e) => setDrvLevel(e.target.value as DriverLevel)}
                        className="w-full min-h-[40px] px-2.5 rounded-xl bg-white border border-[#141414]/15 text-xs"
                      >
                        <option value="Legend">Legend</option>
                        <option value="Platinum">Platinum</option>
                        <option value="Gold">Gold</option>
                        <option value="Silver">Silver</option>
                        <option value="Bronze">Bronze</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="min-h-[40px] px-3 rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-xs inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </button>
                  </form>

                  <div className="glass-card rounded-2xl divide-y divide-[#141414]/10 dark:divide-white/10">
                    {topDrivers.length === 0 ? (
                      <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="text-[#141414]/75 dark:text-white/75">
                          No drivers saved in Cloud Firestore yet (live page is showing default starter drivers).
                        </div>
                        {authMode === 'firebase' && (
                          <button
                            type="button"
                            onClick={handleSeedStarterDrivers}
                            className="min-h-[38px] px-4 rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-xs shrink-0 cursor-pointer"
                          >
                            Sync Default 10 Drivers to Cloud
                          </button>
                        )}
                      </div>
                    ) : (
                      topDrivers.map((d) => (
                        <div
                          key={d.id}
                          className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div className="dark:text-white/90">
                            <span className="font-mono font-bold mr-2 dark:text-[#C0F11C]">#{d.rank}</span>
                            <span className="font-bold dark:text-white">{d.name}</span> · {d.city} · {d.vehicle} ·{' '}
                            <span className="font-mono">{d.ridesCompleted} rides</span> ·{' '}
                            <span className="font-semibold dark:text-[#C0F11C]">{d.level}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setDrvRank(String(d.rank));
                                setDrvName(d.name);
                                setDrvCity(d.city);
                                setDrvVehicle(d.vehicle);
                                setDrvRides(String(d.ridesCompleted));
                                setDrvRating(String(d.rating));
                                setDrvLevel(d.level);
                              }}
                              className="min-h-[34px] px-2.5 rounded-lg bg-[#141414]/10 dark:bg-white/10 text-[#141414] dark:text-white hover:bg-[#141414]/20 dark:hover:bg-white/20 font-bold cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteDriver(d.id)}
                              className="min-h-[34px] px-2.5 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Tab 3: 100-Ride Challenge */}
              {activeTab === 'challenge' && (
                <div className="glass-card rounded-2xl divide-y divide-[#141414]/10 dark:divide-white/10">
                  {challengeRows.length === 0 ? (
                    <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="text-[#141414]/75 dark:text-white/75">
                        No challenge participants saved in Cloud Firestore yet (live page shows starter drivers).
                      </div>
                      {authMode === 'firebase' && (
                        <button
                          type="button"
                          onClick={handleSeedStarterChallenge}
                          className="min-h-[38px] px-4 rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-xs shrink-0 cursor-pointer"
                        >
                          Load Starter Challenge Drivers
                        </button>
                      )}
                    </div>
                  ) : (
                    challengeRows.map((p) => {
                      const draftVal =
                        challengeRidesDraft[p.id] ?? String(p.ridesCompleted);
                      return (
                        <div
                          key={p.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <div className="font-bold text-sm dark:text-white">
                              {p.name} <span className="dark:text-[#C0F11C]">({p.id})</span>
                            </div>
                            <div className="text-[#141414]/70 dark:text-white/70 font-mono">
                              {p.phone} · {p.vehicle}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="number"
                              min={0}
                              max={200}
                              value={draftVal}
                              onChange={(e) =>
                                setChallengeRidesDraft((prev) => ({
                                  ...prev,
                                  [p.id]: e.target.value,
                                }))
                              }
                              className="w-20 min-h-[38px] px-2.5 rounded-xl bg-white border border-[#141414]/15 font-mono"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateChallenge(
                                  p.id,
                                  Number(draftVal || 0),
                                  p.status
                                )
                              }
                              className="min-h-[38px] px-3 rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold cursor-pointer"
                            >
                              Save
                            </button>
                            <select
                              value={p.status}
                              onChange={(e) =>
                                handleUpdateChallenge(
                                  p.id,
                                  Number(draftVal || p.ridesCompleted),
                                  e.target.value as ChallengeStatus
                                )
                              }
                              className="min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 font-bold"
                            >
                              <option value="Active">Active</option>
                              <option value="Gift Unlocked">Gift Unlocked</option>
                              <option value="ID Promoted">ID Promoted</option>
                            </select>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* Tab 4: Unblock & Top-Up Tickets */}
              {activeTab === 'tickets' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="glass-card rounded-2xl p-4 space-y-3">
                    <h4 className="font-bold text-sm dark:text-white">ID Unblock Appeals ({unblockRows.length})</h4>
                    <div className="divide-y divide-[#141414]/10 dark:divide-white/10">
                      {unblockRows.map((u) => (
                        <div key={u.id} className="py-2.5 text-xs space-y-1">
                          <div className="font-mono font-bold dark:text-[#C0F11C]">
                            {u.id} · {u.reason}
                          </div>
                          <div className="font-semibold dark:text-white">
                            {u.name} ({u.phone})
                          </div>
                          <div className="text-[#141414]/70 dark:text-white/70">{u.details}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="glass-card rounded-2xl p-4 space-y-3">
                    <h4 className="font-bold text-sm dark:text-white">Top-Up Office Bookings ({topupRows.length})</h4>
                    <div className="divide-y divide-[#141414]/10 dark:divide-white/10">
                      {topupRows.length === 0 ? (
                        <div className="text-xs text-[#141414]/55 dark:text-white/60 py-4">
                          No top-up bookings submitted yet.
                        </div>
                      ) : (
                        topupRows.map((top) => (
                          <div key={top.id} className="py-2.5 text-xs space-y-1">
                            <div className="font-mono font-bold dark:text-[#C0F11C]">{top.id}</div>
                            <div className="font-semibold dark:text-white">
                              {top.name} ({top.phone})
                            </div>
                            <div className="text-[#141414]/70 dark:text-white/70">
                              {top.office} · {top.issue}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 4b: Live Activity Side Popups Settings */}
              {activeTab === 'popups' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
                  <form
                    onSubmit={handleSavePopupSettings}
                    className="lg:col-span-2 glass-card rounded-2xl p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#141414]/10 dark:border-white/10 pb-3.5">
                      <div>
                        <h4 className="font-bold text-sm dark:text-white flex items-center gap-2">
                          <BellRing className="w-4 h-4 dark:text-[#C0F11C]" />
                          <span>Live Side Popups (Social Proof Activity)</span>
                        </h4>
                        <p className="text-xs text-[#141414]/65 dark:text-white/70 mt-0.5">
                          Control randomized driver activity popups shown on the side of the portal.
                        </p>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={popupEnabled}
                        onClick={() => setPopupEnabled((prev) => !prev)}
                        className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold transition-colors cursor-pointer shrink-0 ${
                          popupEnabled
                            ? 'bg-[#C0F11C] text-[#141414] border border-[#141414]/20'
                            : 'bg-[#141414]/10 dark:bg-white/10 text-[#141414]/70 dark:text-white/75 border border-[#141414]/15 dark:border-white/15'
                        }`}
                      >
                        {popupEnabled ? 'Popups: ON' : 'Popups: OFF'}
                      </button>
                    </div>

                    {/* Timing Controls & Quick Presets */}
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold mb-1">
                            Popup Interval (Seconds · 4–120s)
                          </label>
                          <input
                            type="number"
                            min={4}
                            max={120}
                            value={popupInterval}
                            onChange={(e) => setPopupInterval(e.target.value)}
                            className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#141414]/15 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold mb-1">
                            Visible Duration (Seconds · 3–20s)
                          </label>
                          <input
                            type="number"
                            min={3}
                            max={20}
                            value={popupDuration}
                            onChange={(e) => setPopupDuration(e.target.value)}
                            className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#141414]/15 font-mono text-xs"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="font-bold text-[#141414]/60 dark:text-white/70 mr-1">Speed Presets:</span>
                        <button
                          type="button"
                          onClick={() => {
                            setPopupInterval('6');
                            setPopupDuration('4');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#222222] border border-[#141414]/15 dark:border-white/15 hover:bg-[#141414]/5 dark:hover:bg-white/10 font-bold dark:text-white cursor-pointer"
                        >
                          Fast (6s / 4s)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPopupInterval('9');
                            setPopupDuration('5');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#222222] border border-[#141414]/15 dark:border-white/15 hover:bg-[#141414]/5 dark:hover:bg-white/10 font-bold dark:text-white cursor-pointer"
                        >
                          Balanced (9s / 5s)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPopupInterval('18');
                            setPopupDuration('6');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#222222] border border-[#141414]/15 dark:border-white/15 hover:bg-[#141414]/5 dark:hover:bg-white/10 font-bold dark:text-white cursor-pointer"
                        >
                          Calm (18s / 6s)
                        </button>
                      </div>
                    </div>

                    {/* Query / Activity Event Types */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold">
                        Randomized Activity Messages to Display
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(
                          [
                            {
                              id: 'registration_completed',
                              label: 'Registration Completed ("Ahmad completed registration")',
                            },
                            {
                              id: 'unblock_submitted',
                              label: 'Unblock Appeal ("Abdullah submitted unblock appeal")',
                            },
                            {
                              id: 'id_unblocked',
                              label: 'ID Unblocked ("Bilal — ID is now unblocked!")',
                            },
                            {
                              id: 'topup_resolved',
                              label: 'Bank Top-Up Booked ("Usman booked bank top-up setup")',
                            },
                            {
                              id: 'challenge_joined',
                              label: '100-Rides Challenge ("Hamza joined 100-Rides Challenge")',
                            },
                          ] as { id: ActivityEventType; label: string }[]
                        ).map((evt) => {
                          const checked = popupTypes.includes(evt.id);
                          return (
                            <label
                              key={evt.id}
                              className={`flex items-start gap-2 rounded-xl border p-2.5 text-xs cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-[#C0F11C]/20 dark:bg-[#C0F11C]/15 border-[#141414]/30 dark:border-[#C0F11C]/45 font-semibold dark:text-[#C0F11C]'
                                  : 'bg-white dark:bg-[#1f1f1f] border-[#141414]/10 dark:border-white/15 text-[#141414]/70 dark:text-white/75'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setPopupTypes((prev) => [...prev, evt.id]);
                                  } else {
                                    setPopupTypes((prev) => prev.filter((t) => t !== evt.id));
                                  }
                                }}
                                className="mt-0.5"
                              />
                              <span>{evt.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Custom Names & Areas */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          Randomized Driver Names (comma-separated)
                        </label>
                        <textarea
                          rows={3}
                          value={popupNamesText}
                          onChange={(e) => setPopupNamesText(e.target.value)}
                          placeholder="Ahmad, Abdullah, Bilal, Usman, Hamza..."
                          className="w-full p-3 rounded-xl bg-white border border-[#141414]/15 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          Randomized Areas / Cities (comma-separated)
                        </label>
                        <textarea
                          rows={3}
                          value={popupCitiesText}
                          onChange={(e) => setPopupCitiesText(e.target.value)}
                          placeholder="Daroghawala Lahore, Johar Town, Thokar..."
                          className="w-full p-3 rounded-xl bg-white border border-[#141414]/15 text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          applyPopupSettingsToForm(DEFAULT_POPUP_SETTINGS);
                          setPopupPreview(generateRandomActivityEvent(DEFAULT_POPUP_SETTINGS));
                        }}
                        className="min-h-[40px] px-3.5 rounded-xl border border-[#141414]/15 dark:border-white/15 bg-white dark:bg-[#222222] hover:bg-[#141414]/5 dark:hover:bg-white/10 text-xs font-bold dark:text-white cursor-pointer"
                      >
                        Reset Defaults
                      </button>

                      <button
                        type="submit"
                        disabled={popupSaving}
                        className="min-h-[42px] px-5 rounded-xl bg-[#141414] dark:bg-[#C0F11C] hover:bg-[#242424] dark:hover:bg-[#aee008] text-[#C0F11C] dark:text-[#141414] font-extrabold text-xs cursor-pointer"
                      >
                        {popupSaving ? 'Saving...' : 'Save Live Popup Settings'}
                      </button>
                    </div>
                  </form>

                  {/* Live Preview Card */}
                  <div className="glass-card rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold flex items-center gap-1.5 dark:text-white">
                        <Sparkles className="w-3.5 h-3.5 dark:text-[#C0F11C]" />
                        <span>Live Sample Preview</span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPopupPreview(
                            generateRandomActivityEvent(buildPopupSettingsDraft(), popupPreview)
                          )
                        }
                        className="min-h-[32px] px-2.5 rounded-lg bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Randomize</span>
                      </button>
                    </div>

                    {popupPreview ? (
                      <div className="rounded-2xl bg-white dark:bg-[#1a1a1a] border border-[#C0F11C]/70 p-3.5 shadow-md space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] font-bold text-[#141414]/60 dark:text-[#C0F11C]">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-[#C0F11C]" />
                            <span>LIVE PARTNER UPDATE</span>
                          </span>
                          <span className="font-mono dark:text-white/60">Just now</span>
                        </div>
                        <p className="text-xs text-[#141414] dark:text-white leading-snug">
                          <span className="font-extrabold">{popupPreview.name}</span>{' '}
                          <span className="text-[#141414]/80 dark:text-white/80">
                            {popupPreview.type === 'registration_completed' &&
                              'completed driver registration'}
                            {popupPreview.type === 'unblock_submitted' &&
                              'submitted an unblock appeal'}
                            {popupPreview.type === 'id_unblocked' && '— ID is now unblocked!'}
                            {popupPreview.type === 'topup_resolved' &&
                              'booked bank top-up setup'}
                            {popupPreview.type === 'challenge_joined' &&
                              'joined the 100-Rides Challenge'}
                          </span>
                        </p>
                        <div className="text-[11px] font-semibold text-[#141414]/65 dark:text-white/65">
                          {popupPreview.city} · {popupPreview.vehicle}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-500/35 p-3 text-xs text-amber-900 dark:text-amber-300">
                        Enable at least one activity type to preview.
                      </div>
                    )}

                    <p className="text-[11px] text-[#141414]/65 dark:text-white/65 leading-relaxed">
                      Popups appear automatically in Urdu (RTL) or Roman Urdu (LTR) depending on each visitor&apos;s active language toggle, and pause cleanly while Admin Console is open.
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 4c: Locations, QR Codes & Social Pages */}
              {activeTab === 'locations' && (
                <form onSubmit={handleSaveLocationsAndSocial} className="space-y-5">
                  {/* Top Bar */}
                  <div className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="font-bold text-sm dark:text-white flex items-center gap-2">
                        <MapPin className="w-4 h-4 dark:text-[#C0F11C]" />
                        <span>Office Locations, QR Codes & Social Pages</span>
                      </h4>
                      <p className="text-xs text-[#141414]/65 dark:text-white/70 mt-0.5">
                        Edit Lahore office addresses, custom QR target URLs, and TikTok / Facebook page previews live.
                      </p>
                    </div>
                    <button
                      type="submit"
                      disabled={locationsSaving}
                      className="min-h-[42px] px-5 rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-xs shrink-0 cursor-pointer"
                    >
                      {locationsSaving ? 'Saving Live...' : 'Save Locations, QR & Social Live'}
                    </button>
                  </div>

                  {/* Section 1: QR Settings & Live QR Preview */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
                    <div className="lg:col-span-2 glass-card rounded-2xl p-5 space-y-4">
                      <div className="flex items-center justify-between gap-3 border-b border-[#141414]/10 dark:border-white/10 pb-3">
                        <div className="flex items-center gap-2">
                          <QrCode className="w-4 h-4 dark:text-[#C0F11C]" />
                          <h5 className="font-bold text-sm dark:text-white">QR Code Settings</h5>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setQrConfigDraft((prev) => ({ ...prev, enabled: !prev.enabled }))
                            }
                            className={`min-h-[34px] px-3 rounded-xl text-xs font-extrabold cursor-pointer ${
                              qrConfigDraft.enabled
                                ? 'bg-[#C0F11C] text-[#141414]'
                                : 'bg-[#141414]/10 dark:bg-white/10 text-[#141414]/70 dark:text-white/70'
                            }`}
                          >
                            {qrConfigDraft.enabled ? 'QR System: ON' : 'QR System: OFF'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setQrConfigDraft((prev) => ({
                                ...prev,
                                showOnOfficeCards: !prev.showOnOfficeCards,
                              }))
                            }
                            className={`min-h-[34px] px-3 rounded-xl text-xs font-bold cursor-pointer border ${
                              qrConfigDraft.showOnOfficeCards
                                ? 'bg-[#141414] dark:bg-white/15 text-[#C0F11C] border-[#C0F11C]/35'
                                : 'bg-white dark:bg-[#222222] text-[#141414]/70 dark:text-white/70 border-[#141414]/15 dark:border-white/15'
                            }`}
                          >
                            {qrConfigDraft.showOnOfficeCards
                              ? 'Office Card QR: Visible'
                              : 'Office Card QR: Hidden'}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold mb-1">
                          Default Direct Registration QR URL (Used when scanning Registration QR)
                        </label>
                        <input
                          type="url"
                          value={qrConfigDraft.defaultRegistrationUrl}
                          onChange={(e) =>
                            setQrConfigDraft((prev) => ({
                              ...prev,
                              defaultRegistrationUrl: e.target.value,
                            }))
                          }
                          placeholder="https://indriveasaanhub.github.io/Indrive-online-registration/#vip-fast-track"
                          className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#141414]/15 font-mono text-xs text-[#141414]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold mb-1">
                          QR Poster Label
                        </label>
                        <input
                          type="text"
                          value={qrConfigDraft.registrationLabel || ''}
                          onChange={(e) =>
                            setQrConfigDraft((prev) => ({
                              ...prev,
                              registrationLabel: e.target.value,
                            }))
                          }
                          placeholder="Direct Registration & Office QR"
                          className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs text-[#141414]"
                        />
                      </div>
                    </div>

                    {/* Live Admin QR Code Preview + Download */}
                    <div className="glass-card rounded-2xl p-4 space-y-3">
                      <div className="text-xs font-bold dark:text-white flex items-center gap-1.5">
                        <QrCode className="w-3.5 h-3.5 dark:text-[#C0F11C]" />
                        <span>Live QR Preview & Download</span>
                      </div>

                      <div className="grid grid-cols-1 gap-2">
                        <select
                          value={adminQrTargetKey}
                          onChange={(e) => setAdminQrTargetKey(e.target.value)}
                          className="w-full min-h-[38px] px-2.5 rounded-xl bg-white border border-[#141414]/15 text-xs font-bold text-[#141414]"
                        >
                          <option value="default">Default Registration QR</option>
                          {officesDraft.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.name}
                            </option>
                          ))}
                        </select>

                        {adminQrTargetKey !== 'default' && (
                          <select
                            value={adminQrMode}
                            onChange={(e) =>
                              setAdminQrMode(
                                e.target.value as 'registration' | 'maps' | 'whatsapp'
                              )
                            }
                            className="w-full min-h-[36px] px-2.5 rounded-xl bg-white border border-[#141414]/15 text-xs text-[#141414]"
                          >
                            <option value="registration">Registration / Custom URL</option>
                            <option value="maps">Google Maps Location QR</option>
                            <option value="whatsapp">WhatsApp Office Chat QR</option>
                          </select>
                        )}
                      </div>

                      <div className="flex flex-col items-center justify-center p-3 rounded-2xl bg-white border border-[#141414]/10">
                        {adminQrDataUrl ? (
                          <img
                            src={adminQrDataUrl}
                            alt="Admin Live QR Code"
                            className="w-36 h-36 rounded-xl"
                          />
                        ) : (
                          <div className="w-36 h-36 rounded-xl bg-gray-100" />
                        )}
                      </div>

                      <div className="text-[11px] font-mono break-all text-[#141414]/65 dark:text-white/65 line-clamp-2">
                        {resolveAdminPreviewUrl()}
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const target = resolveAdminPreviewUrl();
                            navigator.clipboard?.writeText(target).catch(() => {});
                            showToast({ type: 'success', title: 'QR URL Copied!', message: target });
                          }}
                          className="flex-1 min-h-[36px] px-3 rounded-xl bg-[#141414] dark:bg-white/10 text-[#C0F11C] text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy URL</span>
                        </button>
                        {adminQrDataUrl && (
                          <a
                            href={adminQrDataUrl}
                            download={`asaanhub-qr-${adminQrTargetKey}.png`}
                            className="flex-1 min-h-[36px] px-3 rounded-xl bg-[#C0F11C] text-[#141414] text-xs font-extrabold inline-flex items-center justify-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Save PNG</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Physical Office Locations List */}
                  <div className="glass-card rounded-2xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#141414]/10 dark:border-white/10 pb-3">
                      <div>
                        <h5 className="font-bold text-sm dark:text-white">
                          Office Locations ({officesDraft.length})
                        </h5>
                        <p className="text-xs text-[#141414]/65 dark:text-white/65">
                          Updates appear on Office Location Cards and the Top-Up Office selector.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const idx = officesDraft.length + 1;
                          setOfficesDraft((prev) => [
                            ...prev,
                            {
                              id: `office-${Date.now().toString(36)}`,
                              name: `New Lahore Hub #${idx}`,
                              area: 'Lahore',
                              address: 'Enter street address, Lahore',
                              landmark: 'Near main landmark',
                              timings: 'Mon – Sat · 10:00 AM – 7:00 PM',
                              gps: '31.5204, 74.3587',
                              phone: `+${whatsappSetting || '923001234567'}`,
                              mapsUrl: 'https://maps.google.com/?q=31.5204,74.3587',
                              customQrUrl: '',
                            },
                          ]);
                        }}
                        className="min-h-[38px] px-3.5 rounded-xl bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Location</span>
                      </button>
                    </div>

                    <div className="space-y-4">
                      {officesDraft.map((office, idx) => {
                        const updateOffice = (patch: Partial<OfficeLocation>) => {
                          setOfficesDraft((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
                          );
                        };
                        return (
                          <div
                            key={office.id}
                            className="rounded-2xl bg-white/80 dark:bg-[#1e1e1e] border border-[#141414]/10 dark:border-white/10 p-4 space-y-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold dark:text-[#C0F11C]">
                                Office #{idx + 1} · {office.id}
                              </span>
                              {officesDraft.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOfficesDraft((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                  className="min-h-[32px] px-2.5 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Remove</span>
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                              <div>
                                <label className="block text-[11px] font-bold mb-1">
                                  Office Name *
                                </label>
                                <input
                                  type="text"
                                  required
                                  value={office.name}
                                  onChange={(e) => updateOffice({ name: e.target.value })}
                                  className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs text-[#141414]"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold mb-1">
                                  Area / Sector
                                </label>
                                <input
                                  type="text"
                                  value={office.area}
                                  onChange={(e) => updateOffice({ area: e.target.value })}
                                  className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs text-[#141414]"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold mb-1">
                                  Timings
                                </label>
                                <input
                                  type="text"
                                  value={office.timings}
                                  onChange={(e) => updateOffice({ timings: e.target.value })}
                                  className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs text-[#141414]"
                                />
                              </div>
                              <div className="sm:col-span-2">
                                <label className="block text-[11px] font-bold mb-1">
                                  Full Address *
                                </label>
                                <input
                                  type="text"
                                  required
                                  value={office.address}
                                  onChange={(e) => updateOffice({ address: e.target.value })}
                                  className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs text-[#141414]"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold mb-1">
                                  Landmark
                                </label>
                                <input
                                  type="text"
                                  value={office.landmark}
                                  onChange={(e) => updateOffice({ landmark: e.target.value })}
                                  className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs text-[#141414]"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold mb-1">
                                  GPS Coordinates
                                </label>
                                <input
                                  type="text"
                                  value={office.gps}
                                  onChange={(e) => updateOffice({ gps: e.target.value })}
                                  className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 font-mono text-xs text-[#141414]"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold mb-1">
                                  Phone
                                </label>
                                <input
                                  type="text"
                                  value={office.phone}
                                  onChange={(e) => updateOffice({ phone: e.target.value })}
                                  className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 font-mono text-xs text-[#141414]"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold mb-1">
                                  Google Maps URL
                                </label>
                                <input
                                  type="url"
                                  value={office.mapsUrl}
                                  onChange={(e) => updateOffice({ mapsUrl: e.target.value })}
                                  className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 font-mono text-xs text-[#141414]"
                                />
                              </div>
                              <div className="sm:col-span-2 lg:col-span-3">
                                <label className="block text-[11px] font-bold mb-1">
                                  Custom Registration QR URL Override (Optional — leave blank to use Default QR URL)
                                </label>
                                <input
                                  type="url"
                                  value={office.customQrUrl || ''}
                                  onChange={(e) => updateOffice({ customQrUrl: e.target.value })}
                                  placeholder="Optional custom URL encoded into this office's Registration QR code"
                                  className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 font-mono text-xs text-[#141414]"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Section 3: TikTok & Facebook Social Pages Settings */}
                  <div className="glass-card rounded-2xl p-5 space-y-4">
                    <div className="flex items-center gap-2 border-b border-[#141414]/10 dark:border-white/10 pb-3">
                      <Share2 className="w-4 h-4 dark:text-[#C0F11C]" />
                      <div>
                        <h5 className="font-bold text-sm dark:text-white">
                          TikTok & Facebook Page Previews (Split Social Section)
                        </h5>
                        <p className="text-xs text-[#141414]/65 dark:text-white/65">
                          Clicking either preview card on the website opens your page and pops up an animated Follow Us card.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {/* TikTok Editor */}
                      <div className="rounded-2xl bg-white/80 dark:bg-[#1e1e1e] border border-[#141414]/10 dark:border-white/10 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs dark:text-white">TikTok Page Preview</span>
                          <button
                            type="button"
                            onClick={() =>
                              setSocialPagesDraft((prev) => ({
                                ...prev,
                                tiktok: { ...prev.tiktok, enabled: !prev.tiktok.enabled },
                              }))
                            }
                            className={`min-h-[32px] px-3 rounded-xl text-xs font-extrabold cursor-pointer ${
                              socialPagesDraft.tiktok.enabled
                                ? 'bg-[#C0F11C] text-[#141414]'
                                : 'bg-[#141414]/10 dark:bg-white/10 text-[#141414]/70 dark:text-white/70'
                            }`}
                          >
                            {socialPagesDraft.tiktok.enabled ? 'Visible' : 'Hidden'}
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-bold mb-1">Page Name</label>
                            <input
                              type="text"
                              value={socialPagesDraft.tiktok.pageName}
                              onChange={(e) =>
                                setSocialPagesDraft((prev) => ({
                                  ...prev,
                                  tiktok: { ...prev.tiktok, pageName: e.target.value },
                                }))
                              }
                              className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs text-[#141414]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold mb-1">TikTok Handle</label>
                            <input
                              type="text"
                              value={socialPagesDraft.tiktok.handle}
                              onChange={(e) =>
                                setSocialPagesDraft((prev) => ({
                                  ...prev,
                                  tiktok: { ...prev.tiktok, handle: e.target.value },
                                }))
                              }
                              className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 font-mono text-xs text-[#141414]"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold mb-1">TikTok Page URL</label>
                          <input
                            type="url"
                            value={socialPagesDraft.tiktok.url}
                            onChange={(e) =>
                              setSocialPagesDraft((prev) => ({
                                ...prev,
                                tiktok: { ...prev.tiktok, url: e.target.value },
                              }))
                            }
                            className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 font-mono text-xs text-[#141414]"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-bold mb-1">Followers Text</label>
                            <input
                              type="text"
                              value={socialPagesDraft.tiktok.followersText}
                              onChange={(e) =>
                                setSocialPagesDraft((prev) => ({
                                  ...prev,
                                  tiktok: { ...prev.tiktok, followersText: e.target.value },
                                }))
                              }
                              className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs text-[#141414]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold mb-1">Highlight Label</label>
                            <input
                              type="text"
                              value={socialPagesDraft.tiktok.highlightText}
                              onChange={(e) =>
                                setSocialPagesDraft((prev) => ({
                                  ...prev,
                                  tiktok: { ...prev.tiktok, highlightText: e.target.value },
                                }))
                              }
                              className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs text-[#141414]"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold mb-1">Description / Bio</label>
                          <textarea
                            rows={2}
                            value={socialPagesDraft.tiktok.tagline}
                            onChange={(e) =>
                              setSocialPagesDraft((prev) => ({
                                ...prev,
                                tiktok: { ...prev.tiktok, tagline: e.target.value },
                              }))
                            }
                            className="w-full p-2.5 rounded-xl bg-white border border-[#141414]/15 text-xs text-[#141414]"
                          />
                        </div>
                      </div>

                      {/* Facebook Editor */}
                      <div className="rounded-2xl bg-white/80 dark:bg-[#1e1e1e] border border-[#141414]/10 dark:border-white/10 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs dark:text-white">Facebook Page Preview</span>
                          <button
                            type="button"
                            onClick={() =>
                              setSocialPagesDraft((prev) => ({
                                ...prev,
                                facebook: { ...prev.facebook, enabled: !prev.facebook.enabled },
                              }))
                            }
                            className={`min-h-[32px] px-3 rounded-xl text-xs font-extrabold cursor-pointer ${
                              socialPagesDraft.facebook.enabled
                                ? 'bg-[#C0F11C] text-[#141414]'
                                : 'bg-[#141414]/10 dark:bg-white/10 text-[#141414]/70 dark:text-white/70'
                            }`}
                          >
                            {socialPagesDraft.facebook.enabled ? 'Visible' : 'Hidden'}
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-bold mb-1">Page Name</label>
                            <input
                              type="text"
                              value={socialPagesDraft.facebook.pageName}
                              onChange={(e) =>
                                setSocialPagesDraft((prev) => ({
                                  ...prev,
                                  facebook: { ...prev.facebook, pageName: e.target.value },
                                }))
                              }
                              className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs text-[#141414]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold mb-1">Page Handle</label>
                            <input
                              type="text"
                              value={socialPagesDraft.facebook.handle}
                              onChange={(e) =>
                                setSocialPagesDraft((prev) => ({
                                  ...prev,
                                  facebook: { ...prev.facebook, handle: e.target.value },
                                }))
                              }
                              className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 font-mono text-xs text-[#141414]"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold mb-1">Facebook Page URL</label>
                          <input
                            type="url"
                            value={socialPagesDraft.facebook.url}
                            onChange={(e) =>
                              setSocialPagesDraft((prev) => ({
                                ...prev,
                                facebook: { ...prev.facebook, url: e.target.value },
                              }))
                            }
                            className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 font-mono text-xs text-[#141414]"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-bold mb-1">Community Text</label>
                            <input
                              type="text"
                              value={socialPagesDraft.facebook.followersText}
                              onChange={(e) =>
                                setSocialPagesDraft((prev) => ({
                                  ...prev,
                                  facebook: { ...prev.facebook, followersText: e.target.value },
                                }))
                              }
                              className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs text-[#141414]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold mb-1">Pinned Header</label>
                            <input
                              type="text"
                              value={socialPagesDraft.facebook.highlightText}
                              onChange={(e) =>
                                setSocialPagesDraft((prev) => ({
                                  ...prev,
                                  facebook: { ...prev.facebook, highlightText: e.target.value },
                                }))
                              }
                              className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs text-[#141414]"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold mb-1">Pinned Post / Bio</label>
                          <textarea
                            rows={2}
                            value={socialPagesDraft.facebook.tagline}
                            onChange={(e) =>
                              setSocialPagesDraft((prev) => ({
                                ...prev,
                                facebook: { ...prev.facebook, tagline: e.target.value },
                              }))
                            }
                            className="w-full p-2.5 rounded-xl bg-white border border-[#141414]/15 text-xs text-[#141414]"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="submit"
                        disabled={locationsSaving}
                        className="min-h-[42px] px-6 rounded-xl bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414] font-extrabold text-xs cursor-pointer"
                      >
                        {locationsSaving ? 'Saving Live...' : 'Save All Locations, QR & Social'}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* Tab 5: VIP Sheet Auto-Sync, Google Sheets & Settings */}
              {activeTab === 'sheets' && (
                <div className="space-y-4">
                  {/* Card 1: VIP Fast-Track & Automatic Google Sheet Sync */}
                  <form onSubmit={handleSaveVipSettings} className="glass-card rounded-2xl p-5 space-y-4 border border-[#C0F11C]/40">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#141414]/10 dark:border-white/10 pb-3.5">
                      <div>
                        <h4 className="font-bold text-sm dark:text-white flex items-center gap-2">
                          <Zap className="w-4 h-4 dark:text-[#C0F11C]" />
                          <span>VIP Fast-Track Form &amp; Automatic Google Sheet Sync</span>
                        </h4>
                        <p className="text-xs text-[#141414]/65 dark:text-white/70 mt-0.5">
                          Whenever any driver submits Name, Mobile Number, Vehicle &amp; Kaam, data automatically appends as a new row in your Google Sheet.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setVipSettingsDraft((prev) => ({ ...prev, enabled: !prev.enabled }))
                          }
                          className={`min-h-[36px] px-3 rounded-xl text-xs font-extrabold cursor-pointer ${
                            vipSettingsDraft.enabled
                              ? 'bg-[#C0F11C] text-[#141414]'
                              : 'bg-[#141414]/10 dark:bg-white/10 text-[#141414]/70 dark:text-white/70'
                          }`}
                        >
                          {vipSettingsDraft.enabled ? 'VIP Section: ON' : 'VIP Section: OFF'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setVipSettingsDraft((prev) => ({
                              ...prev,
                              autoSyncSheet: !prev.autoSyncSheet,
                            }))
                          }
                          className={`min-h-[36px] px-3 rounded-xl text-xs font-extrabold cursor-pointer border ${
                            vipSettingsDraft.autoSyncSheet
                              ? 'bg-[#141414] dark:bg-white/15 text-[#C0F11C] border-[#C0F11C]/40'
                              : 'bg-white dark:bg-[#222222] text-[#141414]/70 dark:text-white/70 border-[#141414]/15 dark:border-white/15'
                          }`}
                        >
                          {vipSettingsDraft.autoSyncSheet ? 'Auto-Sync: ON' : 'Auto-Sync: OFF'}
                        </button>
                      </div>
                    </div>

                    {/* 3 Easy Ways Guide — Solving Google Apps Script "Unverified App" Screen */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/35 border border-emerald-300/70 dark:border-emerald-500/35 p-3.5 space-y-2">
                        <div className="text-xs font-extrabold text-emerald-900 dark:text-emerald-300">
                          Option 1: Easiest (1-Click Sync · Zero Script)
                        </div>
                        <p className="text-[11px] text-emerald-900/80 dark:text-white/75 leading-relaxed">
                          No Apps Script needed! Click the button below to create your Google Sheet and push all VIP tokens directly in one click.
                        </p>
                        <button
                          type="button"
                          onClick={handleOAuthSyncVipToSheet}
                          disabled={vipOauthSyncing}
                          className="w-full min-h-[36px] px-3 rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-[11px] cursor-pointer disabled:opacity-50"
                        >
                          {vipOauthSyncing
                            ? 'Syncing...'
                            : spreadsheetId.trim()
                              ? 'Sync VIP Tokens to Sheet Now'
                              : '1-Click Create & Sync Google Sheet'}
                        </button>
                      </div>

                      <div className="rounded-2xl bg-[#C0F11C]/12 dark:bg-white/[0.04] border border-[#141414]/15 dark:border-[#C0F11C]/30 p-3.5 space-y-1.5">
                        <div className="text-xs font-extrabold text-[#141414] dark:text-[#C0F11C]">
                          Option 2: Auto-Sync via Google Form (No Warning!)
                        </div>
                        <p className="text-[11px] text-[#141414]/80 dark:text-white/75 leading-relaxed">
                          Want automatic live rows WITHOUT the &quot;unverified app&quot; popup? Make a 4-question Google Form (Token, Name, Mobile, Vehicle &amp; Kaam), link its Responses to your Sheet, click <strong>&hellip; &rarr; Get pre-filled link</strong>, and paste it below!
                        </p>
                      </div>

                      <div className="rounded-2xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-300/70 dark:border-amber-500/35 p-3.5 space-y-1.5">
                        <div className="text-xs font-extrabold text-amber-900 dark:text-amber-300">
                          Option 3: Apps Script &quot;Unsafe&quot; Screen Fix
                        </div>
                        <p className="text-[11px] text-amber-950/80 dark:text-white/75 leading-relaxed">
                          Seeing <em>&quot;Google hasn&apos;t verified this app&quot;</em>? That&apos;s normal for your own Gmail script. Click <strong>Advanced &rarr; Go to Untitled project (unsafe) &rarr; Allow</strong> (only you see it once, drivers never see it).
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          Auto-Sync URL (Google Form Pre-Filled Link OR Apps Script Web App URL)
                        </label>
                        <input
                          type="url"
                          value={vipSettingsDraft.sheetWebhookUrl}
                          onChange={(e) =>
                            setVipSettingsDraft((prev) => ({
                              ...prev,
                              sheetWebhookUrl: e.target.value,
                            }))
                          }
                          placeholder="https://docs.google.com/forms/... OR https://script.google.com/macros/s/.../exec"
                          className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#141414]/15 font-mono text-xs text-[#141414]"
                        />
                        <p className="text-[11px] text-[#141414]/60 dark:text-white/60 mt-1">
                          {isGoogleFormUrl(vipSettingsDraft.sheetWebhookUrl)
                            ? 'Google Form Auto-Sync detected — zero Apps Script authorization needed!'
                            : 'Supports Google Form pre-filled links (entry.XXXXX) and Google Apps Script Web App URLs.'}
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-bold mb-1">
                          Google Sheet Link (Quick Open Reference · Optional)
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="url"
                            value={vipSettingsDraft.googleSheetUrl || ''}
                            onChange={(e) =>
                              setVipSettingsDraft((prev) => ({
                                ...prev,
                                googleSheetUrl: e.target.value,
                              }))
                            }
                            placeholder="https://docs.google.com/spreadsheets/d/..."
                            className="flex-1 min-h-[42px] px-3 rounded-xl bg-white border border-[#141414]/15 font-mono text-xs text-[#141414]"
                          />
                          {((vipSettingsDraft.googleSheetUrl || '').startsWith('https://docs.google.com/spreadsheets/') ||
                            spreadsheetId.trim()) && (
                            <a
                              href={
                                (vipSettingsDraft.googleSheetUrl || '').startsWith('https://docs.google.com/spreadsheets/')
                                  ? vipSettingsDraft.googleSheetUrl || '#'
                                  : `https://docs.google.com/spreadsheets/d/${spreadsheetId.trim()}`
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[42px] px-3 rounded-xl bg-[#141414]/5 dark:bg-white/10 hover:bg-[#141414]/10 dark:hover:bg-white/15 text-xs font-bold inline-flex items-center gap-1 dark:text-[#C0F11C]"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Open</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Ready-Made Google Apps Script Accordion */}
                    <div className="rounded-2xl bg-[#141414]/[0.04] dark:bg-white/[0.04] border border-[#141414]/10 dark:border-white/10 p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-bold dark:text-white">
                          <Code2 className="w-4 h-4 dark:text-[#C0F11C]" />
                          <span>Option 3 Script: Ready-Made Google Apps Script (If using Apps Script)</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => copyText('apps-script', GOOGLE_APPS_SCRIPT_CODE)}
                            className="min-h-[32px] px-3 rounded-lg bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedKey === 'apps-script' ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{copiedKey === 'apps-script' ? 'Script Copied!' : 'Copy Script'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowAppsScriptCode((prev) => !prev)}
                            className="min-h-[32px] px-3 rounded-lg bg-white dark:bg-[#222222] border border-[#141414]/15 dark:border-white/15 text-[11px] font-bold dark:text-white cursor-pointer"
                          >
                            {showAppsScriptCode ? 'Hide Code' : 'View Code'}
                          </button>
                        </div>
                      </div>

                      {showAppsScriptCode && (
                        <pre className="rounded-xl bg-[#141414] text-[#C0F11C] p-3 text-[11px] font-mono overflow-x-auto leading-relaxed">
                          {GOOGLE_APPS_SCRIPT_CODE}
                        </pre>
                      )}
                    </div>

                    {/* Optional Custom VIP Copy Overrides */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold mb-1">
                          Custom Headline (Leave blank for bilingual default)
                        </label>
                        <input
                          type="text"
                          value={vipSettingsDraft.headline || ''}
                          onChange={(e) =>
                            setVipSettingsDraft((prev) => ({ ...prev, headline: e.target.value }))
                          }
                          placeholder="Office Mein Line Lagane Se Bachein!..."
                          className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs text-[#141414]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold mb-1">
                          Custom Urgency Sub-Line
                        </label>
                        <input
                          type="text"
                          value={vipSettingsDraft.urgencyLine || ''}
                          onChange={(e) =>
                            setVipSettingsDraft((prev) => ({
                              ...prev,
                              urgencyLine: e.target.value,
                            }))
                          }
                          placeholder="Form bharein, VIP Token lein aur foran office aayein..."
                          className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs text-[#141414]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold mb-1">
                          Custom Submit Button Text
                        </label>
                        <input
                          type="text"
                          value={vipSettingsDraft.submitButtonText || ''}
                          onChange={(e) =>
                            setVipSettingsDraft((prev) => ({
                              ...prev,
                              submitButtonText: e.target.value,
                            }))
                          }
                          placeholder="VIP Slot Book Karein & Gift Claim Karein"
                          className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs text-[#141414]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={handleTestVipWebhook}
                        disabled={vipTestSending || !vipSettingsDraft.sheetWebhookUrl.trim()}
                        className="min-h-[40px] px-4 rounded-xl bg-white dark:bg-[#222222] border border-[#141414]/20 dark:border-white/20 hover:bg-[#141414]/5 dark:hover:bg-white/10 text-xs font-bold dark:text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5 dark:text-[#C0F11C]" />
                        <span>{vipTestSending ? 'Sending Test Row...' : 'Send Test Row to Google Sheet'}</span>
                      </button>

                      <button
                        type="submit"
                        disabled={vipSaving}
                        className="min-h-[42px] px-5 rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-xs cursor-pointer"
                      >
                        {vipSaving ? 'Saving Live...' : 'Save VIP & Sheet Auto-Sync Live'}
                      </button>
                    </div>
                  </form>

                  {/* Card 2: Google OAuth Batch Export */}
                  <div className="glass-card rounded-2xl p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <FileSpreadsheet className="w-5 h-5 dark:text-[#C0F11C]" />
                        <div>
                          <h4 className="font-bold text-sm dark:text-white">Google Sheets OAuth Sync (Manual / Batch)</h4>
                          <p className="text-xs text-[#141414]/65 dark:text-white/70">
                            {googleUserEmail
                              ? `Signed in as ${googleUserEmail}`
                              : 'Sign in with Google to create spreadsheets or export unsynced rows.'}
                          </p>
                        </div>
                      </div>

                      {googleUserEmail ? (
                        <button
                          type="button"
                          onClick={() => signOutGoogle()}
                          className="min-h-[40px] px-4 rounded-xl border border-[#141414]/20 dark:border-white/20 dark:text-white text-xs font-bold cursor-pointer"
                        >
                          Disconnect Google
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleGoogleSignIn}
                          className="min-h-[42px] px-4 rounded-xl bg-white dark:bg-[#222222] border border-[#141414]/20 dark:border-white/20 hover:bg-[#141414]/5 dark:hover:bg-white/10 dark:text-white text-xs font-bold inline-flex items-center gap-2.5 shadow-sm cursor-pointer"
                        >
                          <svg className="w-4 h-4" viewBox="0 0 48 48">
                            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                          </svg>
                          <span>Sign in with Google</span>
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setSheetsConfirm({
                            action: 'create',
                            summary:
                              'Create a new Google Spreadsheet titled "inDrive AsaanHub VIP Fast-Track Leads" and write the header columns?',
                          })
                        }
                        className="min-h-[42px] px-4 rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-xs cursor-pointer"
                      >
                        Create New Spreadsheet
                      </button>

                      <button
                        type="button"
                        onClick={handleOAuthSyncVipToSheet}
                        disabled={vipOauthSyncing || vipRows.length === 0}
                        className="min-h-[42px] px-4 rounded-xl bg-[#141414] dark:bg-white/10 hover:bg-[#242424] dark:hover:bg-white/15 text-[#C0F11C] border border-transparent dark:border-[#C0F11C]/30 font-extrabold text-xs cursor-pointer disabled:opacity-50"
                      >
                        Sync Unsynced VIP Tokens ({vipRows.filter((v) => !v.sheetSynced).length})
                      </button>

                      {registrations.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const unsyncedCount = registrations.filter((r) => !r.sheetSynced).length;
                            setSheetsConfirm({
                              action: 'append',
                              summary: `Append ${unsyncedCount} unsynced legacy registration row(s) to Spreadsheet ID "${spreadsheetId || '(unset)'}" using RAW mode?`,
                            });
                          }}
                          className="min-h-[42px] px-4 rounded-xl border border-[#141414]/15 dark:border-white/20 text-xs font-bold dark:text-white cursor-pointer"
                        >
                          Sync Legacy Regs ({registrations.filter((r) => !r.sheetSynced).length})
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Card 3: Support WhatsApp & Legacy Webhook Settings */}
                  <form onSubmit={handleSaveSettings} className="glass-card rounded-2xl p-5 space-y-3.5">
                    <h4 className="font-bold text-sm dark:text-white">Support WhatsApp &amp; Spreadsheet ID</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          Support WhatsApp Number
                        </label>
                        <input
                          type="text"
                          value={whatsappSetting}
                          onChange={(e) => setWhatsappSetting(e.target.value)}
                          className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#141414]/15 font-mono text-xs text-[#141414]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          Google Spreadsheet ID (For OAuth Sync)
                        </label>
                        <input
                          type="text"
                          value={spreadsheetId}
                          onChange={(e) => setSpreadsheetId(e.target.value)}
                          placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
                          className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#141414]/15 font-mono text-xs text-[#141414]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">
                        Legacy Fallback Webhook URL (Optional)
                      </label>
                      <input
                        type="url"
                        value={formWebhookUrl}
                        onChange={(e) => setFormWebhookUrl(e.target.value)}
                        placeholder="https://script.google.com/macros/s/.../exec"
                        className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#141414]/15 font-mono text-xs text-[#141414]"
                      />
                      <p className="text-[11px] text-[#141414]/60 dark:text-white/60 mt-1">
                        Allowed HTTPS hosts: script.google.com, docs.google.com, hooks.zapier.com, hook.*.make.com
                      </p>
                    </div>
                    <button
                      type="submit"
                      className="min-h-[42px] px-5 rounded-xl bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414] font-bold text-xs cursor-pointer"
                    >
                      Save Configuration
                    </button>
                  </form>
                </div>
              )}

              {/* Tab 6: Staff Sub-Accounts */}
              {activeTab === 'staff' && (
                <div className="space-y-4">
                  <form
                    onSubmit={handleCreateStaff}
                    className="glass-card rounded-2xl p-5 space-y-3.5"
                  >
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 dark:text-[#C0F11C]" />
                      <h4 className="font-bold text-sm dark:text-white">Add Staff Sub-Account</h4>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        placeholder="Staff Name"
                        value={stfName}
                        onChange={(e) => setStfName(e.target.value)}
                        className="min-h-[42px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs"
                      />
                      <input
                        type="email"
                        required
                        placeholder="staff@asaanhub.pk"
                        value={stfEmail}
                        onChange={(e) => setStfEmail(e.target.value)}
                        className="min-h-[42px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs"
                      />
                      <input
                        type="password"
                        required
                        minLength={8}
                        placeholder="Passcode (min 8 chars)"
                        value={stfPass}
                        onChange={(e) => setStfPass(e.target.value)}
                        className="min-h-[42px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs"
                      />
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {ALL_PERMS.map((perm) => (
                        <label
                          key={perm.id}
                          className="inline-flex items-center gap-1.5 text-xs font-medium dark:text-white/85 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={stfPerms.includes(perm.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setStfPerms((prev) => [...prev, perm.id]);
                              } else {
                                setStfPerms((prev) => prev.filter((p) => p !== perm.id));
                              }
                            }}
                          />
                          <span>{perm.label}</span>
                        </label>
                      ))}
                    </div>
                    <button
                      type="submit"
                      className="min-h-[42px] px-5 rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-xs cursor-pointer"
                    >
                      Create Staff Account
                    </button>
                  </form>

                  <div className="glass-card rounded-2xl divide-y divide-[#141414]/10 dark:divide-white/10">
                    {staffRows.length === 0 ? (
                      <div className="p-4 text-xs text-[#141414]/60 dark:text-white/60">
                        No child staff sub-accounts added yet.
                      </div>
                    ) : (
                      staffRows.map((s) => (
                        <div
                          key={s.id}
                          className="p-3.5 flex items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <div className="font-bold dark:text-white">
                              {s.name} ({s.email})
                            </div>
                            <div className="text-[#141414]/65 dark:text-white/70">
                              {s.permissions.join(' · ')}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteStaff(s.id)}
                            className="min-h-[34px] px-2.5 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 font-bold cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Tab 7: 2-Step & Security (Mandatory Gate) */}
              {activeTab === 'security' && role === 'super_admin' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Step 1: 2-Step Verification */}
                  <div className="glass-card rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 dark:text-[#C0F11C]" />
                        <h4 className="font-bold text-sm dark:text-white">
                          Step 1: Enable 2-Step Verification (TOTP)
                        </h4>
                      </div>
                      <span
                        className={`text-xs font-bold ${
                          totpEnabled ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {totpEnabled ? 'Active' : 'Required'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleGenerate2faQr}
                      className="min-h-[42px] px-4 rounded-xl bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414] font-bold text-xs cursor-pointer"
                    >
                      {totpEnabled ? 'Rotate 2FA Authenticator QR' : 'Generate Authenticator QR Code'}
                    </button>

                    {qrDataUrl && (
                      <form onSubmit={handleVerify2faSetup} className="space-y-3 pt-2">
                        <div className="flex flex-col sm:flex-row items-center gap-4 bg-white dark:bg-[#1f1f1f] p-3.5 rounded-2xl border border-[#141414]/10 dark:border-white/15">
                          <img
                            src={qrDataUrl}
                            alt="2FA Authenticator QR Code"
                            className="w-36 h-36 rounded-xl bg-white p-1"
                          />
                          <div className="text-xs space-y-1.5 min-w-0">
                            <div className="font-bold dark:text-white">Scan with Google Authenticator / Authy</div>
                            <div className="text-[#141414]/65 dark:text-white/70">Manual Base32 Key:</div>
                            <div className="font-mono font-bold break-all bg-[#141414]/5 dark:bg-black/40 dark:text-[#C0F11C] p-2 rounded-lg">
                              {manualSecret}
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            required
                            maxLength={6}
                            value={setupVerifyCode}
                            onChange={(e) => setSetupVerifyCode(e.target.value)}
                            placeholder="Enter 6-digit code"
                            className="flex-1 min-h-[42px] px-3 rounded-xl bg-white border border-[#141414]/15 font-mono text-sm"
                          />
                          <button
                            type="submit"
                            className="min-h-[42px] px-4 rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-xs cursor-pointer"
                          >
                            Verify & Activate
                          </button>
                        </div>
                      </form>
                    )}

                    {recoveryCodes.length > 0 && (
                      <div className="rounded-2xl bg-[#141414] border border-transparent dark:border-[#C0F11C]/25 text-white p-4 space-y-2">
                        <div className="text-xs font-bold text-[#C0F11C]">
                          Save Your 6 Single-Use Recovery Codes (Shown Once):
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 font-mono text-xs">
                          {recoveryCodes.map((c) => (
                            <div key={c} className="bg-white/10 rounded-lg px-2.5 py-1.5">
                              {c}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Step 2: Set Real Admin Email & Passcode */}
                  <div
                    className={`glass-card rounded-2xl p-5 space-y-4 ${
                      !totpEnabled ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <KeyRound className="w-5 h-5 dark:text-[#C0F11C]" />
                      <h4 className="font-bold text-sm dark:text-white">
                        Step 2: Set Real Admin Email & Passcode
                      </h4>
                    </div>

                    {!totpEnabled ? (
                      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-500/35 p-4 text-xs font-semibold text-amber-900 dark:text-amber-300">
                        Locked until Step 1 (2-Step Verification) is enabled on the left.
                      </div>
                    ) : (
                      <form onSubmit={handleUpdateCredentials} className="space-y-3">
                        <div>
                          <label className="block text-xs font-bold mb-1">Current Passcode</label>
                          <input
                            type="password"
                            required
                            value={credCurrentPass}
                            onChange={(e) => setCredCurrentPass(e.target.value)}
                            className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold mb-1">
                            Live 6-Digit 2FA Code (or Recovery Code)
                          </label>
                          <input
                            type="text"
                            required
                            value={credTotp}
                            onChange={(e) => setCredTotp(e.target.value)}
                            placeholder="123456"
                            className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#141414]/15 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold mb-1">
                            Your Real Admin Email
                          </label>
                          <input
                            type="email"
                            required
                            value={credNewEmail}
                            onChange={(e) => setCredNewEmail(e.target.value)}
                            placeholder="admin@yourdomain.com"
                            className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold mb-1">
                            New Strong Passcode (min 10 chars)
                          </label>
                          <input
                            type="password"
                            required
                            minLength={10}
                            value={credNewPass}
                            onChange={(e) => setCredNewPass(e.target.value)}
                            className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs"
                          />
                        </div>
                        <button
                          type="submit"
                          className="w-full min-h-[44px] rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-xs cursor-pointer"
                        >
                          Update Real Admin Credentials
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Explicit Confirmation Modal Before Google Sheets Mutations */}
      {sheetsConfirm && (
        <div className="fixed inset-0 z-[60] bg-[#141414]/70 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1a1a1a] rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl border border-[#141414]/15 dark:border-[#C0F11C]/30">
            <h4 className="font-display font-extrabold text-base text-[#141414] dark:text-white">
              Confirm Google Sheets Action
            </h4>
            <p className="text-xs sm:text-sm text-[#141414]/75 dark:text-white/80 leading-relaxed">
              {sheetsConfirm.summary}
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSheetsConfirm(null)}
                className="min-h-[40px] px-4 rounded-xl border border-[#141414]/15 dark:border-white/15 dark:text-white text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeConfirmedSheetsAction}
                className="min-h-[40px] px-4 rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] text-xs font-extrabold cursor-pointer"
              >
                Confirm & Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
