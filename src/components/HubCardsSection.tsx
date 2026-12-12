import React, { useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MessageCircle,
} from 'lucide-react';
import { Dictionary, Lang } from '../i18n/dictionary';
import { RevealSection } from './RevealSection';
import { useToast } from './ToastProvider';

interface HubCardsSectionProps {
  lang: Lang;
  t: Dictionary;
  whatsappNumber: string;
  officeNames?: string[];
}

export const HubCardsSection: React.FC<HubCardsSectionProps> = ({
  lang,
  t,
  whatsappNumber,
  officeNames,
}) => {
  const availableTopupOffices =
    officeNames && officeNames.length > 0 ? officeNames : t.hub.topupCard.offices;

  const [topupOpen, setTopupOpen] = useState(false);
  const [topupName, setTopupName] = useState('');
  const [topupPhone, setTopupPhone] = useState('');
  const [topupOffice, setTopupOffice] = useState(availableTopupOffices[0]);
  const [topupIssue, setTopupIssue] = useState('');
  const [topupError, setTopupError] = useState('');
  const [topupSubmitting, setTopupSubmitting] = useState(false);
  const [topupTicketId, setTopupTicketId] = useState('');

  const { showToast } = useToast();

  const handleTopupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTopupError('');
    if (!topupName.trim() || !topupPhone.trim()) {
      setTopupError(t.errors.requiredFields);
      showToast({ type: 'error', title: t.errors.requiredFields });
      return;
    }
    setTopupSubmitting(true);
    try {
      let trackingId = '';
      const fb = await import('../firebase');
      if (!fb.isStaticHosting()) {
        try {
          const res = await fetch('/api/indrive/topup-resolve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: topupName,
              phone: topupPhone,
              office: topupOffice,
              issue: topupIssue,
            }),
          });
          const ct = res.headers.get('content-type') || '';
          if (ct.includes('application/json')) {
            const data = await res.json();
            if (!res.ok) {
              const msg = data.error || t.errors.submitFailed;
              setTopupError(msg);
              showToast({ type: 'error', title: t.errors.submitFailed, message: msg });
              return;
            }
            trackingId = String(data.trackingId || '');
          }
        } catch {
          // Fall through to Firestore
        }
      }

      if (!trackingId) {
        trackingId = fb.generateTrackingId('TOP');
        await fb.createTopupRequestFirestore({
          id: trackingId,
          name: topupName,
          phone: topupPhone,
          office: topupOffice,
          issue: topupIssue,
        });
      }

      setTopupTicketId(trackingId);
      showToast({
        type: 'success',
        title: t.hub.topupCard.successTitle,
        message: topupOffice,
        trackingId,
      });
    } catch {
      setTopupError(t.errors.submitFailed);
      showToast({ type: 'error', title: t.errors.submitFailed });
    } finally {
      setTopupSubmitting(false);
    }
  };

  const topupWaUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    lang === 'ur'
      ? `السلام علیکم! ٹاپ اپ آفس بُکنگ (${topupTicketId}) | نام: ${topupName} | آفس: ${topupOffice} (اصلی شناختی کارڈ ہمراہ ہوگا)`
      : `Assalam-o-Alaikum! Top-Up Office Booking (${topupTicketId}) | Name: ${topupName} | Office: ${topupOffice} (Bringing Original CNIC)`
  )}`;

  return (
    <RevealSection id="hub-cards" className="relative z-10 py-8 sm:py-12">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 space-y-6">
        <div className="space-y-1.5">
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#141414] dark:text-white">
            {t.hub.sectionTitle}
          </h2>
          <p className="text-sm sm:text-base text-[#141414]/70 dark:text-white/75">
            {t.hub.sectionSubtitle}
          </p>
        </div>

        {/* Top-Up Issue Resolver */}
        <div className="glass-lime rounded-3xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2.5 max-w-3xl">
              <div className="text-xs font-bold text-[#141414]/70 dark:text-[#C0F11C] flex items-center gap-1.5">
                <Banknote className="w-4 h-4 text-[#141414] dark:text-[#C0F11C]" />
                <span>{t.hub.topupCard.kicker}</span>
              </div>
              <h3 className="font-display font-extrabold text-xl sm:text-2xl text-[#141414] dark:text-white">
                {t.hub.topupCard.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#141414]/80 dark:text-white/80 leading-relaxed">
                {t.hub.topupCard.subtitle}
              </p>
              <p className="text-xs sm:text-sm font-medium text-[#141414] dark:text-white/95 leading-relaxed">
                {t.hub.topupCard.explanation}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-bold text-[#141414] dark:text-white">
                <span className="inline-flex items-center gap-1.5 bg-white/85 dark:bg-[#141414]/90 border border-[#141414]/15 dark:border-[#C0F11C]/35 rounded-xl px-3 py-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-[#C0F11C] shrink-0" />
                  <span>{t.hub.topupCard.cnicWarning}</span>
                </span>
                <span className="text-[#141414]/75 dark:text-white/75">{t.hub.topupCard.officesNotice}</span>
              </div>
            </div>

            <div className="shrink-0">
              <button
                type="button"
                onClick={() => setTopupOpen((prev) => !prev)}
                className="w-full lg:w-auto min-h-[48px] px-6 rounded-2xl bg-[#141414] dark:bg-[#C0F11C] hover:bg-[#242424] dark:hover:bg-[#aee008] text-[#C0F11C] dark:text-[#141414] font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>
                  {topupOpen
                    ? t.hub.topupCard.closeBookingBtn
                    : t.hub.topupCard.toggleBookingBtn}
                </span>
                {topupOpen ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {topupOpen && (
            <div className="border-t border-[#141414]/12 dark:border-white/15 pt-5">
              {topupTicketId ? (
                <div className="rounded-2xl bg-[#141414] border border-transparent dark:border-[#C0F11C]/30 text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-[#C0F11C] font-bold text-sm flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5" />
                      <span>{t.hub.topupCard.successTitle}</span>
                    </div>
                    <div className="font-mono font-bold text-lg">{topupTicketId}</div>
                    <div className="text-xs text-white/75">{topupOffice}</div>
                  </div>
                  <a
                    href={topupWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-5 rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{t.hub.topupCard.whatsappBtn}</span>
                  </a>
                </div>
              ) : (
                <form
                  onSubmit={handleTopupSubmit}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
                >
                  <div className="min-w-0">
                    <label className="block text-xs font-bold text-[#141414] dark:text-white/90 mb-1.5">
                      {t.hub.topupCard.nameLabel} *
                    </label>
                    <input
                      type="text"
                      required
                      value={topupName}
                      onChange={(e) => setTopupName(e.target.value)}
                      className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-white border border-[#141414]/15 text-sm text-[#141414]"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs font-bold text-[#141414] dark:text-white/90 mb-1.5">
                      {t.hub.topupCard.phoneLabel} *
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      required
                      value={topupPhone}
                      onChange={(e) => setTopupPhone(e.target.value)}
                      placeholder="03001234567"
                      className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-white border border-[#141414]/15 text-sm font-mono text-[#141414]"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs font-bold text-[#141414] dark:text-white/90 mb-1.5">
                      {t.hub.topupCard.officeLabel}
                    </label>
                    <select
                      value={
                        availableTopupOffices.includes(topupOffice)
                          ? topupOffice
                          : availableTopupOffices[0]
                      }
                      onChange={(e) => setTopupOffice(e.target.value)}
                      className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-white border border-[#141414]/15 text-sm text-[#141414]"
                    >
                      {availableTopupOffices.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs font-bold text-[#141414] dark:text-white/90 mb-1.5">
                      {t.hub.topupCard.issueLabel}
                    </label>
                    <input
                      type="text"
                      value={topupIssue}
                      onChange={(e) => setTopupIssue(e.target.value)}
                      placeholder={t.hub.topupCard.issuePlaceholder}
                      className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-white border border-[#141414]/15 text-sm text-[#141414]"
                    />
                  </div>

                  {topupError && (
                    <div className="sm:col-span-2 lg:col-span-4 rounded-xl bg-red-50 dark:bg-red-950/70 border border-red-200 dark:border-red-500/40 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-300">
                      {topupError}
                    </div>
                  )}

                  <div className="sm:col-span-2 lg:col-span-4">
                    <button
                      type="submit"
                      disabled={topupSubmitting}
                      className="w-full sm:w-auto min-h-[44px] px-6 rounded-xl bg-[#141414] dark:bg-[#C0F11C] hover:bg-[#242424] dark:hover:bg-[#aee008] text-[#C0F11C] dark:text-[#141414] font-bold text-sm transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {topupSubmitting ? t.hub.topupCard.submitting : t.hub.topupCard.submit}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </RevealSection>
  );
};
