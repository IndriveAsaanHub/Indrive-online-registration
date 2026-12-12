export type VehicleType = 'Bike' | 'Rickshaw' | 'Car';
export type LicenseType = 'Permanent' | 'Learner' | 'Not Required';
export type DriverLevel = 'Legend' | 'Platinum' | 'Gold' | 'Silver' | 'Bronze';
export type ChallengeStatus = 'Active' | 'Gift Unlocked' | 'ID Promoted';
export type AdminPermission =
  | 'view_registrations'
  | 'manage_drivers'
  | 'manage_campaigns'
  | 'manage_sheets'
  | 'manage_team';

export interface TopDriverItem {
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

export interface PublicChallengeParticipant {
  id: string;
  firstName: string;
  vehicle: VehicleType;
  ridesCompleted: number;
  targetRides: number;
  status: ChallengeStatus;
}

export type ActivityEventType =
  | 'registration_completed'
  | 'unblock_submitted'
  | 'id_unblocked'
  | 'topup_resolved'
  | 'challenge_joined';

export interface ActivityPopupSettings {
  enabled: boolean;
  intervalSeconds: number;
  durationSeconds: number;
  enabledTypes: ActivityEventType[];
  customNames: string[];
  customCities: string[];
}

export interface OfficeLocation {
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

export interface QrPortalSettings {
  enabled: boolean;
  showOnOfficeCards: boolean;
  defaultRegistrationUrl: string;
  registrationLabel?: string;
}

export interface SocialPageItem {
  enabled: boolean;
  pageName: string;
  handle: string;
  url: string;
  tagline: string;
  followersText: string;
  highlightText: string;
}

export interface SocialPagesSettings {
  tiktok: SocialPageItem;
  facebook: SocialPageItem;
}

export type VipServiceType = 'new_id' | 'id_unblock' | 'topup_setup';

export interface VipBookingItem {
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

export interface VipFastTrackSettings {
  enabled: boolean;
  autoSyncSheet: boolean;
  sheetWebhookUrl: string;
  googleSheetUrl?: string;
  headline?: string;
  urgencyLine?: string;
  submitButtonText?: string;
}

export interface OverviewResponse {
  whatsappNumber: string;
  hasSheetConfigured: boolean;
  activityPopupSettings: ActivityPopupSettings;
  offices?: OfficeLocation[];
  qrConfig?: QrPortalSettings;
  socialPages?: SocialPagesSettings;
  vipSettings?: VipFastTrackSettings;
  topDrivers: TopDriverItem[];
  refreshParticipants: PublicChallengeParticipant[];
  counts: {
    registrations: number;
    vipBookings?: number;
    activeChallenge: number;
  };
}

export interface TrackingLookupResult {
  found: boolean;
  type: 'registration' | 'unblock' | 'topup' | 'refresh' | 'vip';
  id: string;
  firstName: string;
  vehicle: string;
  city: string;
  licenseType: string;
  status: string;
}
