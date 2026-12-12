import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { DICTIONARY, Lang } from './i18n/dictionary';
import {
  ActivityPopupSettings,
  OfficeLocation,
  OverviewResponse,
  PublicChallengeParticipant,
  QrPortalSettings,
  SocialPagesSettings,
  TopDriverItem,
  VipFastTrackSettings,
} from './types';
import { ScrollMotionBackdrop } from './components/ScrollMotionBackdrop';
import { Navbar } from './components/Navbar';
import { VipFastTrackSection } from './components/VipFastTrackSection';
import { HeroSection } from './components/HeroSection';
import { TrustAndTrackerSection } from './components/TrustAndTrackerSection';
import { HubCardsSection } from './components/HubCardsSection';
import { RefreshChallengeSection } from './components/RefreshChallengeSection';
import { TopDriversSection } from './components/TopDriversSection';
import { DriverFaqSection } from './components/DriverFaqSection';
import { OfficesSection } from './components/OfficesSection';
import { SocialCommunitySection } from './components/SocialCommunitySection';
import { Footer } from './components/Footer';
import { WhatsAppSupportBubble } from './components/WhatsAppSupportBubble';
import { ToastProvider } from './components/ToastProvider';
import { DEFAULT_POPUP_SETTINGS, LiveActivityPopup } from './components/LiveActivityPopup';
import { useSeoMetadata } from './hooks/useSeoMetadata';
import {
  DEFAULT_OFFICES,
  DEFAULT_QR_SETTINGS,
  DEFAULT_SOCIAL_PAGES,
  DEFAULT_VIP_SETTINGS,
  STATIC_FALLBACK_PARTICIPANTS,
  STATIC_FALLBACK_TOP_DRIVERS,
} from './data/staticFallback';

const AdminConsoleModal = lazy(() =>
  import('./components/AdminConsoleModal').then((m) => ({
    default: m.AdminConsoleModal,
  }))
);

