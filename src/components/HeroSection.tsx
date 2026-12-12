import React, { useState } from 'react';
import { ArrowRight, Gift, MessageCircle, ShieldCheck } from 'lucide-react';
import { Dictionary, Lang } from '../i18n/dictionary';
import { BrandLogo } from './BrandLogo';

interface HeroSectionProps {
  lang: Lang;
  t: Dictionary;
  whatsappNumber: string;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  lang,
  t,
  whatsappNumber,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const waHeroUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    lang === 'ur'
      ? 'السلام علیکم! مجھے inDrive AsaanHub (IAH) پر نئی ڈرائیور رجسٹریشن / سپورٹ کے بارے میں معلومات چاہئیں۔'
      : 'Assalam-o-Alaikum! Mujhe inDrive AsaanHub (IAH) par driver registration / support ke liye help chahiye.'
  )}`;

  return (
    <section id="promotions" className="relative z-10 scroll-mt-20 pt-5 pb-10 sm:pt-10 sm:pb-14">
      <div className="max-w-6xl mx-auto px-3 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Primary Value Proposition */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#141414]/80 dark:text-[#C0F11C]">
                <ShieldCheck className="w-4 h-4 text-[#141414] dark:text-[#C0F11C] shrink-0" />
                <span>{t.hero.badge}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">IAH</span>
              </div>

              <h1 className="font-display font-extrabold text-[clamp(1.85rem,4vw,3.3rem)] leading-[1.15] tracking-tight text-[#141414] dark:text-white">
                {t.hero.headline}
              </h1>

              <p className="text-sm sm:text-base text-[#141414]/75 dark:text-white/80 leading-relaxed max-w-2xl">
                {t.hero.subheadline}
              </p>

              {/* Stacked Full-Width CTAs on Mobile, Row on Desktop */}
              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <a
                  href="#vip-fast-track"
                  className="min-h-[48px] px-6 py-3 rounded-2xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-sm transition-colors whitespace-nowrap"
                >
                  <span>{t.hero.ctaRegister}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </a>

                <a
                  href={waHeroUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] px-5 py-3 rounded-2xl bg-[#141414] dark:bg-[#222222] dark:border dark:border-[#C0F11C]/45 hover:bg-[#242424] dark:hover:bg-[#2c2c2c] text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-[#C0F11C] shrink-0" />
                  <span>{t.hero.ctaWhatsApp}</span>
                </a>

                <a
                  href="#refresh-challenge"
                  className="min-h-[48px] px-5 py-3 rounded-2xl glass-card hover:bg-white dark:hover:bg-[#252525] text-[#141414] dark:text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Gift className="w-4 h-4 shrink-0 dark:text-[#C0F11C]" />
                  <span>{t.hero.ctaGift}</span>
                </a>
              </div>
            </div>

            {/* 3 Promo Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {t.hero.promos.map((promo, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl p-4 flex flex-col justify-between gap-2 ${
                    idx === 0 ? 'glass-lime' : 'glass-card'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-[#141414]/65 dark:text-white/60">
                      0{idx + 1}
                    </span>
                    <span className="text-xs font-mono font-bold text-[#141414] dark:text-[#C0F11C]">
                      {promo.metric}
                    </span>
                  </div>
                  <div>
                    <h2 className="font-bold text-sm sm:text-base text-[#141414] dark:text-white leading-snug">
                      {promo.title}
                    </h2>
                    <p className="text-xs text-[#141414]/70 dark:text-white/75 mt-1 leading-relaxed">
                      {promo.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Showcase Image Card */}
          <div className="lg:col-span-5 flex">
            <div className="relative w-full rounded-3xl overflow-hidden glass-card min-h-[280px] sm:min-h-[340px] lg:h-full flex flex-col justify-end">
              {!imgFailed ? (
                <img
                  src={`${import.meta.env.BASE_URL}src/assets/images/hero_driver_showcase_1795823872798.jpg`}
                  alt="Lahore inDrive AsaanHub driver partner with car and bike"
                  referrerPolicy="no-referrer"
                  fetchPriority="high"
                  decoding="async"
                  onError={() => setImgFailed(true)}
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#141414] via-[#222818] to-[#C0F11C]/40 flex items-center justify-center">
                  <BrandLogo size="lg" variant="light" />
                </div>
              )}

              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#141414]/85 via-[#141414]/20 to-transparent"
              />

              {/* Floating Brand Badge */}
              <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 pointer-events-none">
                <div className="inline-flex items-center gap-2 rounded-2xl bg-[#141414]/90 backdrop-blur-md px-3 py-2 border border-white/15">
                  <BrandLogo size="sm" variant="light" />
                  <div className="text-left" dir="ltr">
                    <div className="text-xs font-extrabold text-white leading-none">
                      IAH
                    </div>
                    <div className="text-[10px] font-medium text-[#C0F11C] leading-tight mt-0.5">
                      inDrive AsaanHub
                    </div>
                  </div>
                </div>
              </div>

              <div className="relative z-10 p-5 text-white space-y-1">
                <div className="text-xs font-semibold text-[#C0F11C]">
                  {t.hero.showcaseSub}
                </div>
                <div className="text-lg sm:text-xl font-bold leading-snug">
                  {t.hero.showcaseCaption}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
