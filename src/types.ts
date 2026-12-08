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

export interface OverviewResponse {
  whatsappNumber: string;
  hasSheetConfigured: boolean;
  activityPopupSettings: ActivityPopupSettings;
  topDrivers: TopDriverItem[];
  refreshParticipants: PublicChallengeParticipant[];
  counts: {
    registrations: number;
    activeChallenge: number;
  };
}

export interface TrackingLookupResult {
  found: boolean;
  type: 'registration' | 'unblock' | 'topup' | 'refresh';
  id: string;
  firstName: string;
  vehicle: string;
  city: string;
  licenseType: string;
  status: string;
}
