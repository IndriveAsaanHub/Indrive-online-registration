import React, { useState } from 'react';
import { ChevronDown, MessageCircle } from 'lucide-react';
import { Dictionary, Lang } from '../i18n/dictionary';
import { RevealSection } from './RevealSection';

interface DriverFaqSectionProps {
  lang: Lang;
  t: Dictionary;
  whatsappNumber: string;
}

export const DriverFaqSection: React.FC<DriverFaqSectionProps> = ({
  lang,
  t,
  whatsappNumber,
}) => {
  const [category, setCategory] = useState<'all' | 'registration' | 'unblock' | 'topup'>('all');
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const visibleItems =
    category === 'all'
      ? t.faq.items
      : t.faq.items.filter((item) => item.category === category);

  const waFaqUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    lang === 'ur'
      ? 'السلام علیکم! مجھے FAQ کے علاوہ مزید رہنمائی درکار ہے۔'
      : 'Assalam-o-Alaikum! Mujhe driver support FAQ ke ilawa mazeed help chahiye.'
  )}`;

  return (
    <RevealSection id="driver-faq" className="relative z-10 py-8 sm:py-12">
      <div className="max-w-6xl mx-auto px-3 sm:px-6" itemScope itemType="https://schema.org/FAQPage">
        <div className="glass-card rounded-3xl p-5 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#141414]/65 dark:text-[#C0F11C]">{t.faq.kicker}</div>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#141414] dark:text-white">
                {t.faq.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#141414]/70 dark:text-white/75">{t.faq.subtitle}</p>
            </div>

            {/* Category Filter Segmented Controls */}
            <div className="flex flex-wrap items-center gap-1.5 bg-[#141414]/5 dark:bg-white/10 p-1 rounded-xl">
              {t.faq.categories.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategory(cat.id);
                      setOpenIndex(0);
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414]'
                        : 'text-[#141414]/70 dark:text-white/75 hover:text-[#141414] dark:hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-[#141414]/10 dark:divide-white/10 border-t border-b border-[#141414]/10 dark:border-white/10">
            {visibleItems.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={`${item.category}-${idx}`}
                  itemProp="mainEntity"
                  itemScope
                  itemType="https://schema.org/Question"
                  className="py-1"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full min-h-[52px] py-3 flex items-center justify-between gap-4 text-start cursor-pointer"
                  >
                    <span itemProp="name" className="font-bold text-sm sm:text-base text-[#141414] dark:text-white">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 shrink-0 text-[#141414]/70 dark:text-[#C0F11C] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div
                      itemProp="acceptedAnswer"
                      itemScope
                      itemType="https://schema.org/Answer"
                      className="pb-4 text-xs sm:text-sm text-[#141414]/75 dark:text-white/80 leading-relaxed"
                    >
                      <span itemProp="text">{item.a}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <p className="text-xs sm:text-sm font-medium text-[#141414]/75 dark:text-white/80">
              {t.faq.ctaText}
            </p>
            <a
              href={waFaqUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-5 rounded-xl bg-[#141414] dark:bg-[#C0F11C] hover:bg-[#242424] dark:hover:bg-[#aee008] text-[#C0F11C] dark:text-[#141414] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t.faq.ctaBtn}</span>
            </a>
          </div>
        </div>
      </div>
    </RevealSection>
  );
};
