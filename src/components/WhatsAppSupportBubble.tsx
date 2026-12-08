import React, { useState } from 'react';
import { Languages, MessageCircle, Search, X } from 'lucide-react';
import { Dictionary, Lang } from '../i18n/dictionary';
import { TrackingLookupResult } from '../types';
import { BrandLogo } from './BrandLogo';
import { useToast } from './ToastProvider';

interface WhatsAppSupportBubbleProps {
  lang: Lang;
  onToggleLang: () => void;
  t: Dictionary;
  whatsappNumber: string;
}

export const WhatsAppSupportBubble: React.FC<WhatsAppSupportBubbleProps> = ({
  lang,
  onToggleLang,
  t,
  whatsappNumber,
}) => {
  const [open, setOpen] = useState(false);
  const [selectedTopicId, setSelectedTopicId] = useState<'registration' | 'unblock' | 'topup'>(
    'registration'
  );
  const [trackCode, setTrackCode] = useState('');
  const [trackResult, setTrackResult] = useState<TrackingLookupResult | null>(null);
  const [trackNotFound, setTrackNotFound] = useState(false);
  const [note, setNote] = useState('');

  const { showToast } = useToast();

  const activeTopic =
    t.bubble.topics.find((item) => item.id === selectedTopicId) || t.bubble.topics[0];

  const handleInlineTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = trackCode.trim().toUpperCase();
    if (!clean) return;
    setTrackResult(null);
    setTrackNotFound(false);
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
          // Fall through to Firestore lookup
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
            city: 'Lahore',
            licenseType: `${participant.ridesCompleted}/${participant.targetRides} Rides`,
            status: participant.status,
          };
        }
      }

      if (resolved && resolved.found) {
        setTrackResult(resolved);
        showToast({
          type: 'success',
          title: `${resolved.firstName} · ${resolved.status}`,
          trackingId: resolved.id,
        });
      } else {
        setTrackNotFound(true);
        showToast({ type: 'error', title: t.trust.trackerNotFound });
      }
    } catch {
      setTrackNotFound(true);
      showToast({ type: 'error', title: t.trust.trackerNotFound });
    }
  };

  const handoffMessage = [
    `inDrive AsaanHub (${activeTopic.label})`,
    trackResult ? `Tracking: ${trackResult.id} (${trackResult.status})` : '',
    note.trim() ? `Note: ${note.trim()}` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  const waHandoffUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    handoffMessage
  )}`;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3" dir={t.dir}>
      {open && (
        <div className="w-[calc(100vw-2rem)] max-w-sm rounded-3xl bg-white dark:bg-[#181818] border border-[#141414]/15 dark:border-[#C0F11C]/30 shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-[#141414] text-white px-4 py-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandLogo size="sm" variant="light" />
              <div className="min-w-0">
                <div className="font-bold text-sm truncate">{t.bubble.headerTitle}</div>
                <div className="text-[11px] text-[#C0F11C] truncate">
                  {t.bubble.headerSub}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onToggleLang}
                className="min-h-[36px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#C0F11C] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Languages className="w-3.5 h-3.5" />
                <span>{lang === 'ur' ? 'Roman' : 'اردو'}</span>
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close support chat"
                className="min-h-[36px] min-w-[36px] rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Drawer Body */}
          <div className="p-4 space-y-3.5 max-h-[68vh] overflow-y-auto bg-[#fafcf6] dark:bg-[#141414]">
            <p className="text-xs text-[#141414]/80 dark:text-white/80 leading-relaxed">
              {t.bubble.welcomeMsg}
            </p>

            {/* 3 Instant-Answer Topic Buttons */}
            <div className="flex flex-wrap gap-1.5">
              {t.bubble.topics.map((topic) => {
                const active = selectedTopicId === topic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setSelectedTopicId(topic.id)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414] border-[#141414] dark:border-[#C0F11C]'
                        : 'bg-white dark:bg-[#222222] text-[#141414] dark:text-white border-[#141414]/15 dark:border-white/15 hover:bg-[#141414]/5 dark:hover:bg-white/10'
                    }`}
                  >
                    {topic.label}
                  </button>
                );
              })}
            </div>

            {/* Instant Answer Card */}
            <div className="rounded-2xl bg-white dark:bg-[#1f1f1f] border border-[#141414]/10 dark:border-white/15 p-3 text-xs text-[#141414] dark:text-white/90 leading-relaxed">
              {activeTopic.answer}
            </div>

            {/* Inline Live Tracking ID Checker (especially helpful on ID Status / Unblock) */}
            {selectedTopicId === 'unblock' && (
              <div className="space-y-2">
                <label className="block text-[11px] font-bold text-[#141414]/75 dark:text-[#C0F11C]">
                  {t.bubble.trackerPrompt}
                </label>
                <form onSubmit={handleInlineTrack} className="flex gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-3.5 h-3.5 text-[#141414]/45 dark:text-[#C0F11C] absolute top-1/2 -translate-y-1/2 left-2.5 pointer-events-none" />
                    <input
                      type="text"
                      dir="ltr"
                      value={trackCode}
                      onChange={(e) => setTrackCode(e.target.value)}
                      placeholder={t.bubble.trackerPlaceholder}
                      className="w-full min-w-0 min-h-[38px] pl-8 pr-2.5 rounded-xl bg-white border border-[#141414]/15 text-xs font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[38px] px-3 rounded-xl bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414] text-xs font-bold cursor-pointer"
                  >
                    {t.bubble.trackerBtn}
                  </button>
                </form>
                {trackResult && (
                  <div className="rounded-xl bg-[#C0F11C]/25 dark:bg-[#C0F11C]/15 border border-[#141414]/15 dark:border-[#C0F11C]/40 px-3 py-2 text-[11px] font-semibold text-[#141414] dark:text-[#C0F11C]">
                    {trackResult.id} · {trackResult.firstName} · {trackResult.status}
                  </div>
                )}
                {trackNotFound && (
                  <div className="text-[11px] font-semibold text-red-600 dark:text-red-400">
                    {t.trust.trackerNotFound}
                  </div>
                )}
              </div>
            )}

            {/* Custom Note */}
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#141414]/75 dark:text-white/80">
                {t.bubble.noteLabel}
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.bubble.notePlaceholder}
                className="w-full min-w-0 min-h-[40px] px-3 rounded-xl bg-white border border-[#141414]/15 text-xs"
              />
            </div>

            <a
              href={waHandoffUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t.bubble.whatsappCta}</span>
            </a>
          </div>
        </div>
      )}

      {/* Floating Launcher */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open WhatsApp Driver Support"
        className="min-h-[52px] pl-2.5 pr-4 py-2 rounded-2xl bg-[#141414] hover:bg-[#222222] text-white shadow-xl border border-[#C0F11C]/40 inline-flex items-center gap-2.5 transition-transform active:scale-95 cursor-pointer"
      >
        <BrandLogo size="sm" variant="light" />
        <div className="text-start">
          <div className="text-xs font-extrabold text-[#C0F11C] leading-none">
            {t.bubble.launcherLabel}
          </div>
          <div className="text-[10px] text-white/75 leading-tight mt-0.5">
            WhatsApp
          </div>
        </div>
        <MessageCircle className="w-4 h-4 text-[#C0F11C]" />
      </button>
    </div>
  );
};
