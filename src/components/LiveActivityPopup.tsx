import React, { useEffect, useRef, useState } from 'react';
import {
  Landmark,
  MapPin,
  ShieldAlert,
  Trophy,
  Unlock,
  UserCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Dictionary, Lang } from '../i18n/dictionary';
import {
  ActivityEventType,
  ActivityPopupSettings,
  VehicleType,
} from '../types';

export const DEFAULT_POPUP_SETTINGS: ActivityPopupSettings = {
  enabled: true,
  intervalSeconds: 9,
  durationSeconds: 5,
  enabledTypes: [
    'registration_completed',
    'unblock_submitted',
    'id_unblocked',
    'topup_resolved',
    'challenge_joined',
  ],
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

export interface RandomizedActivityItem {
  id: string;
  name: string;
  city: string;
  vehicle: VehicleType;
  type: ActivityEventType;
  timeIndex: number;
}

const VEHICLES: VehicleType[] = ['Bike', 'Rickshaw', 'Car'];

function pickNonRepeating<T>(items: T[], prev?: T): T {
  if (items.length === 0) {
    throw new Error('Cannot pick from empty array');
  }
  if (items.length === 1) return items[0];
  const filtered = prev !== undefined ? items.filter((item) => item !== prev) : items;
  const pool = filtered.length > 0 ? filtered : items;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function generateRandomActivityEvent(
  settings: ActivityPopupSettings,
  prev?: RandomizedActivityItem | null
): RandomizedActivityItem | null {
  const types =
    settings.enabledTypes.length > 0
      ? settings.enabledTypes
      : DEFAULT_POPUP_SETTINGS.enabledTypes;
  if (types.length === 0) return null;

  const names =
    settings.customNames.length > 0
      ? settings.customNames
      : DEFAULT_POPUP_SETTINGS.customNames;
  const cities =
    settings.customCities.length > 0
      ? settings.customCities
      : DEFAULT_POPUP_SETTINGS.customCities;

  return {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: pickNonRepeating(names, prev?.name),
    city: pickNonRepeating(cities, prev?.city),
    vehicle: pickNonRepeating(VEHICLES, prev?.vehicle),
    type: pickNonRepeating(types, prev?.type),
    timeIndex: Math.floor(Math.random() * 4),
  };
}

interface LiveActivityPopupProps {
  settings: ActivityPopupSettings;
  lang: Lang;
  t: Dictionary;
  paused?: boolean;
}

export const LiveActivityPopup: React.FC<LiveActivityPopupProps> = ({
  settings,
  lang,
  t,
  paused = false,
}) => {
  const [current, setCurrent] = useState<RandomizedActivityItem | null>(null);
  const lastShownRef = useRef<RandomizedActivityItem | null>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!settings.enabled || paused || settings.enabledTypes.length === 0) {
      setCurrent(null);
      return;
    }

    let hideTimer: number | undefined;
    let cancelled = false;

    const triggerNext = () => {
      if (cancelled) return;
      const nextItem = generateRandomActivityEvent(settings, lastShownRef.current);
      if (!nextItem) return;
      lastShownRef.current = nextItem;
      setCurrent(nextItem);

      if (hideTimer !== undefined) {
        window.clearTimeout(hideTimer);
      }
      const durationMs = Math.max(3, Math.min(20, settings.durationSeconds)) * 1000;
      hideTimer = window.setTimeout(() => {
        if (!cancelled) {
          setCurrent(null);
        }
      }, durationMs);
    };

    // Initial short delay so page hero settles first
    const initialTimer = window.setTimeout(triggerNext, 2600);
    const intervalMs = Math.max(4, Math.min(120, settings.intervalSeconds)) * 1000;
    const loopTimer = window.setInterval(triggerNext, intervalMs);

    return () => {
      cancelled = true;
      window.clearTimeout(initialTimer);
      window.clearInterval(loopTimer);
      if (hideTimer !== undefined) {
        window.clearTimeout(hideTimer);
      }
    };
  }, [
    settings.enabled,
    settings.intervalSeconds,
    settings.durationSeconds,
    settings.enabledTypes,
    settings.customNames,
    settings.customCities,
    paused,
  ]);

  const getVehicleLabel = (v: VehicleType) =>
    t.hub.regCard.vehicles.find((item) => item.id === v)?.label || v;

  const renderIcon = (type: ActivityEventType) => {
    switch (type) {
      case 'registration_completed':
        return <UserCheck className="w-4 h-4" />;
      case 'unblock_submitted':
        return <ShieldAlert className="w-4 h-4" />;
      case 'id_unblocked':
        return <Unlock className="w-4 h-4" />;
      case 'topup_resolved':
        return <Landmark className="w-4 h-4" />;
      case 'challenge_joined':
        return <Trophy className="w-4 h-4" />;
    }
  };

  const isPositiveHighlight =
    current?.type === 'id_unblocked' ||
    current?.type === 'registration_completed' ||
    current?.type === 'challenge_joined';

  return (
    <div
      dir={t.dir}
      aria-live="polite"
      className="fixed bottom-20 left-3 right-3 sm:right-auto sm:bottom-5 sm:left-5 z-40 pointer-events-none sm:w-full sm:max-w-[330px]"
    >
      <AnimatePresence mode="wait">
        {current && (
          <motion.div
            key={current.id}
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, x: -24, y: 10, scale: 0.96 }
            }
            animate={
              prefersReduced
                ? { opacity: 1 }
                : { opacity: 1, x: 0, y: 0, scale: 1 }
            }
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, x: -18, scale: 0.96 }
            }
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className={`pointer-events-auto rounded-2xl p-3.5 backdrop-blur-xl border shadow-[0_18px_40px_-14px_rgba(20,20,20,0.28)] flex items-start gap-3 ${
              isPositiveHighlight
                ? 'bg-white/94 dark:bg-[#181818]/95 border-[#C0F11C]/70 text-[#141414] dark:text-white'
                : 'bg-white/94 dark:bg-[#181818]/95 border-[#141414]/15 dark:border-[#C0F11C]/30 text-[#141414] dark:text-white'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center ${
                isPositiveHighlight
                  ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414]'
                  : 'bg-[#C0F11C] text-[#141414]'
              }`}
            >
              {renderIcon(current.type)}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-[#141414]/65 dark:text-[#C0F11C]">
                  <span className="w-2 h-2 rounded-full bg-[#C0F11C] ring-2 ring-[#141414]/15 dark:ring-[#C0F11C]/30 animate-pulse" />
                  <span>{t.liveActivity.verifiedBadge}</span>
                </span>
                <span className="text-[10px] font-mono font-semibold text-[#141414]/50 dark:text-white/55 shrink-0">
                  {t.liveActivity.timeAgo[current.timeIndex % t.liveActivity.timeAgo.length]}
                </span>
              </div>

              <p className="text-xs leading-snug text-[#141414] dark:text-white">
                <span className="font-extrabold">{current.name}</span>{' '}
                <span className="font-medium text-[#141414]/85 dark:text-white/80">
                  {t.liveActivity.actions[current.type]}
                </span>
              </p>

              <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] text-[#141414]/65 dark:text-white/65">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <MapPin className="w-3 h-3 shrink-0 dark:text-[#C0F11C]" />
                  <span className="truncate max-w-[140px]">{current.city}</span>
                </span>
                <span>·</span>
                <span className="font-bold text-[#141414]/80 dark:text-white/90">
                  {getVehicleLabel(current.vehicle)}
                </span>
                {current.type === 'id_unblocked' && (
                  <span className="ml-auto inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#C0F11C]/45 dark:bg-[#C0F11C] text-[#141414] font-bold text-[10px]">
                    {lang === 'ur' ? 'فعال' : 'Active'}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCurrent(null)}
              aria-label="Close live update"
              className="w-7 h-7 rounded-lg hover:bg-[#141414]/5 dark:hover:bg-white/10 text-[#141414]/45 dark:text-white/55 hover:text-[#141414] dark:hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
