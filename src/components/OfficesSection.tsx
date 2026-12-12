import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  QrCode,
  X,
} from 'lucide-react';
import { Dictionary, Lang } from '../i18n/dictionary';
import { OfficeLocation, QrPortalSettings } from '../types';
import { RevealSection } from './RevealSection';
import { BrandLogo } from './BrandLogo';
import { useToast } from './ToastProvider';

interface OfficesSectionProps {
  lang: Lang;
  t: Dictionary;
  whatsappNumber: string;
  offices: OfficeLocation[];
  qrConfig: QrPortalSettings;
}

type QrMode = 'registration' | 'maps' | 'whatsapp';

export const OfficesSection: React.FC<OfficesSectionProps> = ({
  lang,
  t,
  whatsappNumber,
  offices,
  qrConfig,
}) => {
  const [activeOffice, setActiveOffice] = useState<OfficeLocation | null>(null);
  const [qrMode, setQrMode] = useState<QrMode>('registration');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

  const displayedOffices = offices.length > 0 ? offices : t.offices.list;

  const resolveTargetUrl = (office: OfficeLocation, mode: QrMode): string => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://asaanhub.pk';
    const waUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
      lang === 'ur'
        ? `السلام علیکم! میں ${office.name} کے لیے معلومات چاہتا ہوں۔`
        : `Assalam-o-Alaikum! Main ${office.name} ke liye maloomat chahta hun.`
    )}`;
    if (mode === 'maps') {
      return office.mapsUrl || 'https://maps.google.com/?q=Lahore';
    }
    if (mode === 'whatsapp') {
      return waUrl;
    }
    const perOfficeCustom = office.customQrUrl?.trim();
    if (perOfficeCustom) return perOfficeCustom;
    const defaultRegUrl = qrConfig.defaultRegistrationUrl?.trim();
    if (defaultRegUrl) return defaultRegUrl;
    return `${origin}/#vip-fast-track`;
  };

  useEffect(() => {
    if (!activeOffice) {
      setQrDataUrl('');
      return;
    }

    let cancelled = false;
    setQrDataUrl('');
    const targetUrl = resolveTargetUrl(activeOffice, qrMode);

    import('qrcode')
      .then((QRCodeMod) => {
        const QRCode = QRCodeMod.default ?? QRCodeMod;
        return QRCode.toDataURL(targetUrl, { width: 260, margin: 2 });
      })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url || '');
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [activeOffice, qrMode, whatsappNumber, lang, qrConfig]);

  const handleCopyLink = () => {
    if (!activeOffice) return;
    const targetUrl = resolveTargetUrl(activeOffice, qrMode);

    navigator.clipboard?.writeText(targetUrl).catch(() => {});
    setCopied(true);
    showToast({ type: 'success', title: t.offices.linkCopied, message: targetUrl });
    setTimeout(() => setCopied(false), 2000);
  };

  const showQrButtons = qrConfig.enabled && qrConfig.showOnOfficeCards;

  return (
    <RevealSection id="offices" className="relative z-10 py-8 sm:py-12">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 space-y-6">
        <div className="space-y-1">
          <div className="text-xs font-bold text-[#141414]/65 dark:text-[#C0F11C]">
            {displayedOffices.length === 2 ? t.offices.kicker : `${displayedOffices.length} Physical Offices`}
          </div>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#141414] dark:text-white">
            {t.offices.title}
          </h2>
          <p className="text-xs sm:text-sm text-[#141414]/70 dark:text-white/75">{t.offices.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {displayedOffices.map((office) => {
            const waUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
              lang === 'ur'
                ? `السلام علیکم! میں ${office.name} وزٹ کرنا چاہتا ہوں۔`
                : `Assalam-o-Alaikum! Main ${office.name} visit karna chahta hun.`
            )}`;

            return (
              <article
                key={office.id}
                itemScope
                itemType="https://schema.org/AutomotiveBusiness"
                className="glass-card rounded-3xl p-5 sm:p-7 flex flex-col justify-between gap-5"
              >
                <meta itemProp="telephone" content={office.phone} />
                <meta itemProp="openingHours" content="Mo-Sa 10:00-19:00" />
                <meta itemProp="hasMap" content={office.mapsUrl} />
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-[#141414]/60 dark:text-[#C0F11C]">
                        {office.area}
                      </div>
                      <h3
                        itemProp="name"
                        className="font-display font-extrabold text-xl text-[#141414] dark:text-white mt-0.5"
                      >
                        {office.name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      {showQrButtons && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveOffice(office);
                            setQrMode('registration');
                          }}
                          title={t.offices.qrBtn}
                          className="w-10 h-10 rounded-xl bg-[#141414] dark:bg-[#222222] hover:bg-[#242424] dark:hover:bg-[#2c2c2c] text-[#C0F11C] border border-transparent dark:border-[#C0F11C]/35 flex items-center justify-center shadow-md transition-transform active:scale-95 cursor-pointer"
                        >
                          <QrCode className="w-5 h-5" />
                        </button>
                      )}
                      <div className="w-10 h-10 rounded-xl bg-[#C0F11C] flex items-center justify-center text-[#141414] shrink-0">
                        <MapPin className="w-5 h-5" />
                      </div>
                    </div>
                  </div>

                  <address
                    itemProp="address"
                    itemScope
                    itemType="https://schema.org/PostalAddress"
                    className="not-italic text-sm font-medium text-[#141414] dark:text-white/90 leading-relaxed"
                  >
                    <span itemProp="streetAddress">{office.address}</span>
                    <meta itemProp="addressLocality" content="Lahore" />
                    <meta itemProp="addressRegion" content="Punjab" />
                    <meta itemProp="addressCountry" content="PK" />
                  </address>
                  <p className="text-xs text-[#141414]/70 dark:text-white/70">{office.landmark}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
                    <div className="rounded-xl bg-[#141414]/[0.04] dark:bg-white/[0.06] border border-transparent dark:border-white/10 p-3 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#141414]/70 dark:text-[#C0F11C] shrink-0" />
                      <div>
                        <div className="text-[#141414]/55 dark:text-white/60">{t.offices.timingsLabel}</div>
                        <div className="font-bold text-[#141414] dark:text-white">{office.timings}</div>
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#141414]/[0.04] dark:bg-white/[0.06] border border-transparent dark:border-white/10 p-3 flex items-center gap-2">
                      <Navigation className="w-4 h-4 text-[#141414]/70 dark:text-[#C0F11C] shrink-0" />
                      <div>
                        <div className="text-[#141414]/55 dark:text-white/60">{t.offices.gpsLabel}</div>
                        <div dir="ltr" className="font-mono font-bold text-[#141414] dark:text-[#C0F11C] tabular-nums">
                          {office.gps}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <a
                    href={office.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
                  >
                    <MapPin className="w-4 h-4" />
                    <span>{t.offices.mapsBtn}</span>
                  </a>
                  <a
                    href={`tel:${office.phone}`}
                    className="min-h-[44px] px-4 rounded-xl bg-white dark:bg-[#222222] border border-[#141414]/15 dark:border-white/15 hover:bg-[#141414]/5 dark:hover:bg-white/10 text-[#141414] dark:text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
                  >
                    <Phone className="w-4 h-4 dark:text-[#C0F11C]" />
                    <span>{t.offices.callBtn}</span>
                  </a>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 rounded-xl bg-[#141414] dark:bg-white/10 hover:bg-[#242424] dark:hover:bg-white/15 text-white border border-transparent dark:border-white/15 font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#C0F11C]" />
                    <span>{t.offices.whatsappBtn}</span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* QR Code Generator & Scanner Modal */}
      {activeOffice && (
        <div
          dir="ltr"
          className="fixed inset-0 z-50 bg-[#141414]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
        >
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1a1a1a] text-[#141414] dark:text-white shadow-2xl border border-[#141414]/15 dark:border-[#C0F11C]/30 overflow-hidden flex flex-col">
            {/* Header */}
            <div className="bg-[#141414] text-white px-5 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <BrandLogo size="sm" variant="light" />
                <div className="min-w-0">
                  <div className="font-display font-extrabold text-sm truncate">
                    {activeOffice.name}
                  </div>
                  <div className="text-[11px] text-[#C0F11C] truncate">{t.offices.qrModalTitle}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveOffice(null)}
                aria-label={t.offices.closeBtn}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4" dir={t.dir}>
              {/* Mode Selector Tabs */}
              <div className="grid grid-cols-3 gap-1.5 bg-[#141414]/5 dark:bg-white/5 p-1 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setQrMode('registration')}
                  className={`min-h-[38px] px-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    qrMode === 'registration'
                      ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414]'
                      : 'text-[#141414]/70 dark:text-white/75 hover:text-[#141414] dark:hover:text-white'
                  }`}
                >
                  {t.offices.qrModes.registration}
                </button>
                <button
                  type="button"
                  onClick={() => setQrMode('maps')}
                  className={`min-h-[38px] px-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    qrMode === 'maps'
                      ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414]'
                      : 'text-[#141414]/70 dark:text-white/75 hover:text-[#141414] dark:hover:text-white'
                  }`}
                >
                  {t.offices.qrModes.maps}
                </button>
                <button
                  type="button"
                  onClick={() => setQrMode('whatsapp')}
                  className={`min-h-[38px] px-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    qrMode === 'whatsapp'
                      ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414]'
                      : 'text-[#141414]/70 dark:text-white/75 hover:text-[#141414] dark:hover:text-white'
                  }`}
                >
                  {t.offices.qrModes.whatsapp}
                </button>
              </div>

              {/* QR Image Box */}
              <div className="flex flex-col items-center justify-center p-4 bg-[#fafcf6] dark:bg-[#141414] rounded-2xl border border-[#141414]/10 dark:border-white/10 space-y-3">
                {qrDataUrl ? (
                  <div className="p-3 bg-white rounded-2xl shadow-md border border-[#141414]/10">
                    <img
                      src={qrDataUrl}
                      alt="Office QR Code"
                      className="w-48 h-48 sm:w-56 sm:h-56 rounded-xl"
                    />
                  </div>
                ) : (
                  <div
                    className="w-48 h-48 sm:w-56 sm:h-56 rounded-xl bg-gray-100 dark:bg-white/10"
                    aria-hidden="true"
                  />
                )}

                <p className="text-xs text-center text-[#141414]/75 dark:text-white/80 leading-relaxed px-2">
                  {t.offices.qrInstruction}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? t.offices.linkCopied : t.offices.copyLinkBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveOffice(null)}
                  className="min-h-[44px] px-4 rounded-xl border border-[#141414]/15 dark:border-white/15 hover:bg-[#141414]/5 dark:hover:bg-white/10 text-xs font-bold text-[#141414] dark:text-white cursor-pointer"
                >
                  {t.offices.closeBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </RevealSection>
  );
};
