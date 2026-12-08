import React, { useState } from 'react';
import { Award, CheckCircle2, Gift, MessageCircle, Sparkles } from 'lucide-react';
import { Dictionary, Lang } from '../i18n/dictionary';
import { PublicChallengeParticipant, VehicleType } from '../types';
import { BrandLogo } from './BrandLogo';
import { RevealSection } from './RevealSection';
import { useToast } from './ToastProvider';

interface RefreshChallengeSectionProps {
  lang: Lang;
  t: Dictionary;
  whatsappNumber: string;
  participants: PublicChallengeParticipant[];
  onEnrolled: (participant: PublicChallengeParticipant) => void;
}

export const RefreshChallengeSection: React.FC<RefreshChallengeSectionProps> = ({
  lang,
  t,
  whatsappNumber,
  participants,
  onEnrolled,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicle, setVehicle] = useState<VehicleType>('Bike');
  const [weeklyRides, setWeeklyRides] = useState('40');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successId, setSuccessId] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const { showToast } = useToast();

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !phone.trim()) {
      setError(t.errors.requiredFields);
      showToast({ type: 'error', title: t.errors.requiredFields });
      return;
    }
    setSubmitting(true);
    try {
      let trackingId = '';
      let participantPublic: PublicChallengeParticipant | null = null;
      const fb = await import('../firebase');
      if (!fb.isStaticHosting()) {
        try {
          const res = await fetch('/api/indrive/refresh-apply', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name,
              phone,
              vehicle,
              weeklyRides: Number(weeklyRides || 0),
            }),
          });
          const ct = res.headers.get('content-type') || '';
          if (ct.includes('application/json')) {
            const data = await res.json();
            if (!res.ok) {
              const msg = data.error || t.errors.submitFailed;
              setError(msg);
              showToast({ type: 'error', title: t.errors.submitFailed, message: msg });
              return;
            }
            trackingId = String(data.trackingId || '');
            participantPublic = data.participantPublic || null;
          }
        } catch {
          // Fall through to Firestore
        }
      }

      if (!trackingId) {
        trackingId = fb.generateTrackingId('REF');
        participantPublic = await fb.createChallengeParticipantFirestore({
          id: trackingId,
          firstName: name,
          vehicle,
          ridesCompleted: Math.min(20, Math.round(Number(weeklyRides || 0) / 4)),
        });
      }

      setSuccessId(trackingId);
      showToast({
        type: 'success',
        title: t.challenge.successTitle,
        message: `${name.trim()} · ${vehicle}`,
        trackingId,
      });
      if (participantPublic) {
        onEnrolled(participantPublic);
      }
    } catch {
      setError(t.errors.submitFailed);
      showToast({ type: 'error', title: t.errors.submitFailed });
    } finally {
      setSubmitting(false);
    }
  };

  const waChallengeUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    lang === 'ur'
      ? `السلام علیکم! میں 2 ہفتے میں 100 رائیڈز ریفریش چیلنج میں شامل ہو گیا ہوں۔ کوڈ: ${successId} | نام: ${name}`
      : `Assalam-o-Alaikum! Main 2-Week 100-Rides Refresh Challenge mein enroll ho gaya hun. Code: ${successId} | Name: ${name}`
  )}`;

  return (
    <RevealSection id="refresh-challenge" className="relative z-10 py-8 sm:py-12">
      <div className="max-w-6xl mx-auto px-3 sm:px-6">
        <div className="rounded-3xl bg-[#141414] text-white p-5 sm:p-8 lg:p-10 shadow-2xl border border-white/10 dark:border-[#C0F11C]/25 space-y-8">
          {/* Header Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center gap-3">
                <BrandLogo size="md" variant="light" />
                <div>
                  <div className="text-xs font-bold text-[#C0F11C] flex items-center gap-1.5">
                    <Gift className="w-4 h-4 shrink-0" />
                    <span>{t.challenge.kicker}</span>
                  </div>
                  <h2 className="font-display font-extrabold text-xl sm:text-3xl tracking-tight text-white mt-0.5">
                    {t.challenge.title}
                  </h2>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-white/75 leading-relaxed max-w-2xl">
                {t.challenge.subtitle}
              </p>

              <ul className="space-y-2 pt-1">
                {t.challenge.highlights.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-white/90"
                  >
                    <Sparkles className="w-4 h-4 text-[#C0F11C] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5">
              <div className="relative rounded-2xl overflow-hidden border border-white/15 aspect-video bg-[#141414]">
                {!imgFailed ? (
                  <img
                    src={`${import.meta.env.BASE_URL}src/assets/images/refresh_challenge_banner_1795823872309.jpg`}
                    alt="inDrive AsaanHub 100 Rides Driver Gift Kit"
                    referrerPolicy="no-referrer"
                    decoding="async"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#141414] to-[#283312]">
                    <Award className="w-12 h-12 text-[#C0F11C]" />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Live Progress + Enrollment Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-white/10 pt-7">
            {/* Live Participants Progress */}
            <div className="lg:col-span-6 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm sm:text-base text-[#C0F11C]">
                  {t.challenge.liveFeedTitle}
                </h3>
                <span className="text-xs font-mono text-white/60">14 Days · 100 Rides</span>
              </div>

              <div className="space-y-3">
                {participants.map((p) => {
                  const pct = Math.min(
                    100,
                    Math.round((p.ridesCompleted / (p.targetRides || 100)) * 100)
                  );
                  return (
                    <div
                      key={p.id}
                      className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                        <div className="font-bold text-white flex items-center gap-2 min-w-0">
                          <span className="truncate">{p.firstName}</span>
                          <span className="text-white/50 font-normal">· {p.vehicle}</span>
                        </div>
                        <div className="font-mono text-xs text-[#C0F11C] shrink-0 tabular-nums">
                          {p.ridesCompleted}/{p.targetRides} {t.challenge.ridesUnit}
                        </div>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#C0F11C] transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-white/65">
                        <span className="font-mono">{p.id}</span>
                        <span className="font-semibold text-white/90">{p.status}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Enrollment Form */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-white dark:bg-[#1f1f1f] text-[#141414] dark:text-white border border-transparent dark:border-[#C0F11C]/25 p-5 sm:p-6 space-y-4">
                <h3 className="font-display font-extrabold text-lg text-[#141414] dark:text-white">
                  {t.challenge.enrollTitle}
                </h3>

                {successId ? (
                  <div className="rounded-2xl bg-[#141414] text-white p-5 space-y-3">
                    <div className="flex items-center gap-2 text-[#C0F11C] font-bold text-sm">
                      <CheckCircle2 className="w-5 h-5" />
                      <span>{t.challenge.successTitle}</span>
                    </div>
                    <div className="font-mono text-xl font-bold text-center bg-white/10 rounded-xl py-2.5 text-[#C0F11C]">
                      {successId}
                    </div>
                    <a
                      href={waChallengeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[44px] rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>{t.challenge.whatsappBtn}</span>
                    </a>
                  </div>
                ) : (
                  <form onSubmit={handleEnroll} className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="min-w-0">
                        <label className="block text-xs font-bold mb-1">
                          {t.challenge.nameLabel} *
                        </label>
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl border border-[#141414]/15 text-sm"
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="block text-xs font-bold mb-1">
                          {t.challenge.phoneLabel} *
                        </label>
                        <input
                          type="tel"
                          dir="ltr"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="03001234567"
                          className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl border border-[#141414]/15 text-sm font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="min-w-0">
                        <label className="block text-xs font-bold mb-1">
                          {t.challenge.vehicleLabel}
                        </label>
                        <select
                          value={vehicle}
                          onChange={(e) => setVehicle(e.target.value as VehicleType)}
                          className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl border border-[#141414]/15 text-sm bg-white"
                        >
                          <option value="Bike">Bike</option>
                          <option value="Rickshaw">Rickshaw</option>
                          <option value="Car">Car</option>
                        </select>
                      </div>
                      <div className="min-w-0">
                        <label className="block text-xs font-bold mb-1">
                          {t.challenge.weeklyRidesLabel}
                        </label>
                        <input
                          type="number"
                          dir="ltr"
                          min={0}
                          max={200}
                          value={weeklyRides}
                          onChange={(e) => setWeeklyRides(e.target.value)}
                          className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl border border-[#141414]/15 text-sm font-mono"
                        />
                      </div>
                    </div>

                    {error && (
                      <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">
                        {error}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full min-h-[48px] rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-sm transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {submitting ? t.challenge.submitting : t.challenge.submit}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </RevealSection>
  );
};
