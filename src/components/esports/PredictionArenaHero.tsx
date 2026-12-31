'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield,
  CheckCircle,
  Trophy,
  Flame,
  Users,
  Coins,
  Clock,
  TrendingUp,
  Zap,
  ChevronRight,
  Star,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

// ── Countdown hook ──────────────────────────────────────────────
function useCountdown(targetDate: Date) {
  const calcTimeLeft = useCallback(() => {
    const diff = targetDate.getTime() - Date.now();
    if (diff <= 0) return { hours: 0, minutes: 0, seconds: 0, expired: true };
    return {
      hours: Math.floor(diff / (1000 * 60 * 60)),
      minutes: Math.floor((diff / (1000 * 60)) % 60),
      seconds: Math.floor((diff / 1000) % 60),
      expired: false,
    };
  }, [targetDate]);

  const [timeLeft, setTimeLeft] = useState(calcTimeLeft);

  useEffect(() => {
    const timer = setInterval(() => setTimeLeft(calcTimeLeft()), 1000);
    return () => clearInterval(timer);
  }, [calcTimeLeft]);

  return timeLeft;
}

// ── Animated digit block ───────────────────────────────────────
function DigitBlock({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <motion.div
        key={value}
        initial={{ y: -8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="flex items-center justify-center h-10 w-10 sm:h-12 sm:w-12 rounded-lg font-mono text-lg sm:text-2xl font-bold"
        style={{
          background: 'linear-gradient(180deg, rgba(0,212,255,0.15) 0%, rgba(0,212,255,0.05) 100%)',
          border: '1px solid rgba(0,212,255,0.3)',
          color: '#00d4ff',
          textShadow: '0 0 8px rgba(0,212,255,0.5)',
        }}
      >
        {String(value).padStart(2, '0')}
      </motion.div>
      <span className="text-[10px] sm:text-xs text-white/40 uppercase tracking-wider">{label}</span>
    </div>
  );
}

// ── Arena background visual ────────────────────────────────────
function ArenaVisual() {
  return (
    <div className="relative w-full h-32 sm:h-48 lg:h-64 overflow-hidden">
      {/* Radial glow base */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 120%, rgba(0,212,255,0.18) 0%, rgba(0,212,255,0.04) 50%, transparent 70%)',
        }}
      />

      {/* Animated concentric rings */}
      {[0, 1, 2, 3].map((i) => (
        <motion.div
          key={i}
          className="absolute rounded-full border left-1/2 top-1/2"
          style={{
            borderColor: `rgba(0,212,255,${0.08 + i * 0.04})`,
            width: `${120 + i * 60}px`,
            height: `${120 + i * 60}px`,
            x: '-50%',
            y: '-50%',
          }}
          animate={{
            scale: [1, 1.08, 1],
            opacity: [0.4, 0.8, 0.4],
          }}
          transition={{
            duration: 3 + i * 0.5,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: i * 0.4,
          }}
        />
      ))}

      {/* Floating particles */}
      {[...Array(8)].map((_, i) => (
        <motion.div
          key={`p-${i}`}
          className="absolute rounded-full"
          style={{
            width: `${2 + (i % 3) * 2}px`,
            height: `${2 + (i % 3) * 2}px`,
            background: '#00d4ff',
            boxShadow: '0 0 6px rgba(0,212,255,0.6)',
            left: `${15 + (i * 12) % 70}%`,
            top: `${20 + (i * 17) % 60}%`,
          }}
          animate={{
            y: [-12, 12, -12],
            opacity: [0.2, 0.9, 0.2],
          }}
          transition={{
            duration: 3 + (i % 3),
            repeat: Infinity,
            ease: 'easeInOut',
            delay: i * 0.5,
          }}
        />
      ))}

      {/* Grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(0,212,255,1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0,212,255,1) 1px, transparent 1px)
          `,
          backgroundSize: '24px 24px',
        }}
      />

      {/* Horizontal scan line */}
      <motion.div
        className="absolute left-0 right-0 h-[1px]"
        style={{
          background: 'linear-gradient(90deg, transparent, rgba(0,212,255,0.4), transparent)',
        }}
        animate={{ top: ['0%', '100%', '0%'] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
      />
    </div>
  );
}

// ── Fair play verified badge ────────────────────────────────────
function VerifiedFairPlayBadge() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, delay: 0.8, ease: 'easeOut' }}
      className="relative"
    >
      {/* Glow behind */}
      <div
        className="absolute -inset-1 rounded-full blur-md"
        style={{ background: 'rgba(16,185,129,0.2)' }}
      />

      <div
        className="relative inline-flex items-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 rounded-full"
        style={{
          background: 'linear-gradient(135deg, rgba(16,185,129,0.12), rgba(16,185,129,0.05))',
          border: '1px solid rgba(16,185,129,0.35)',
          boxShadow: '0 0 16px rgba(16,185,129,0.1)',
        }}
      >
        <motion.div
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
        >
          <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
        </motion.div>
        <div className="flex flex-col">
          <span className="text-xs sm:text-sm font-bold text-emerald-300 tracking-wide">
            VERIFICADO JUSTO
          </span>
          <span className="text-[9px] sm:text-[10px] text-emerald-400/60 leading-none mt-0.5">
            Sem dinheiro real · Moedas virtuais
          </span>
        </div>
        <CheckCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400/70" />
      </div>
    </motion.div>
  );
}

// ── Main component ──────────────────────────────────────────────
export default function PredictionArenaHero() {
  return (
    <section className="relative w-full overflow-hidden" aria-label="Arena de Previsões Hero">
      {/* Background */}
      <div
        className="absolute inset-0 -z-10"
        style={{
          background:
            'linear-gradient(180deg, #0a0e1a 0%, #0d1321 40%, #111827 100%)',
        }}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
        {/* ── Arena Visual ── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
          className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl pointer-events-none"
        >
          <ArenaVisual />
        </motion.div>

        {/* ── Header ── */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="flex flex-col items-center text-center mb-6 sm:mb-8"
        >
          <Badge
            variant="outline"
            className="mb-3 text-[10px] sm:text-xs font-medium tracking-widest uppercase"
            style={{
              borderColor: 'rgba(0,212,255,0.3)',
              color: '#00d4ff',
              background: 'rgba(0,212,255,0.06)',
            }}
          >
            <Zap className="w-3 h-3 mr-1" />
            Predict & Compete
          </Badge>

          <h1
            className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight"
            style={{
              color: '#00d4ff',
              textShadow:
                '0 0 20px rgba(0,212,255,0.4), 0 0 60px rgba(0,212,255,0.15), 0 2px 4px rgba(0,0,0,0.6)',
            }}
          >
            ARENA DE PREVISÕES
          </h1>

          <p className="mt-2 text-sm sm:text-base text-white/50 max-w-md">
            Mostra o teu conhecimento. Sobe no ranking. Ganha prémios.
          </p>
        </motion.div>

        {/* ── Bottom CTA ── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 1.1 }}
          className="flex justify-center mt-8"
        >
          <motion.button
            whileHover={{ scale: 1.03, boxShadow: '0 0 30px rgba(0,212,255,0.3)' }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center gap-2 px-6 py-3 sm:px-8 sm:py-3.5 rounded-full font-semibold text-sm sm:text-base text-white transition-all"
            style={{
              background: 'linear-gradient(135deg, #0891b2, #06b6d4)',
              boxShadow: '0 0 20px rgba(0,212,255,0.2)',
            }}
          >
            Fazer Previsão Agora
            <ChevronRight className="w-4 h-4" />
          </motion.button>
        </motion.div>
      </div>
    </section>
  );
}
