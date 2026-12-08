import React, { useState } from 'react';
import { Building2, LockKeyhole, Search, ShieldCheck, Wallet } from 'lucide-react';
import { Dictionary } from '../i18n/dictionary';
import { TrackingLookupResult } from '../types';
import { BrandLogo } from './BrandLogo';
import { RevealSection } from './RevealSection';
import { useToast } from './ToastProvider';

interface TrustAndTrackerSectionProps {
  t: Dictionary;
}

export const TrustAndTrackerSection: React.FC<TrustAndTrackerSectionProps> = ({ t }) => {
  const [trackingInput, setTrackingInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrackingLookupResult | null>(null);
  const [notFound, setNotFound] = useState(false);

  const { showToast } = useToast();

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = trackingInput.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setNotFound(false);
    setResult(null);
    try {
      let resolved: TrackingLookupResult | null = null;
      const fb = await import('../firebase');
      if (!fb.isStaticHosting()) {
        try {
          const res = await fetch(`/api/indrive/track/${encodeURIComponent(clean)}`);
          const ct = res.headers.get('content-type') || '';
          if (ct.includes('application/json')) {
            if (res.ok) {
              resolved = (await res.json()) as TrackingLookupResult;
            } else {
              resolved = {
                found: false,
                type: 'registration',
                id: clean,
                firstName: '',
                vehicle: '',
                city: '',
                licenseType: '',
                status: '',
              };
            }
          }
        } catch {
          // Fall through to Firestore check for public challenge IDs
        }
      }

      if (!resolved && clean.startsWith('REF-')) {
        const participant = await fb.fetchChallengeParticipantByIdFirestore(clean);
        if (participant) {
          resolved = {
            found: true,
            type: 'refresh',
            id: participant.id,
            firstName: participant.firstName,
            vehicle: participant.vehicle,
            city: 'Pakistan',
            licenseType: `${participant.ridesCompleted}/${participant.targetRides} Rides`,
            status: participant.status,
          };
        }
      }

      if (!resolved || !resolved.found) {
        setNotFound(true);
        showToast({ type: 'error', title: t.trust.trackerNotFound });
      } else {
        setResult(resolved);
        showToast({
          type: 'success',
          title: `${resolved.firstName} · ${resolved.status}`,
          trackingId: resolved.id,
        });
      }
    } catch {
      setNotFound(true);
      showToast({ type: 'error', title: t.trust.trackerNotFound });
    } finally {
      setLoading(false);
    }
  };

  const pillarIcons = [LockKeyhole, Wallet, Building2];

  return (
    <RevealSection id="driver-trust" className="relative z-10 py-8 sm:py-12">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 space-y-6">
        {/* Trust Seal Header + 3 Pillars */}
        <div className="glass-card rounded-3xl p-5 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#141414]/10 dark:border-white/10 pb-5">
            <div className="flex items-center gap-3.5">
              <BrandLogo size="md" variant="dark" />
              <div>
                <div className="text-xs font-bold text-[#141414]/65 dark:text-[#C0F11C] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#141414] dark:text-[#C0F11C]" />
                  <span>{t.trust.sealTitle}</span>
                </div>
                <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#141414] dark:text-white mt-0.5">
                  {t.trust.heading}
                </h2>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-[#141414]/70 dark:text-white/75 max-w-md leading-relaxed">
              {t.trust.subheading}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {t.trust.pillars.map((pillar, idx) => {
              const Icon = pillarIcons[idx] || ShieldCheck;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-white/75 dark:bg-white/[0.05] border border-[#141414]/8 dark:border-white/10 p-4 space-y-2"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#C0F11C]/35 dark:bg-[#C0F11C] flex items-center justify-center text-[#141414]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-[#141414] dark:text-white">{pillar.title}</h3>
                  <p className="text-xs sm:text-sm text-[#141414]/70 dark:text-white/75 leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* 3 Driver Testimonials */}
          <div className="space-y-3 pt-2">
            <div className="text-xs font-bold text-[#141414]/65 dark:text-[#C0F11C]">
              {t.trust.testimonialsTitle}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {t.trust.testimonials.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-[#141414]/[0.03] dark:bg-white/[0.04] border border-[#141414]/8 dark:border-white/10 p-4 flex flex-col justify-between gap-3"
                >
                  <p className="text-xs sm:text-sm text-[#141414]/85 dark:text-white/85 leading-relaxed">
                    “{item.quote}”
                  </p>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#141414]/65 dark:text-white/65 border-t border-[#141414]/8 dark:border-white/10 pt-2.5">
                    <span className="font-bold text-[#141414] dark:text-[#C0F11C]">{item.name}</span>
                    <span>
                      {item.vehicle} · {item.area}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Privacy-Safe Tracking ID Checker */}
        <div className="glass-lime rounded-3xl p-5 sm:p-7">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-5 space-y-1.5">
              <h3 className="font-display font-extrabold text-lg sm:text-xl text-[#141414] dark:text-white">
                {t.trust.trackerTitle}
              </h3>
              <p className="text-xs sm:text-sm text-[#141414]/75 dark:text-white/75 leading-relaxed">
                {t.trust.trackerSubtitle}
              </p>
            </div>

            <div className="lg:col-span-7 space-y-3">
              <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-[#141414]/50 dark:text-[#C0F11C]/80 absolute top-1/2 -translate-y-1/2 left-3.5 pointer-events-none" />
                  <input
                    type="text"
                    dir="ltr"
                    value={trackingInput}
                    onChange={(e) => setTrackingInput(e.target.value)}
                    placeholder={t.trust.trackerPlaceholder}
                    className="w-full min-w-0 min-h-[44px] pl-10 pr-4 rounded-xl bg-white border border-[#141414]/15 text-sm font-mono text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#141414] dark:focus:ring-[#C0F11C]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="min-h-[44px] px-5 rounded-xl bg-[#141414] dark:bg-[#C0F11C] hover:bg-[#242424] dark:hover:bg-[#aee008] text-[#C0F11C] dark:text-[#141414] font-bold text-sm whitespace-nowrap transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loading ? t.trust.trackerChecking : t.trust.trackerBtn}
                </button>
              </form>

              {notFound && (
                <div className="rounded-xl bg-white/90 dark:bg-red-950/80 border border-red-300 dark:border-red-500/40 px-4 py-2.5 text-xs sm:text-sm font-medium text-red-700 dark:text-red-300">
                  {t.trust.trackerNotFound}
                </div>
              )}

              {result && (
                <div className="rounded-2xl bg-white/95 dark:bg-[#141414]/90 border border-[#141414]/12 dark:border-[#C0F11C]/35 p-4 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  <div>
                    <div className="text-[#141414]/55 dark:text-white/60">{t.trust.trackerLabels.driver}</div>
                    <div className="font-bold text-[#141414] dark:text-white mt-0.5">{result.firstName}</div>
                  </div>
                  <div>
                    <div className="text-[#141414]/55 dark:text-white/60">{t.trust.trackerLabels.vehicle}</div>
                    <div className="font-bold text-[#141414] dark:text-white mt-0.5">{result.vehicle}</div>
                  </div>
                  <div>
                    <div className="text-[#141414]/55 dark:text-white/60">{t.trust.trackerLabels.city}</div>
                    <div className="font-bold text-[#141414] dark:text-white mt-0.5">{result.city}</div>
                  </div>
                  <div>
                    <div className="text-[#141414]/55 dark:text-white/60">{t.trust.trackerLabels.license}</div>
                    <div className="font-bold text-[#141414] dark:text-white mt-0.5">{result.licenseType}</div>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <div className="text-[#141414]/55 dark:text-white/60">{t.trust.trackerLabels.status}</div>
                    <div className="font-bold text-[#141414] dark:text-[#C0F11C] mt-0.5">{result.status}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </RevealSection>
  );
};
