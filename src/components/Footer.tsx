import React from 'react';
import { Dictionary } from '../i18n/dictionary';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  t: Dictionary;
  isDarkMode?: boolean;
}

export const Footer: React.FC<FooterProps> = ({ t, isDarkMode = false }) => {
  return (
    <footer className="relative z-10 border-t border-[#141414]/10 dark:border-[#C0F11C]/20 bg-white/75 dark:bg-[#141414]/90 backdrop-blur-md transition-colors">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
        <div className="flex items-center gap-3">
          <BrandLogo size="md" variant={isDarkMode ? 'light' : 'dark'} />
          <div>
            <div className="font-display font-extrabold text-base text-[#141414] dark:text-white">
              {t.brand.name} ({t.brand.short})
            </div>
            <p className="text-xs text-[#141414]/65 dark:text-white/70 max-w-md mt-0.5">
              {t.footer.tagline}
            </p>
          </div>
        </div>

        <div className="text-xs text-[#141414]/65 dark:text-white/70 space-y-1">
          <div className="font-semibold text-[#141414] dark:text-[#C0F11C]">{t.footer.supportHours}</div>
          <div>{t.footer.rights}</div>
        </div>
      </div>
    </footer>
  );
};