export default function App() {
  const [lang, setLang] = useState<Lang>('ur');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [whatsappNumber, setWhatsappNumber] = useState('923001234567');
  const [activityPopupSettings, setActivityPopupSettings] =
    useState<ActivityPopupSettings>(DEFAULT_POPUP_SETTINGS);
  const [offices, setOffices] = useState<OfficeLocation[]>(DEFAULT_OFFICES);
  const [qrConfig, setQrConfig] = useState<QrPortalSettings>(DEFAULT_QR_SETTINGS);
  const [socialPages, setSocialPages] = useState<SocialPagesSettings>(DEFAULT_SOCIAL_PAGES);
  const [vipSettings, setVipSettings] = useState<VipFastTrackSettings>(DEFAULT_VIP_SETTINGS);
  const [topDrivers, setTopDrivers] = useState<TopDriverItem[]>(STATIC_FALLBACK_TOP_DRIVERS);
  const [challengeParticipants, setChallengeParticipants] = useState<
    PublicChallengeParticipant[]
  >(STATIC_FALLBACK_PARTICIPANTS);
  const firebaseDriversSyncedRef = useRef(false);
  const firebasePublicSyncedRef = useRef(false);
  const firebaseChallengeSyncedRef = useRef(false);

  const t = DICTIONARY[lang];
  useSeoMetadata({ lang, whatsappNumber });

  useEffect(() => {
    document.documentElement.lang = lang === 'ur' ? 'ur' : 'en';
    document.documentElement.dir = t.dir;
  }, [lang, t.dir]);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const loadPublicFromFirestore = useCallback(async () => {
    try {
      const fb = await import('./firebase');
      const [pubCfg, participants, drivers] = await Promise.all([
        fb.fetchPortalPublicConfig(),
        fb.fetchChallengeParticipantsFirestore(),
        fb.fetchTopDriversFirestore(),
      ]);
      if (pubCfg) {
        firebasePublicSyncedRef.current = true;
        if (pubCfg.whatsappNumber) setWhatsappNumber(pubCfg.whatsappNumber);
        if (pubCfg.activityPopups) setActivityPopupSettings(pubCfg.activityPopups);
        if (pubCfg.offices && pubCfg.offices.length > 0) setOffices(pubCfg.offices);
        if (pubCfg.qrConfig) setQrConfig(pubCfg.qrConfig);
        if (pubCfg.socialPages) setSocialPages(pubCfg.socialPages);
        if (pubCfg.vipSettings) setVipSettings(pubCfg.vipSettings);
      }
      if (participants.length > 0) {
        firebaseChallengeSyncedRef.current = true;
        setChallengeParticipants(participants);
      } else if (firebaseChallengeSyncedRef.current) {
        firebaseChallengeSyncedRef.current = false;
        setChallengeParticipants(STATIC_FALLBACK_PARTICIPANTS);
      }
      if (drivers.length > 0) {
        firebaseDriversSyncedRef.current = true;
        setTopDrivers(drivers);
      } else if (firebaseDriversSyncedRef.current) {
        firebaseDriversSyncedRef.current = false;
        setTopDrivers(STATIC_FALLBACK_TOP_DRIVERS);
      }
    } catch {
      // Static fallback data already rendered
    }
  }, []);

  const fetchOverview = useCallback(async () => {
    try {
      const fb = await import('./firebase');
      if (fb.isStaticHosting()) {
        await loadPublicFromFirestore();
        return;
      }
      const res = await fetch('/api/indrive/overview');
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) {
        await loadPublicFromFirestore();
        return;
      }
      const data = (await res.json()) as OverviewResponse;
      if (!firebasePublicSyncedRef.current) {
        if (data.whatsappNumber) setWhatsappNumber(data.whatsappNumber);
        if (data.activityPopupSettings) {
          setActivityPopupSettings(data.activityPopupSettings);
        }
        if (data.offices && data.offices.length > 0) setOffices(data.offices);
        if (data.qrConfig) setQrConfig(data.qrConfig);
        if (data.socialPages) setSocialPages(data.socialPages);
        if (data.vipSettings) setVipSettings(data.vipSettings);
      }
      if (
        Array.isArray(data.refreshParticipants) &&
        data.refreshParticipants.length > 0 &&
        !firebaseChallengeSyncedRef.current
      ) {
        setChallengeParticipants(data.refreshParticipants);
      }
      if (
        Array.isArray(data.topDrivers) &&
        data.topDrivers.length > 0 &&
        !firebaseDriversSyncedRef.current
      ) {
        setTopDrivers(data.topDrivers);
      }
    } catch {
      await loadPublicFromFirestore();
    }
  }, [loadPublicFromFirestore]);

  const refreshAllFromApi = useCallback(
    async (source?: 'backend' | 'firebase') => {
      try {
        const fb = await import('./firebase');
        if (source === 'firebase' || fb.isStaticHosting()) {
          await loadPublicFromFirestore();
          return;
        }
        const res = await fetch('/api/indrive/overview');
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) {
          await loadPublicFromFirestore();
          return;
        }
        const data = (await res.json()) as OverviewResponse;
        if (source === 'backend' || !firebasePublicSyncedRef.current) {
          if (data.whatsappNumber) setWhatsappNumber(data.whatsappNumber);
          if (data.activityPopupSettings) {
            setActivityPopupSettings(data.activityPopupSettings);
          }
          if (data.offices && data.offices.length > 0) setOffices(data.offices);
          if (data.qrConfig) setQrConfig(data.qrConfig);
          if (data.socialPages) setSocialPages(data.socialPages);
          if (data.vipSettings) setVipSettings(data.vipSettings);
        }
        if (
          Array.isArray(data.refreshParticipants) &&
          (source === 'backend' || !firebaseChallengeSyncedRef.current)
        ) {
          setChallengeParticipants(data.refreshParticipants);
        }
        if (
          Array.isArray(data.topDrivers) &&
          (source === 'backend' || !firebaseDriversSyncedRef.current)
        ) {
          setTopDrivers(data.topDrivers);
        }
      } catch {
        await loadPublicFromFirestore();
      }
    },
    [loadPublicFromFirestore]
  );

  useEffect(() => {
    let unsubDrivers = () => {};
    let unsubPublic = () => {};
    let unsubChallenge = () => {};
    let cancelled = false;

    fetchOverview();

    import('./firebase')
      .then(
        ({
          subscribeToTopDrivers,
          subscribeToPortalPublicConfig,
          subscribeToChallengeParticipants,
          testFirestoreConnection,
        }) => {
          if (cancelled) return;
          testFirestoreConnection().catch(() => {});

          unsubPublic = subscribeToPortalPublicConfig((pubCfg) => {
            if (cancelled) return;
            firebasePublicSyncedRef.current = true;
            if (pubCfg.whatsappNumber) setWhatsappNumber(pubCfg.whatsappNumber);
            if (pubCfg.activityPopups) setActivityPopupSettings(pubCfg.activityPopups);
            if (pubCfg.offices && pubCfg.offices.length > 0) setOffices(pubCfg.offices);
            if (pubCfg.qrConfig) setQrConfig(pubCfg.qrConfig);
            if (pubCfg.socialPages) setSocialPages(pubCfg.socialPages);
            if (pubCfg.vipSettings) setVipSettings(pubCfg.vipSettings);
          });

          unsubDrivers = subscribeToTopDrivers(
            (firestoreDrivers, isEmpty) => {
              if (cancelled) return;
              if (!isEmpty && firestoreDrivers.length > 0) {
                firebaseDriversSyncedRef.current = true;
                setTopDrivers(firestoreDrivers);
              } else if (firebaseDriversSyncedRef.current) {
                firebaseDriversSyncedRef.current = false;
                setTopDrivers(STATIC_FALLBACK_TOP_DRIVERS);
              } else {
                fetchOverview();
              }
            },
            () => {
              if (!cancelled) fetchOverview();
            }
          );

          unsubChallenge = subscribeToChallengeParticipants(
            (participants, isEmpty) => {
              if (cancelled) return;
              if (!isEmpty && participants.length > 0) {
                firebaseChallengeSyncedRef.current = true;
                setChallengeParticipants(participants);
              } else if (firebaseChallengeSyncedRef.current) {
                firebaseChallengeSyncedRef.current = false;
                setChallengeParticipants(STATIC_FALLBACK_PARTICIPANTS);
              }
            }
          );
        }
      )
      .catch(() => {
        if (!cancelled) fetchOverview();
      });

    return () => {
      cancelled = true;
      unsubDrivers();
      unsubPublic();
      unsubChallenge();
    };
  }, [fetchOverview]);

  const toggleLang = () => setLang((prev) => (prev === 'ur' ? 'roman' : 'ur'));
  const toggleDarkMode = () => setIsDarkMode((prev) => !prev);

  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider dir={t.dir}>
        <div
          dir={t.dir}
          className="relative min-h-screen flex flex-col text-[#141414] dark:text-[#f3f4f6] selection:bg-[#C0F11C] selection:text-[#141414] transition-colors"
        >
          <ScrollMotionBackdrop />

          <Navbar
            lang={lang}
            onToggleLang={toggleLang}
            isDarkMode={isDarkMode}
            onToggleDarkMode={toggleDarkMode}
            t={t}
            onOpenAdmin={() => setAdminOpen(true)}
          />

          <main className="flex-1">
            <VipFastTrackSection
              lang={lang}
              t={t}
              whatsappNumber={whatsappNumber}
              vipSettings={vipSettings}
            />

            <HeroSection lang={lang} t={t} whatsappNumber={whatsappNumber} />

            <TrustAndTrackerSection t={t} />

            <HubCardsSection
              lang={lang}
              t={t}
              whatsappNumber={whatsappNumber}
              officeNames={offices.map((o) => o.name)}
            />

            <RefreshChallengeSection
              lang={lang}
              t={t}
              whatsappNumber={whatsappNumber}
              participants={challengeParticipants}
              onEnrolled={(p) =>
                setChallengeParticipants((prev) => [p, ...prev.slice(0, 7)])
              }
            />

            <TopDriversSection t={t} drivers={topDrivers} />

            <DriverFaqSection lang={lang} t={t} whatsappNumber={whatsappNumber} />

            <OfficesSection
              lang={lang}
              t={t}
              whatsappNumber={whatsappNumber}
              offices={offices}
              qrConfig={qrConfig}
            />

            <SocialCommunitySection t={t} socialPages={socialPages} />
          </main>

          <Footer t={t} isDarkMode={isDarkMode} />

          <LiveActivityPopup
            settings={activityPopupSettings}
            lang={lang}
            t={t}
            paused={adminOpen}
          />

          <WhatsAppSupportBubble
            lang={lang}
            onToggleLang={toggleLang}
            t={t}
            whatsappNumber={whatsappNumber}
          />

          {adminOpen && (
            <Suspense fallback={null}>
              <AdminConsoleModal
                open={adminOpen}
                onClose={() => setAdminOpen(false)}
                onPublicDataChanged={refreshAllFromApi}
              />
            </Suspense>
          )}
        </div>
      </ToastProvider>
    </MotionConfig>
  );
}
