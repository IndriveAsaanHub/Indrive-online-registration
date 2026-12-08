import React from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';

export const ScrollMotionBackdrop: React.FC = () => {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  const orb1Y = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const orb2Y = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const roadOffset = useTransform(scrollYProgress, [0, 1], [0, -180]);
  const ringRotate = useTransform(scrollYProgress, [0, 1], [0, 140]);

  return (
    <>
      <motion.div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[3px] bg-[#C0F11C] origin-left z-50 pointer-events-none"
        style={{ scaleX: smoothProgress }}
      />

      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      >
        <motion.div
          style={prefersReduced ? undefined : { y: orb1Y }}
          className="absolute -top-28 -right-20 w-[320px] h-[320px] sm:w-[440px] sm:h-[440px] rounded-full bg-[#C0F11C]/20 blur-2xl will-change-transform"
        />

        <motion.div
          style={prefersReduced ? undefined : { y: orb2Y }}
          className="absolute top-[42%] -left-24 w-[260px] h-[260px] sm:w-[380px] sm:h-[380px] rounded-full bg-[#C0F11C]/14 blur-2xl will-change-transform"
        />

        <motion.svg
          style={prefersReduced ? undefined : { y: roadOffset }}
          viewBox="0 0 1200 900"
          fill="none"
          className="absolute inset-0 w-full h-[120vh] opacity-35 text-[#141414] dark:text-white will-change-transform"
          preserveAspectRatio="none"
        >
          <path
            d="M-80 240 C 280 120, 560 440, 1280 180"
            stroke="currentColor"
            strokeOpacity="0.08"
            strokeWidth="2"
            strokeDasharray="10 12"
          />
          <path
            d="M-60 660 C 340 520, 740 780, 1260 540"
            stroke="#C0F11C"
            strokeOpacity="0.45"
            strokeWidth="2.5"
            strokeDasharray="14 14"
          />
        </motion.svg>

        <motion.div
          style={prefersReduced ? undefined : { rotate: ringRotate }}
          className="hidden md:block absolute bottom-20 right-12 w-44 h-44 rounded-full border border-dashed border-[#141414]/12 dark:border-[#C0F11C]/20 will-change-transform"
        />
      </div>
    </>
  );
};
