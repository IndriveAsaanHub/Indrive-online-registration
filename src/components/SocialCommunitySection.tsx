import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Copy,
  ExternalLink,
  Heart,
  Play,
  Sparkles,
  ThumbsUp,
  Users,
  X,
} from 'lucide-react';
import { Dictionary } from '../i18n/dictionary';
import { SocialPagesSettings } from '../types';
import { BrandLogo } from './BrandLogo';
import { RevealSection } from './RevealSection';

interface SocialCommunitySectionProps {
  t: Dictionary;
  socialPages: SocialPagesSettings;
}

type SocialPlatform = 'tiktok' | 'facebook';

function sanitizeExternalUrl(raw: string, fallback: string): string {
  const trimmed = (raw || '').trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return fallback;
}

const TikTokMark: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.04-.1z" />
  </svg>
);

const FacebookMark: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
  </svg>
);

export const SocialCommunitySection: React.FC<SocialCommunitySectionProps> = ({
  t,
  socialPages,
}) => {
  const [popupPlatform, setPopupPlatform] = useState<SocialPlatform | null>(null);
  const [copiedPlatform, setCopiedPlatform] = useState<SocialPlatform | null>(null);

  const showTiktok = socialPages.tiktok.enabled;
  const showFacebook = socialPages.facebook.enabled;

  if (!showTiktok && !showFacebook) {
    return null;
  }

  const tiktokUrl = sanitizeExternalUrl(
    socialPages.tiktok.url,
    'https://www.tiktok.com/@indrive.asaanhub'
  );
  const facebookUrl = sanitizeExternalUrl(
    socialPages.facebook.url,
    'https://www.facebook.com/inDriveAsaanHub'
  );

  const handleCopyHandle = (platform: SocialPlatform, handle: string) => {
    navigator.clipboard?.writeText(handle).catch(() => {});
    setCopiedPlatform(platform);
    setTimeout(() => setCopiedPlatform(null), 2000);
  };

  return (
    <RevealSection id="social-community" className="relative z-10 py-8 sm:py-12">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 space-y-6">
        <div className="space-y-1">
          <div className="text-xs font-bold text-[#141414]/65 dark:text-[#C0F11C]">
            {t.social.kicker}
          </div>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#141414] dark:text-white">
            {t.social.title}
          </h2>
          <p className="text-xs sm:text-sm text-[#141414]/70 dark:text-white/75 max-w-2xl">
            {t.social.subtitle}
          </p>
        </div>

        <div
          className={`grid grid-cols-1 ${
            showTiktok && showFacebook ? 'lg:grid-cols-2' : 'lg:grid-cols-1'
          } gap-6`}
        >
          {/* Left Side: TikTok Page Preview */}
          {showTiktok && (
            <a
              href={tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setPopupPlatform('tiktok')}
              className="group relative rounded-3xl bg-[#111216] text-white border border-[#25F4EE]/30 hover:border-[#25F4EE]/75 p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-xl transition-all duration-300 hover:-translate-y-1 overflow-hidden cursor-pointer"
            >
              {/* Subtle TikTok Dual Accent Glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#25F4EE]/12 blur-2xl group-hover:bg-[#25F4EE]/20 transition-colors"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-[#FE2C55]/12 blur-2xl group-hover:bg-[#FE2C55]/20 transition-colors"
              />

              <div className="relative z-10 space-y-4">
                {/* Preview Top Header */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative w-12 h-12 rounded-2xl bg-[#1c1d24] border border-white/15 flex items-center justify-center shrink-0 shadow-md">
                      <BrandLogo size="sm" variant="light" />
                      <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-lg bg-[#FE2C55] text-white flex items-center justify-center shadow">
                        <TikTokMark className="w-3 h-3" />
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#25F4EE] flex items-center gap-1.5">
                        <TikTokMark className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.social.tiktokLabel}</span>
                      </div>
                      <h3 className="font-display font-extrabold text-lg sm:text-xl text-white truncate">
                        {socialPages.tiktok.pageName}
                      </h3>
                      <div dir="ltr" className="text-xs font-mono text-white/70 truncate">
                        {socialPages.tiktok.handle} · {socialPages.tiktok.followersText}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#C0F11C] shrink-0 whitespace-nowrap">
                    {t.social.previewBadge}
                  </span>
                </div>

                {/* TikTok Mini Feed 3-Reel Preview */}
                <div dir="ltr" className="grid grid-cols-3 gap-2.5">
                  {[
                    {
                      tag: '0% Fee',
                      caption: 'Bike & Car Reg',
                      accent: 'from-[#1f2937] via-[#141414] to-[#0f2922]',
                    },
                    {
                      tag: '100 Rides',
                      caption: 'Lahore Gift Winners',
                      accent: 'from-[#1a1a2e] via-[#141414] to-[#2b1025]',
                    },
                    {
                      tag: 'Top-Up',
                      caption: 'Bank Account Help',
                      accent: 'from-[#1c2314] via-[#141414] to-[#1d2d12]',
                    },
                  ].map((reel) => (
                    <div
                      key={reel.tag}
                      className={`relative aspect-[4/5] rounded-2xl bg-gradient-to-br ${reel.accent} border border-white/12 p-2.5 flex flex-col justify-between overflow-hidden group-hover:border-[#25F4EE]/40 transition-colors`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono font-bold text-[#C0F11C]">
                        <span>{reel.tag}</span>
                        <Play className="w-3.5 h-3.5 fill-[#25F4EE] text-[#25F4EE]" />
                      </div>
                      <div className="flex-1 flex items-center justify-center">
                        <div className="w-9 h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Play className="w-4 h-4 text-white fill-white translate-x-0.5" />
                        </div>
                      </div>
                      <div className="text-[10px] font-semibold text-white/85 truncate">
                        {reel.caption}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-1">
                  <div className="text-xs font-bold text-[#C0F11C]">
                    {socialPages.tiktok.highlightText}
                  </div>
                  <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                    {socialPages.tiktok.tagline}
                  </p>
                </div>
              </div>

              <div className="relative z-10 pt-1">
                <div className="w-full min-h-[46px] px-4 rounded-2xl bg-gradient-to-r from-[#25F4EE] via-[#C0F11C] to-[#FE2C55] p-[1px]">
                  <div className="w-full h-full min-h-[44px] rounded-[15px] bg-[#141414] group-hover:bg-[#1e2028] px-4 flex items-center justify-center gap-2 font-display font-extrabold text-xs sm:text-sm text-white transition-colors whitespace-nowrap">
                    <TikTokMark className="w-4 h-4 text-[#25F4EE] shrink-0" />
                    <span>{t.social.openTiktokBtn}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#C0F11C] shrink-0" />
                  </div>
                </div>
              </div>
            </a>
          )}

          {/* Right Side: Facebook Page Preview */}
          {showFacebook && (
            <a
              href={facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setPopupPlatform('facebook')}
              className="group relative rounded-3xl glass-card border border-[#1877F2]/25 hover:border-[#1877F2]/70 p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-xl transition-all duration-300 hover:-translate-y-1 overflow-hidden cursor-pointer"
            >
              <div className="space-y-4">
                {/* Facebook Cover Banner Mockup */}
                <div className="relative rounded-2xl overflow-hidden border border-[#141414]/10 dark:border-white/10 bg-white dark:bg-[#1b1f27]">
                  <div className="h-20 sm:h-24 bg-gradient-to-r from-[#141414] via-[#1877F2] to-[#0f4ea8] px-4 py-3 flex items-start justify-between">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-white/95">
                      <FacebookMark className="w-4 h-4 text-white shrink-0" />
                      <span>{t.social.facebookLabel}</span>
                    </div>
                    <span className="text-[11px] font-bold text-[#C0F11C] whitespace-nowrap">
                      {t.social.previewBadge}
                    </span>
                  </div>

                  <div className="px-4 pb-4 -mt-7 relative z-10">
                    <div className="flex items-end justify-between gap-3">
                      <div className="flex items-end gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-2xl bg-[#141414] border-4 border-white dark:border-[#1b1f27] flex items-center justify-center shadow-md shrink-0">
                          <BrandLogo size="sm" variant="light" />
                        </div>
                        <div className="min-w-0 pt-6">
                          <h3 className="font-display font-extrabold text-base sm:text-lg text-[#141414] dark:text-white truncate">
                            {socialPages.facebook.pageName}
                          </h3>
                          <div
                            dir="ltr"
                            className="text-xs font-mono text-[#141414]/65 dark:text-white/70 truncate"
                          >
                            {socialPages.facebook.handle} · {socialPages.facebook.followersText}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Pinned Post Preview Card */}
                    <div className="mt-3.5 rounded-xl bg-[#fafcf6] dark:bg-[#141414] border border-[#141414]/10 dark:border-white/10 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-extrabold text-[#1877F2] dark:text-[#60a5fa] flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 shrink-0" />
                          <span>{socialPages.facebook.highlightText}</span>
                        </span>
                        <span className="font-mono text-[#141414]/50 dark:text-white/50">Lahore</span>
                      </div>
                      <p className="text-xs text-[#141414]/80 dark:text-white/80 leading-relaxed">
                        {socialPages.facebook.tagline}
                      </p>
                      <div className="pt-1.5 border-t border-[#141414]/8 dark:border-white/10 flex items-center justify-between text-[11px] font-semibold text-[#141414]/60 dark:text-white/60">
                        <span className="inline-flex items-center gap-1 text-[#1877F2] dark:text-[#60a5fa]">
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span>Like & Follow</span>
                        </span>
                        <span>Mon – Sat · 10 AM – 7 PM</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="w-full min-h-[46px] px-4 rounded-2xl bg-[#1877F2] group-hover:bg-[#1465d8] text-white font-display font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-md whitespace-nowrap">
                <FacebookMark className="w-4 h-4 shrink-0" />
                <span>{t.social.openFacebookBtn}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </div>
            </a>
          )}
        </div>
      </div>

      {/* Animated Charming Follow-Us Popup */}
      <AnimatePresence>
        {popupPlatform && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#141414]/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setPopupPlatform(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.86, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 16 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-3xl bg-white dark:bg-[#191919] text-[#141414] dark:text-white border border-[#141414]/15 dark:border-[#C0F11C]/35 shadow-2xl overflow-hidden"
            >
              {/* Dark Animated Header Banner */}
              <div className="relative bg-[#141414] text-white px-6 pt-7 pb-6 text-center overflow-hidden">
                <button
                  type="button"
                  onClick={() => setPopupPlatform(null)}
                  aria-label={t.social.popupCloseBtn}
                  className="absolute top-3.5 right-3.5 w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>

                {/* Animated Floating Accent Icons */}
                <div className="relative mx-auto w-20 h-20 flex items-center justify-center mb-3">
                  <motion.div
                    animate={{ scale: [1, 1.08, 1] }}
                    transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
                    className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg border-2 ${
                      popupPlatform === 'tiktok'
                        ? 'bg-[#1c1d24] border-[#25F4EE] text-[#25F4EE]'
                        : 'bg-[#1877F2] border-[#C0F11C] text-white'
                    }`}
                  >
                    {popupPlatform === 'tiktok' ? (
                      <TikTokMark className="w-8 h-8" />
                    ) : (
                      <FacebookMark className="w-8 h-8" />
                    )}
                  </motion.div>

                  <motion.div
                    animate={{ y: [0, -6, 0], rotate: [-6, 8, -6] }}
                    transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
                    className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-[#C0F11C] text-[#141414] flex items-center justify-center shadow-md"
                  >
                    {popupPlatform === 'tiktok' ? (
                      <Heart className="w-4 h-4 fill-[#FE2C55] text-[#FE2C55]" />
                    ) : (
                      <ThumbsUp className="w-4 h-4 fill-[#141414]" />
                    )}
                  </motion.div>

                  <motion.div
                    animate={{ y: [0, -4, 0], opacity: [0.7, 1, 0.7] }}
                    transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut', delay: 0.4 }}
                    className="absolute -bottom-1 -left-1 w-7 h-7 rounded-full bg-[#25F4EE] text-[#141414] flex items-center justify-center shadow"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                  </motion.div>
                </div>

                <h3 className="font-display font-extrabold text-xl text-white">
                  {t.social.popupTitle}
                </h3>
                <p className="text-xs text-[#C0F11C] font-semibold mt-1">
                  {popupPlatform === 'tiktok'
                    ? socialPages.tiktok.pageName
                    : socialPages.facebook.pageName}
                </p>
              </div>

              {/* Modal Content */}
              <div className="p-6 space-y-4">
                <p className="text-xs sm:text-sm text-[#141414]/80 dark:text-white/80 leading-relaxed text-center">
                  {t.social.popupSubtitle}
                </p>

                {/* Active Handle Copy Bar */}
                <div className="rounded-2xl bg-[#fafcf6] dark:bg-[#141414] border border-[#141414]/10 dark:border-white/10 p-3 flex items-center justify-between gap-2">
                  <span dir="ltr" className="font-mono text-xs font-bold truncate">
                    {popupPlatform === 'tiktok'
                      ? socialPages.tiktok.handle
                      : socialPages.facebook.handle}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyHandle(
                        popupPlatform,
                        popupPlatform === 'tiktok'
                          ? socialPages.tiktok.handle
                          : socialPages.facebook.handle
                      )
                    }
                    className="min-h-[34px] px-3 rounded-xl bg-[#141414] dark:bg-[#C0F11C] text-[#C0F11C] dark:text-[#141414] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    {copiedPlatform === popupPlatform ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {copiedPlatform === popupPlatform
                        ? t.social.popupHandleCopied
                        : t.social.popupCopyHandle}
                    </span>
                  </button>
                </div>

                {/* Quick Follow Buttons for Both Channels */}
                <div className="space-y-2">
                  <div className="text-[11px] font-bold text-[#141414]/60 dark:text-white/60 text-center">
                    {t.social.popupFollowBoth}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {showTiktok && (
                      <a
                        href={tiktokUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-3 rounded-xl bg-[#141414] hover:bg-[#23252f] text-white border border-[#25F4EE]/45 font-bold text-xs inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
                      >
                        <TikTokMark className="w-4 h-4 text-[#25F4EE] shrink-0" />
                        <span>Follow TikTok</span>
                        <ExternalLink className="w-3 h-3 text-[#C0F11C] shrink-0" />
                      </a>
                    )}
                    {showFacebook && (
                      <a
                        href={facebookUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-3 rounded-xl bg-[#1877F2] hover:bg-[#1465d8] text-white font-bold text-xs inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
                      >
                        <FacebookMark className="w-4 h-4 shrink-0" />
                        <span>Follow Facebook</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    )}
                  </div>
                </div>

                <p className="text-[11px] text-center text-[#141414]/60 dark:text-white/60">
                  {t.social.popupHint}
                </p>

                <button
                  type="button"
                  onClick={() => setPopupPlatform(null)}
                  className="w-full min-h-[42px] rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-extrabold text-xs sm:text-sm cursor-pointer transition-colors"
                >
                  {t.social.popupCloseBtn}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </RevealSection>
  );
};
