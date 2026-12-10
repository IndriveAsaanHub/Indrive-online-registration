import React, { useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Bike,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileUp,
  MessageCircle,
  ShieldAlert,
} from 'lucide-react';
import { Dictionary, Lang } from '../i18n/dictionary';
import { VehicleType } from '../types';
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
  // Portrait Card 1: Registration State
  const [fullName, setFullName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [vehicle, setVehicle] = useState<VehicleType>('Bike');
  const [licenseType, setLicenseType] = useState<'Permanent' | 'Learner'>('Learner');
  const [city, setCity] = useState('Lahore');
  const [notes, setNotes] = useState('');
  const [cnicFile, setCnicFile] = useState('');
  const [vehicleDocsFile, setVehicleDocsFile] = useState('');
  const [licenseFile, setLicenseFile] = useState('');
  const [regError, setRegError] = useState('');
  const [regSubmitting, setRegSubmitting] = useState(false);
  const [regSuccessId, setRegSuccessId] = useState('');

  // Portrait Card 2: ID Unblock State
  const [blockReason, setBlockReason] = useState<
    'low_rating' | 'balance_hold' | 'doc_expiry' | 'duplicate_id' | 'selfie_blur'
  >('low_rating');
  const [unblockName, setUnblockName] = useState('');
  const [unblockPhone, setUnblockPhone] = useState('');
  const [unblockDetails, setUnblockDetails] = useState('');
  const [unblockError, setUnblockError] = useState('');
  const [unblockSubmitting, setUnblockSubmitting] = useState(false);
  const [unblockTicketId, setUnblockTicketId] = useState('');

  const availableTopupOffices =
    officeNames && officeNames.length > 0 ? officeNames : t.hub.topupCard.offices;

  // Landscape Card 3: Top-Up Resolver State
  const [topupOpen, setTopupOpen] = useState(false);
  const [topupName, setTopupName] = useState('');
  const [topupPhone, setTopupPhone] = useState('');
  const [topupOffice, setTopupOffice] = useState(availableTopupOffices[0]);
  const [topupIssue, setTopupIssue] = useState('');
  const [topupError, setTopupError] = useState('');
  const [topupSubmitting, setTopupSubmitting] = useState(false);
  const [topupTicketId, setTopupTicketId] = useState('');

  const { showToast } = useToast();

  const licenseRequired = vehicle === 'Bike' || vehicle === 'Car';
  const activeReason =
    t.hub.unblockCard.reasons.find((r) => r.id === blockReason) ||
    t.hub.unblockCard.reasons[0];

  const handleRegSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    if (!fullName.trim() || !whatsapp.trim()) {
      setRegError(t.errors.requiredFields);
      showToast({ type: 'error', title: t.errors.requiredFields });
      return;
    }
    const resolvedLicense = licenseRequired ? licenseType : 'Not Required';
    const resolvedLicenseFile = licenseRequired ? licenseFile : 'Not Required';
    setRegSubmitting(true);
    try {
      let trackingId = '';
      const fb = await import('../firebase');
      if (!fb.isStaticHosting()) {
        try {
          const res = await fetch('/api/indrive/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fullName,
              whatsapp,
              vehicle,
              licenseType: resolvedLicense,
              city,
              notes,
              cnicAttached: cnicFile,
              vehicleDocsAttached: vehicleDocsFile,
              licenseAttached: resolvedLicenseFile,
            }),
          });
          const ct = res.headers.get('content-type') || '';
          if (ct.includes('application/json')) {
            const data = await res.json();
            if (!res.ok) {
              const msg = data.error || t.errors.submitFailed;
              setRegError(msg);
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
        trackingId = fb.generateTrackingId('REG');
        await fb.createRegistrationFirestore({
          id: trackingId,
          fullName,
          whatsapp,
          vehicle,
          licenseType: resolvedLicense,
          city,
          notes,
          cnicAttached: cnicFile,
          vehicleDocsAttached: vehicleDocsFile,
          licenseAttached: resolvedLicenseFile,
        });
      }

      setRegSuccessId(trackingId);
      showToast({
        type: 'success',
        title: t.hub.regCard.successTitle,
        message: `${fullName.trim()} · ${vehicle}`,
        trackingId,
      });
    } catch {
      setRegError(t.errors.submitFailed);
      showToast({ type: 'error', title: t.errors.submitFailed });
    } finally {
      setRegSubmitting(false);
    }
  };

  const handleUnblockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnblockError('');
    if (!unblockName.trim() || !unblockPhone.trim()) {
      setUnblockError(t.errors.requiredFields);
      showToast({ type: 'error', title: t.errors.requiredFields });
      return;
    }
    setUnblockSubmitting(true);
    try {
      let trackingId = '';
      const fb = await import('../firebase');
      if (!fb.isStaticHosting()) {
        try {
          const res = await fetch('/api/indrive/unblock', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: unblockName,
              phone: unblockPhone,
              reason: blockReason,
              details: unblockDetails,
            }),
          });
          const ct = res.headers.get('content-type') || '';
          if (ct.includes('application/json')) {
            const data = await res.json();
            if (!res.ok) {
              const msg = data.error || t.errors.submitFailed;
              setUnblockError(msg);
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
        trackingId = fb.generateTrackingId('UNB');
        await fb.createUnblockRequestFirestore({
          id: trackingId,
          name: unblockName,
          phone: unblockPhone,
          reason: blockReason,
          details: unblockDetails,
        });
      }

      setUnblockTicketId(trackingId);
      showToast({
        type: 'success',
        title: t.hub.unblockCard.successTitle,
        message: activeReason.label,
        trackingId,
      });
    } catch {
      setUnblockError(t.errors.submitFailed);
      showToast({ type: 'error', title: t.errors.submitFailed });
    } finally {
      setUnblockSubmitting(false);
    }
  };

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

  const regWaUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    lang === 'ur'
      ? `السلام علیکم! میری inDrive رجسٹریشن مکمل ہو گئی ہے۔ کوڈ: ${regSuccessId} | نام: ${fullName} | سواری: ${vehicle} | شہر: ${city}`
      : `Assalam-o-Alaikum! Meri inDrive registration submit ho gayi hai. Code: ${regSuccessId} | Name: ${fullName} | Vehicle: ${vehicle} | City: ${city}`
  )}`;

  const unblockWaUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Assalam-o-Alaikum! ID Unblock Appeal (${unblockTicketId}) | Name: ${unblockName} | Blocked Number: ${unblockPhone} | Reason: ${activeReason.label}`
  )}`;

  const topupWaUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Assalam-o-Alaikum! Top-Up Office Booking (${topupTicketId}) | Name: ${topupName} | Office: ${topupOffice} (Bringing Original CNIC)`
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

        {/* 2 Portrait Cards Top */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Portrait Card 1: Driver Registration Form */}
          <div className="glass-card rounded-3xl p-5 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#141414]/65 dark:text-[#C0F11C]">
                {t.hub.regCard.kicker}
              </div>
              <h3 className="font-display font-extrabold text-xl sm:text-2xl text-[#141414] dark:text-white">
                {t.hub.regCard.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#141414]/70 dark:text-white/75">
                {t.hub.regCard.subtitle}
              </p>
            </div>

            {regSuccessId ? (
              <div className="rounded-2xl bg-[#141414] text-white p-5 sm:p-6 space-y-4 my-auto">
                <div className="flex items-center gap-2.5 text-[#C0F11C]">
                  <CheckCircle2 className="w-6 h-6 shrink-0" />
                  <h4 className="font-bold text-lg">{t.hub.regCard.successTitle}</h4>
                </div>
                <p className="text-xs sm:text-sm text-white/80">
                  {t.hub.regCard.successSub}
                </p>
                <div className="rounded-xl bg-white/10 px-4 py-3 font-mono font-bold text-xl text-[#C0F11C] tracking-wide text-center">
                  {regSuccessId}
                </div>
                <div className="flex flex-col gap-2.5">
                  <a
                    href={regWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{t.hub.regCard.whatsappConfirmBtn}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setRegSuccessId('');
                      setFullName('');
                      setWhatsapp('');
                      setNotes('');
                      setCnicFile('');
                      setVehicleDocsFile('');
                      setLicenseFile('');
                    }}
                    className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs transition-colors cursor-pointer"
                  >
                    {t.hub.regCard.registerAnother}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRegSubmit} className="space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-4">
                  {/* Name & WhatsApp First */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="min-w-0">
                      <label className="block text-xs font-bold text-[#141414] dark:text-white/90 mb-1.5">
                        {t.hub.regCard.fullName} *
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={t.hub.regCard.fullNamePlaceholder}
                        className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-white border border-[#141414]/15 text-sm text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#141414] dark:focus:ring-[#C0F11C]"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="block text-xs font-bold text-[#141414] dark:text-white/90 mb-1.5">
                        {t.hub.regCard.whatsapp} *
                      </label>
                      <input
                        type="tel"
                        dir="ltr"
                        required
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        placeholder={t.hub.regCard.whatsappPlaceholder}
                        className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-white border border-[#141414]/15 text-sm font-mono text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#141414] dark:focus:ring-[#C0F11C]"
                      />
                    </div>
                  </div>

                  {/* Vehicle Selector */}
                  <div>
                    <label className="block text-xs font-bold text-[#141414] dark:text-white/90 mb-1.5">
                      {t.hub.regCard.vehicleLabel}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {t.hub.regCard.vehicles.map((v) => {
                        const active = vehicle === v.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => setVehicle(v.id)}
                            className={`min-h-[44px] px-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414] border-[#141414] dark:border-[#C0F11C]'
                                : 'bg-white dark:bg-[#222222] text-[#141414] dark:text-white border-[#141414]/15 dark:border-white/15 hover:bg-[#141414]/5 dark:hover:bg-white/10'
                            }`}
                          >
                            {v.id === 'Bike' && <Bike className="w-4 h-4 shrink-0" />}
                            {v.id === 'Car' && <Car className="w-4 h-4 shrink-0" />}
                            <span>{v.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dynamic License Rule */}
                  <div
                    className={`rounded-xl p-3 text-xs font-medium leading-relaxed border ${
                      licenseRequired
                        ? 'bg-[#C0F11C]/20 dark:bg-[#C0F11C]/15 border-[#141414]/15 dark:border-[#C0F11C]/35 text-[#141414] dark:text-[#C0F11C]'
                        : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-500/35 text-emerald-900 dark:text-emerald-300'
                    }`}
                  >
                    {licenseRequired
                      ? t.hub.regCard.licenseRuleRequired
                      : t.hub.regCard.licenseRuleExempt}
                  </div>

                  {licenseRequired && (
                    <div>
                      <label className="block text-xs font-bold text-[#141414] dark:text-white/90 mb-1.5">
                        {t.hub.regCard.licenseTypeLabel}
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {t.hub.regCard.licenseTypes.map((lt) => (
                          <button
                            key={lt.id}
                            type="button"
                            onClick={() => setLicenseType(lt.id)}
                            className={`min-h-[44px] px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                              licenseType === lt.id
                                ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414] border-[#141414] dark:border-[#C0F11C]'
                                : 'bg-white dark:bg-[#222222] text-[#141414] dark:text-white border-[#141414]/15 dark:border-white/15 hover:bg-[#141414]/5 dark:hover:bg-white/10'
                            }`}
                          >
                            {lt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Document File Attachers */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="min-h-[44px] rounded-xl bg-white dark:bg-[#1f1f1f] border border-dashed border-[#141414]/25 dark:border-[#C0F11C]/35 px-3 py-2 flex items-center gap-2 text-xs font-semibold text-[#141414] dark:text-white/85 cursor-pointer hover:bg-[#141414]/[0.03] dark:hover:bg-white/5">
                      <FileUp className="w-4 h-4 shrink-0 text-[#141414]/70 dark:text-[#C0F11C]" />
                      <span className="truncate">
                        {cnicFile ? `${t.hub.regCard.fileSelected} ${cnicFile}` : t.hub.regCard.cnicFile}
                      </span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={(e) => setCnicFile(e.target.files?.[0]?.name || '')}
                      />
                    </label>

                    <label className="min-h-[44px] rounded-xl bg-white dark:bg-[#1f1f1f] border border-dashed border-[#141414]/25 dark:border-[#C0F11C]/35 px-3 py-2 flex items-center gap-2 text-xs font-semibold text-[#141414] dark:text-white/85 cursor-pointer hover:bg-[#141414]/[0.03] dark:hover:bg-white/5">
                      <FileUp className="w-4 h-4 shrink-0 text-[#141414]/70 dark:text-[#C0F11C]" />
                      <span className="truncate">
                        {vehicleDocsFile
                          ? `${t.hub.regCard.fileSelected} ${vehicleDocsFile}`
                          : t.hub.regCard.vehicleDocsFile}
                      </span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={(e) => setVehicleDocsFile(e.target.files?.[0]?.name || '')}
                      />
                    </label>

                    {licenseRequired && (
                      <label className="sm:col-span-2 min-h-[44px] rounded-xl bg-white dark:bg-[#1f1f1f] border border-dashed border-[#141414]/25 dark:border-[#C0F11C]/35 px-3 py-2 flex items-center gap-2 text-xs font-semibold text-[#141414] dark:text-white/85 cursor-pointer hover:bg-[#141414]/[0.03] dark:hover:bg-white/5">
                        <FileUp className="w-4 h-4 shrink-0 text-[#141414]/70 dark:text-[#C0F11C]" />
                        <span className="truncate">
                          {licenseFile
                            ? `${t.hub.regCard.fileSelected} ${licenseFile}`
                            : t.hub.regCard.licenseFile}
                        </span>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="hidden"
                          onChange={(e) => setLicenseFile(e.target.files?.[0]?.name || '')}
                        />
                      </label>
                    )}
                  </div>

                  {/* City & Notes */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="min-w-0">
                      <label className="block text-xs font-bold text-[#141414] dark:text-white/90 mb-1.5">
                        {t.hub.regCard.city}
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder={t.hub.regCard.cityPlaceholder}
                        className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-white border border-[#141414]/15 text-sm text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#141414] dark:focus:ring-[#C0F11C]"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="block text-xs font-bold text-[#141414] dark:text-white/90 mb-1.5">
                        {t.hub.regCard.notes}
                      </label>
                      <input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={t.hub.regCard.notesPlaceholder}
                        className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-white border border-[#141414]/15 text-sm text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#141414] dark:focus:ring-[#C0F11C]"
                      />
                    </div>
                  </div>
                </div>

                {regError && (
                  <div className="rounded-xl bg-red-50 dark:bg-red-950/70 border border-red-200 dark:border-red-500/40 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300">
                    {regError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={regSubmitting}
                  className="w-full min-h-[48px] rounded-2xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-sm sm:text-base transition-colors cursor-pointer disabled:opacity-60"
                >
                  {regSubmitting ? t.hub.regCard.submitting : t.hub.regCard.submit}
                </button>
              </form>
            )}
          </div>

          {/* Portrait Card 2: ID Blocked Diagnostic & Appeal Tool */}
          <div className="glass-card rounded-3xl p-5 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#141414]/65 dark:text-[#C0F11C] flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-[#141414] dark:text-[#C0F11C]" />
                <span>{t.hub.unblockCard.kicker}</span>
              </div>
              <h3 className="font-display font-extrabold text-xl sm:text-2xl text-[#141414] dark:text-white">
                {t.hub.unblockCard.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#141414]/70 dark:text-white/75">
                {t.hub.unblockCard.subtitle}
              </p>
            </div>

            {unblockTicketId ? (
              <div className="rounded-2xl bg-[#141414] text-white p-5 sm:p-6 space-y-4 my-auto">
                <div className="flex items-center gap-2.5 text-[#C0F11C]">
                  <CheckCircle2 className="w-6 h-6 shrink-0" />
                  <h4 className="font-bold text-lg">{t.hub.unblockCard.successTitle}</h4>
                </div>
                <div className="rounded-xl bg-white/10 px-4 py-3 font-mono font-bold text-xl text-[#C0F11C] text-center">
                  {unblockTicketId}
                </div>
                <div className="flex flex-col gap-2.5">
                  <a
                    href={unblockWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{t.hub.unblockCard.whatsappAppealBtn}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setUnblockTicketId('');
                      setUnblockName('');
                      setUnblockPhone('');
                      setUnblockDetails('');
                    }}
                    className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs transition-colors cursor-pointer"
                  >
                    {t.hub.unblockCard.newAppealBtn}
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleUnblockSubmit}
                className="space-y-4 flex-1 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Reason Selector */}
                  <div>
                    <label className="block text-xs font-bold text-[#141414] dark:text-white/90 mb-1.5">
                      {t.hub.unblockCard.reasonLabel}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {t.hub.unblockCard.reasons.map((reason) => {
                        const active = blockReason === reason.id;
                        return (
                          <button
                            key={reason.id}
                            type="button"
                            onClick={() => setBlockReason(reason.id)}
                            className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414] border-[#141414] dark:border-[#C0F11C]'
                                : 'bg-white dark:bg-[#222222] text-[#141414] dark:text-white border-[#141414]/15 dark:border-white/15 hover:bg-[#141414]/5 dark:hover:bg-white/10'
                            }`}
                          >
                            {reason.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dark Diagnostic Checklist */}
                  <div className="rounded-2xl bg-[#141414] border border-transparent dark:border-[#C0F11C]/25 text-white p-4 space-y-2.5">
                    <div className="text-xs font-bold text-[#C0F11C]">
                      {t.hub.unblockCard.checklistTitle}
                    </div>
                    <ul className="space-y-1.5 text-xs text-white/85 leading-relaxed">
                      {activeReason.checklist.map((step, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="font-mono text-[#C0F11C] font-bold shrink-0">
                            0{i + 1}.
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Appeal Inputs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="min-w-0">
                      <label className="block text-xs font-bold text-[#141414] dark:text-white/90 mb-1.5">
                        {t.hub.unblockCard.nameLabel} *
                      </label>
                      <input
                        type="text"
                        required
                        value={unblockName}
                        onChange={(e) => setUnblockName(e.target.value)}
                        placeholder={t.hub.unblockCard.namePlaceholder}
                        className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-white border border-[#141414]/15 text-sm text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#141414] dark:focus:ring-[#C0F11C]"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="block text-xs font-bold text-[#141414] dark:text-white/90 mb-1.5">
                        {t.hub.unblockCard.phoneLabel} *
                      </label>
                      <input
                        type="tel"
                        dir="ltr"
                        required
                        value={unblockPhone}
                        onChange={(e) => setUnblockPhone(e.target.value)}
                        placeholder={t.hub.unblockCard.phonePlaceholder}
                        className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-white border border-[#141414]/15 text-sm font-mono text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#141414] dark:focus:ring-[#C0F11C]"
                      />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <label className="block text-xs font-bold text-[#141414] dark:text-white/90 mb-1.5">
                      {t.hub.unblockCard.detailsLabel}
                    </label>
                    <textarea
                      rows={2}
                      value={unblockDetails}
                      onChange={(e) => setUnblockDetails(e.target.value)}
                      placeholder={t.hub.unblockCard.detailsPlaceholder}
                      className="w-full min-w-0 p-3 rounded-xl bg-white border border-[#141414]/15 text-sm text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#141414] dark:focus:ring-[#C0F11C]"
                    />
                  </div>
                </div>

                {unblockError && (
                  <div className="rounded-xl bg-red-50 dark:bg-red-950/70 border border-red-200 dark:border-red-500/40 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300">
                    {unblockError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={unblockSubmitting}
                  className="w-full min-h-[48px] rounded-2xl bg-[#141414] dark:bg-[#C0F11C] hover:bg-[#242424] dark:hover:bg-[#aee008] text-[#C0F11C] dark:text-[#141414] font-extrabold text-sm sm:text-base transition-colors cursor-pointer disabled:opacity-60"
                >
                  {unblockSubmitting
                    ? t.hub.unblockCard.submitting
                    : t.hub.unblockCard.submit}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Landscape Card 3: Top-Up Issue Resolver */}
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
