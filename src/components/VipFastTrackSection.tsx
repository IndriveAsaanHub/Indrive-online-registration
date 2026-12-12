import React, { useState } from 'react';
import {
  ArrowUpRight,
  Bike,
  Car,
  CheckCircle2,
  Clock,
  Crown,
  Gift,
  MessageCircle,
} from 'lucide-react';
import { Dictionary, Lang } from '../i18n/dictionary';
import { VehicleType, VipFastTrackSettings, VipServiceType } from '../types';
import { useToast } from './ToastProvider';

import { dispatchVipToSheetWebhook } from '../utils/sheetWebhook';

interface VipFastTrackSectionProps {
  lang: Lang;
  t: Dictionary;
  whatsappNumber: string;
  vipSettings?: VipFastTrackSettings;
}

function normalizePhoneForSheet(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (/^03\d{9}$/.test(digits)) return `92${digits.slice(1)}`;
  if (/^923\d{9}$/.test(digits)) return digits;
  if (/^3\d{9}$/.test(digits)) return `92${digits}`;
  if (digits.length >= 10 && digits.length <= 15) return digits;
  return null;
}

export const VipFastTrackSection: React.FC<VipFastTrackSectionProps> = ({
  lang,
  t,
  whatsappNumber,
  vipSettings,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicle, setVehicle] = useState<VehicleType>('Bike');
  const [service, setService] = useState<VipServiceType>('new_id');
  const [errorMsg, setErrorMsg] = useState('');
  const [bookedToken, setBookedToken] = useState('');
  const [bookedWaUrl, setBookedWaUrl] = useState('');
  const [sheetSyncedFlag, setSheetSyncedFlag] = useState(false);

  const { showToast } = useToast();
  const copy = t.vipFastTrack;

  if (vipSettings && vipSettings.enabled === false) {
    return null;
  }

  const activeHeadline = vipSettings?.headline?.trim() || copy.headline;
  const activeUrgency = vipSettings?.urgencyLine?.trim() || copy.urgencyLine;
  const activeSubmitText = vipSettings?.submitButtonText?.trim() || copy.submitBtn;

  const selectedVehicleLabel =
    copy.vehicles.find((v) => v.id === vehicle)?.label || vehicle;
  const selectedServiceLabel =
    copy.services.find((s) => s.id === service)?.label || service;

  const persistAndSyncVipBooking = async (
    token: string,
    cleanName: string,
    cleanPhone: string,
    selectedVehicle: VehicleType,
    selectedService: VipServiceType,
    serviceLabelText: string
  ) => {
    try {
      const fb = await import('../firebase');
      let handledByServer = false;

      if (!fb.isStaticHosting()) {
        try {
          const res = await fetch('/api/indrive/vip-book', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: token,
              name: cleanName,
              phone: cleanPhone,
              vehicle: selectedVehicle,
              service: selectedService,
            }),
          });
          const ct = res.headers.get('content-type') || '';
          if (ct.includes('application/json') && res.ok) {
            handledByServer = true;
            const data = await res.json();
            if (data.sheetAutoSent || data.sheetSynced) {
              setSheetSyncedFlag(true);
            }
          }
        } catch {
          // Fall back to direct Firestore + Apps Script / Google Form dispatch
        }
      }

      if (!handledByServer) {
        let sheetAutoSent = false;
        const webhookUrl = (vipSettings?.sheetWebhookUrl || '').trim();
        const shouldAutoSync = (vipSettings?.autoSyncSheet ?? true) && Boolean(webhookUrl);

        if (shouldAutoSync) {
          try {
            sheetAutoSent = await dispatchVipToSheetWebhook(webhookUrl, {
              id: token,
              token,
              name: cleanName,
              phone: cleanPhone,
              vehicle: selectedVehicle,
              service: selectedService,
              serviceLabel: serviceLabelText,
              status: 'Booked (Pending Office Visit)',
              source: 'inDrive AsaanHub VIP Fast-Track',
              createdAt: new Date().toISOString(),
            });
            if (sheetAutoSent) {
              setSheetSyncedFlag(true);
            }
          } catch {
            // Non-blocking: booking still saves to Firestore below
          }
        }

        await fb.createVipBookingFirestore({
          id: token,
          name: cleanName,
          phone: cleanPhone,
          vehicle: selectedVehicle,
          service: selectedService,
          sheetAutoSent,
        });
      }
    } catch {
      // Non-blocking persistence
    }
  };

  const triggerWhatsAppRedirect = (url: string) => {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  const handleBookVipSlot = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSheetSyncedFlag(false);

    const cleanName = name.trim().slice(0, 80);
    const cleanPhoneRaw = phone.trim();
    const normalizedPhone = normalizePhoneForSheet(cleanPhoneRaw);

    if (cleanName.length < 2) {
      setErrorMsg(copy.errorName);
      showToast({ type: 'error', title: copy.errorName });
      return;
    }

    if (!normalizedPhone) {
      setErrorMsg(copy.errorPhone);
      showToast({ type: 'error', title: copy.errorPhone });
      return;
    }

    const token = `VIP-${Math.floor(1000 + Math.random() * 9000)}`;
    const cleanPhoneTarget = whatsappNumber.replace(/[^\d]/g, '') || '923001234567';

    const messageText =
      lang === 'ur'
        ? `السلام علیکم! مجھے VIP Fast-Track ٹوکن (${token}) بُک کروانا ہے اور آفس گفٹ کلیم کرنا ہے 🎁\n• نام: ${cleanName}\n• موبائل نمبر: ${cleanPhoneRaw}\n• گاڑی کی قسم: ${selectedVehicleLabel}\n• کام: ${selectedServiceLabel}`
        : `Assalam-o-Alaikum! Mujhe VIP Fast-Track Token (${token}) book karwana hai & Office Gift claim karna hai 🎁\n• Naam: ${cleanName}\n• Mobile Number: ${cleanPhoneRaw}\n• Gari ki Qisam: ${selectedVehicleLabel}\n• Kaam: ${selectedServiceLabel}`;

    const waUrl = `https://wa.me/${cleanPhoneTarget}?text=${encodeURIComponent(messageText)}`;

    setBookedToken(token);
    setBookedWaUrl(waUrl);

    showToast({
      type: 'success',
      title: copy.successTitle,
      message: `${cleanName} · ${selectedVehicleLabel} · ${selectedServiceLabel}`,
      trackingId: token,
    });

    void persistAndSyncVipBooking(
      token,
      cleanName,
      normalizedPhone,
      vehicle,
      service,
      selectedServiceLabel
    );
    triggerWhatsAppRedirect(waUrl);
  };

  return (
    <section
      id="vip-fast-track"
      aria-label="VIP Fast-Track Token Booking"
      className="relative z-10 pt-4 sm:pt-6 pb-2"
    >
      <div className="max-w-6xl mx-auto px-3 sm:px-6">
        <div className="rounded-3xl bg-[#141414] dark:bg-[#161a11] border border-[#C0F11C]/45 shadow-lg p-4 sm:p-6 lg:p-7 text-white">
          {/* Kicker & Headline */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 border-b border-white/12 pb-4">
            <div className="space-y-1.5 max-w-3xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#C0F11C]">
                <Crown className="w-4 h-4 shrink-0" />
                <span>{copy.kicker}</span>
              </div>
              <h2 className="font-display font-extrabold text-lg sm:text-2xl lg:text-[1.65rem] leading-snug text-white text-balance">
                {activeHeadline}
              </h2>
              <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                {activeUrgency}
              </p>
            </div>

            <div className="hidden lg:flex items-center gap-2 text-xs font-semibold text-[#C0F11C]/90 shrink-0">
              <Clock className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">Priority Desk · 10:00 AM – 7:00 PM</span>
            </div>
          </div>

          {bookedToken ? (
            <div className="pt-4 sm:pt-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-[#C0F11C] font-bold text-sm sm:text-base">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>{copy.successTitle}</span>
                </div>
                <p className="text-xs sm:text-sm text-white/80 max-w-2xl">
                  {copy.successSub}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-white/75">
                  <span>
                    {copy.tokenLabel}:{' '}
                    <strong className="font-mono text-sm text-[#C0F11C]">{bookedToken}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{name}</span>
                  <span aria-hidden="true">·</span>
                  <span dir="ltr" className="font-mono">
                    {phone}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedVehicleLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedServiceLabel}</span>
                  {sheetSyncedFlag && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#C0F11C] font-semibold">Sheet Synced</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                <a
                  href={bookedWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>{copy.whatsappOpenBtn}</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0" />
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setBookedToken('');
                    setBookedWaUrl('');
                    setName('');
                    setPhone('');
                    setSheetSyncedFlag(false);
                  }}
                  className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copy.bookAnotherBtn}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleBookVipSlot} className="pt-4 sm:pt-5 space-y-4">
              {/* Separated Name, Mobile Number, Vehicle Type, Service */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end">
                {/* Field 1: Naam */}
                <div className="lg:col-span-3 min-w-0">
                  <label
                    htmlFor="vip-name-input"
                    className="block text-xs font-bold text-white/90 mb-1.5"
                  >
                    {copy.nameLabel} *
                  </label>
                  <input
                    id="vip-name-input"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder={copy.namePlaceholder}
                    className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-white border border-white/20 text-sm text-[#141414] placeholder:text-[#141414]/45 focus:outline-none focus:ring-2 focus:ring-[#C0F11C]"
                  />
                </div>

                {/* Field 2: Mobile Number */}
                <div className="lg:col-span-3 min-w-0">
                  <label
                    htmlFor="vip-phone-input"
                    className="block text-xs font-bold text-white/90 mb-1.5"
                  >
                    {copy.phoneLabel} *
                  </label>
                  <input
                    id="vip-phone-input"
                    type="tel"
                    dir="ltr"
                    inputMode="tel"
                    required
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder={copy.phonePlaceholder}
                    className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-white border border-white/20 text-sm font-mono text-[#141414] placeholder:text-[#141414]/45 focus:outline-none focus:ring-2 focus:ring-[#C0F11C]"
                  />
                </div>

                {/* Field 3: Gari ki Qisam */}
                <div className="lg:col-span-3 min-w-0">
                  <span className="block text-xs font-bold text-white/90 mb-1.5">
                    {copy.vehicleLabel}
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {copy.vehicles.map((v) => {
                      const active = vehicle === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setVehicle(v.id)}
                          className={`min-h-[44px] px-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 border transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-[#C0F11C] text-[#141414] border-[#C0F11C]'
                              : 'bg-white/10 text-white border-white/15 hover:bg-white/15'
                          }`}
                        >
                          {v.id === 'Bike' && <Bike className="w-3.5 h-3.5 shrink-0" />}
                          {v.id === 'Car' && <Car className="w-3.5 h-3.5 shrink-0" />}
                          <span>{v.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Field 4: Kaam kya hai? */}
                <div className="lg:col-span-3 min-w-0">
                  <span className="block text-xs font-bold text-white/90 mb-1.5">
                    {copy.serviceLabel}
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {copy.services.map((s) => {
                      const active = service === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setService(s.id)}
                          className={`min-h-[44px] px-1.5 rounded-xl text-[11px] font-bold inline-flex items-center justify-center text-center border transition-colors whitespace-nowrap truncate cursor-pointer ${
                            active
                              ? 'bg-[#C0F11C] text-[#141414] border-[#C0F11C]'
                              : 'bg-white/10 text-white border-white/15 hover:bg-white/15'
                          }`}
                        >
                          <span className="truncate">{s.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-red-950/80 border border-red-400/50 px-3.5 py-2 text-xs font-semibold text-red-200">
                  {errorMsg}
                </div>
              )}

              {/* Bottom CTA Strip */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="inline-flex items-center gap-2 text-xs text-white/75">
                  <Gift className="w-4 h-4 text-[#C0F11C] shrink-0" />
                  <span>{copy.perksLine}</span>
                </div>

                <button
                  type="submit"
                  className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-2xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-[13px] sm:text-base inline-flex items-center justify-center gap-2 shadow-md transition-colors sm:whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{activeSubmitText}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
