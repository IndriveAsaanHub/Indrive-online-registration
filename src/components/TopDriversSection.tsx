import React, { useMemo, useState } from 'react';
import { Crown, Medal, Search, Star } from 'lucide-react';
import { Dictionary } from '../i18n/dictionary';
import { DriverLevel, TopDriverItem } from '../types';
import { RevealSection } from './RevealSection';

interface TopDriversSectionProps {
  t: Dictionary;
  drivers: TopDriverItem[];
}

export const TopDriversSection: React.FC<TopDriversSectionProps> = ({
  t,
  drivers,
}) => {
  const [search, setSearch] = useState('');

  const sorted = useMemo(
    () => [...drivers].sort((a, b) => a.rank - b.rank).slice(0, 10),
    [drivers]
  );

  const top3 = sorted.slice(0, 3);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.city.toLowerCase().includes(q) ||
        d.vehicle.toLowerCase().includes(q) ||
        d.level.toLowerCase().includes(q)
    );
  }, [sorted, search]);

  const getFrameStyle = (rank: number) => {
    if (rank === 1) {
      return {
        ring: 'ring-4 ring-[#C0F11C] shadow-[0_0_24px_rgba(192,241,28,0.45)]',
        cardBg: 'bg-[#141414] text-white border border-transparent dark:border-[#C0F11C]/45',
        badgeBg: 'bg-[#C0F11C] text-[#141414]',
      };
    }
    if (rank === 2) {
      return {
        ring: 'ring-4 ring-amber-400',
        cardBg: 'glass-card text-[#141414] dark:text-white',
        badgeBg: 'bg-amber-400 text-[#141414]',
      };
    }
    return {
      ring: 'ring-4 ring-slate-300 dark:ring-white/40',
      cardBg: 'glass-card text-[#141414] dark:text-white',
      badgeBg: 'bg-slate-200 text-[#141414]',
    };
  };

  const getLevelLabel = (level: DriverLevel) => t.topDrivers.levels[level] || level;

  return (
    <RevealSection id="top-drivers" className="relative z-10 py-8 sm:py-12">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 space-y-6">
        {/* Header + Search */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#141414]/65 dark:text-[#C0F11C]">
              {t.topDrivers.kicker}
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#141414] dark:text-white">
              {t.topDrivers.title}
            </h2>
            <p className="text-xs sm:text-sm text-[#141414]/70 dark:text-white/75 max-w-xl">
              {t.topDrivers.subtitle}
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#141414]/45 dark:text-[#C0F11C]/80 absolute top-1/2 -translate-y-1/2 left-3.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.topDrivers.searchPlaceholder}
              className="w-full min-w-0 min-h-[44px] pl-10 pr-4 rounded-xl bg-white border border-[#141414]/15 text-sm text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#141414] dark:focus:ring-[#C0F11C]"
            />
          </div>
        </div>

        {/* Top 3 Pro DP Frame Spotlight */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {top3.map((driver) => {
            const frame = getFrameStyle(driver.rank);
            const initials = driver.name
              .split(/\s+/)
              .map((s) => s[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            return (
              <div
                key={driver.id}
                className={`rounded-3xl p-5 flex items-center gap-4 ${frame.cardBg}`}
              >
                <div className="relative shrink-0">
                  {driver.avatarUrl ? (
                    <img
                      src={
                        driver.avatarUrl.startsWith('/')
                          ? `${import.meta.env.BASE_URL}${driver.avatarUrl.slice(1)}`
                          : driver.avatarUrl
                      }
                      alt={driver.name}
                      referrerPolicy="no-referrer"
                      decoding="async"
                      className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover ${frame.ring}`}
                    />
                      ) : (
                    <div
                      className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#141414] text-[#C0F11C] font-display font-extrabold text-xl flex items-center justify-center ${frame.ring}`}
                    >
                      {initials}
                    </div>
                  )}
                  <span
                    className={`absolute -bottom-1 -right-1 w-7 h-7 rounded-full font-mono font-extrabold text-xs flex items-center justify-center shadow ${frame.badgeBg}`}
                  >
                    {driver.rank === 1 ? (
                      <Crown className="w-4 h-4" />
                    ) : (
                      `#${driver.rank}`
                    )}
                  </span>
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold opacity-80 dark:text-[#C0F11C]">
                      #{driver.rank} · {getLevelLabel(driver.level)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-mono font-bold tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#C0F11C] text-[#C0F11C]" />
                      {driver.rating.toFixed(2)}
                    </span>
                  </div>
                  <h3 className="font-display font-extrabold text-lg truncate">
                    {driver.name}
                  </h3>
                  <div className="text-xs opacity-75 truncate">{driver.city}</div>
                  <div className="text-xs font-mono font-bold tabular-nums pt-0.5">
                    {driver.ridesCompleted} rides · {driver.vehicle}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Full Top 10 Ranked Table */}
        <div className="glass-card rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#141414]/10 dark:border-white/10 bg-[#141414]/[0.03] dark:bg-white/[0.04] text-xs font-bold text-[#141414]/65 dark:text-[#C0F11C]">
                  <th className="py-3.5 px-4 text-start">{t.topDrivers.rankCol}</th>
                  <th className="py-3.5 px-4 text-start">{t.topDrivers.driverCol}</th>
                  <th className="py-3.5 px-4 text-start">{t.topDrivers.vehicleCol}</th>
                  <th className="py-3.5 px-4 text-start">{t.topDrivers.ridesCol}</th>
                  <th className="py-3.5 px-4 text-start">{t.topDrivers.ratingCol}</th>
                  <th className="py-3.5 px-4 text-start">{t.topDrivers.levelCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414]/8 dark:divide-white/10">
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-sm text-[#141414]/60 dark:text-white/60"
                    >
                      {t.topDrivers.noResults}
                    </td>
                  </tr>
                ) : (
                  filtered.map((d) => (
                    <tr
                      key={d.id}
                      className="hover:bg-[#C0F11C]/10 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-bold tabular-nums text-[#141414] dark:text-white">
                        <span className="inline-flex items-center gap-1.5">
                          {d.rank <= 3 && (
                            <Medal
                              className={`w-4 h-4 ${
                                d.rank === 1
                                  ? 'text-[#7fa300] dark:text-[#C0F11C]'
                                  : d.rank === 2
                                  ? 'text-amber-500'
                                  : 'text-slate-400'
                              }`}
                            />
                          )}
                          #{d.rank}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#141414] dark:text-white">{d.name}</div>
                        <div className="text-xs text-[#141414]/60 dark:text-white/65">{d.city}</div>
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-[#141414]/80 dark:text-white/80">
                        {d.vehicle}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold tabular-nums text-[#141414] dark:text-[#C0F11C]">
                        {d.ridesCompleted}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold tabular-nums text-[#141414] dark:text-white">
                        {d.rating.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-xs font-bold text-[#141414] dark:text-white/90">
                        {getLevelLabel(d.level)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </RevealSection>
  );
};
