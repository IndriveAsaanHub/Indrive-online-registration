import React from 'react';
import { Lock, Languages, Moon, Sun } from 'lucide-react';
import { Dictionary, Lang } from '../i18n/dictionary';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  lang: Lang;
  onToggleLang: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  t: Dictionary;
  onOpenAdmin: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  lang,
  onToggleLang,
  isDarkMode,
  onToggleDarkMode,
  t,
  onOpenAdmin,
}) => {
  return (
    <header className="sticky top-0 z-40 glass-nav transition-colors">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-6">
        {/* Zone 1: Brand Logo & Title */}
        <a
          href="#promotions"
          className="flex items-center gap-2.5 min-w-0 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C0F11C] rounded-xl"
        >
          <BrandLogo size="sm" variant={isDarkMode ? 'light' : 'dark'} />
          <div className="min-w-0">
            <div className="font-display font-extrabold text-sm sm:text-base tracking-tight text-[#141414] dark:text-white whitespace-nowrap leading-tight transition-colors">
              {t.brand.name}
            </div>
            <div className="hidden sm:block text-[11px] font-medium text-[#141414]/65 dark:text-white/70 whitespace-nowrap leading-tight transition-colors">
              {t.brand.subtitle}
            </div>
          </div>
        </a>

        {/* Zone 2: Desktop Single-Line Navigation */}
        <nav className="hidden lg:flex items-center gap-5 text-sm font-semibold text-[#141414]/75 dark:text-white/80">
          <a
            href="#promotions"
            className="hover:text-[#141414] dark:hover:text-[#C0F11C] transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.promotions}
          </a>
          <a
            href="#vip-fast-track"
            className="hover:text-[#141414] dark:hover:text-[#C0F11C] transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.hub}
          </a>
          <a
            href="#refresh-challenge"
            className="hover:text-[#141414] dark:hover:text-[#C0F11C] transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.challenge}
          </a>
          <a
            href="#top-drivers"
            className="hover:text-[#141414] dark:hover:text-[#C0F11C] transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.topDrivers}
          </a>
          <a
            href="#offices"
            className="hover:text-[#141414] dark:hover:text-[#C0F11C] transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.offices}
          </a>
        </nav>

        {/* Zone 3: Language Switcher, Dark Mode & Admin Button */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            aria-label="Toggle Urdu or Roman Urdu"
            className="min-h-[40px] sm:min-h-[44px] px-2.5 sm:px-3.5 rounded-xl bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414] hover:bg-[#242424] dark:hover:bg-[#aee008] font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer shadow-sm"
          >
            <Languages className="w-4 h-4 shrink-0" />
            <span className="sm:hidden">{t.nav.langToggleShort}</span>
            <span className="hidden sm:inline">{t.nav.langToggleFull}</span>
          </button>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label="Toggle Dark or Light Mode"
            className="min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] px-2.5 sm:px-3 rounded-xl border border-[#141414]/15 dark:border-[#C0F11C]/30 bg-white/80 dark:bg-[#222222] hover:bg-white dark:hover:bg-[#2a2a2a] text-[#141414] dark:text-[#C0F11C] font-semibold text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer shadow-sm"
          >
            {isDarkMode ? <Sun className="w-4 h-4 shrink-0 text-[#C0F11C]" /> : <Moon className="w-4 h-4 shrink-0" />}
            <span className="hidden md:inline">{isDarkMode ? t.nav.lightMode : t.nav.darkMode}</span>
          </button>

          <button
            type="button"
            onClick={onOpenAdmin}
            aria-label={t.nav.admin}
            className="min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] px-2.5 sm:px-3 rounded-xl border border-[#141414]/15 dark:border-white/20 bg-white/80 dark:bg-[#222222] hover:bg-white dark:hover:bg-[#2a2a2a] text-[#141414] dark:text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer shadow-sm"
          >
            <Lock className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{t.nav.admin}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
