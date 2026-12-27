'use client';

import { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Ticket, Gift, Crown, Star, ChevronLeft,
  Menu, X, Sparkles, Trophy, Flame, Calendar, Store,
} from 'lucide-react';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import SoundSettings from '@/components/SoundSettings';
import GlowOrb from '@/components/ui/GlowOrb';
import ParticleTrail from '@/components/ui/ParticleTrail';
import ButtonRipple from '@/components/ui/ButtonRipple';
import ShimmerText from '@/components/ui/ShimmerText';
import ScrollReveal from '@/components/ui/ScrollReveal';

const NAV_ITEMS = [
  { icon: Store, label: 'Mercado', path: '/marketplace' },
  { icon: Ticket, label: 'Sorteios', path: '/marketplace?tab=raffles' },
  { icon: Trophy, label: 'Concursos', path: '/concursos' },
  { icon: Flame, label: 'Instant Win', path: '/instant-win' },
  { icon: Calendar, label: 'Histórico', path: '/historico' },
  { icon: Gift, label: 'Meus Bilhetes', path: '/my-tickets' },
];

export default function SorteiosLayout() {
  const { sfx } = useSoundEffects();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isMercado = location.pathname.startsWith('/marketplace');
  const isActive = (path: string) => {
    if (path === '/marketplace') return location.pathname.startsWith('/marketplace') && !location.search.includes('tab=raffles');
    if (path.startsWith('/marketplace?')) return location.pathname.startsWith('/marketplace') && location.search.includes('tab=raffles');
    return location.pathname.startsWith(path);
  };

  const handleNavClick = (path: string) => {
    sfx.tabClick();
    navigate(path);
    setMobileMenuOpen(false);
  };

  return (
    <div
      className={`${isMercado ? 'area-mercado' : 'area-sorteios'} min-h-screen relative overflow-x-hidden`}
      style={{ background: 'var(--area-bg)', color: isMercado ? '#f8fafc' : 'var(--area-text)' }}
    >
      <div className="area-floating-particles">
        <span /><span /><span /><span /><span /><span />
      </div>

      <nav
        className="fixed top-0 left-[var(--nav-lateral,0px)] right-0 h-14 z-50"
        style={{
          background: isMercado
            ? 'linear-gradient(180deg, rgba(7,11,18,0.98) 0%, rgba(7,11,18,0.92) 100%)'
            : 'linear-gradient(180deg, rgba(11,5,21,0.98) 0%, rgba(11,5,21,0.92) 100%)',
          borderBottom: isMercado ? '1px solid rgba(34, 211, 238, 0.14)' : '1px solid rgba(168, 85, 247, 0.1)',
          backdropFilter: 'blur(20px)',
        }}
      >
        <div className="flex items-center justify-between h-full px-3 md:px-6 max-w-[1400px] mx-auto">
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => { sfx.click(); navigate('/'); }}
              className="flex items-center justify-center w-8 h-8 rounded-lg hover:text-[#a855f7] hover:bg-[#a855f7]/5 transition-all duration-200"
              style={{ color: 'var(--area-text-muted)' }}
              aria-label="Voltar"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="h-6 w-px" style={{ background: 'rgba(168, 85, 247, 0.15)' }} />
            <button
              onClick={() => handleNavClick('/marketplace')}
              className="flex items-center gap-2.5 group"
            >
              <div
                className="relative flex items-center justify-center w-9 h-9 rounded-xl overflow-hidden"
                style={{
                  background: isMercado
                    ? 'linear-gradient(135deg, rgba(34, 211, 238, 0.18), rgba(232, 121, 249, 0.12))'
                    : 'linear-gradient(135deg, rgba(168, 85, 247, 0.15), rgba(245, 158, 11, 0.15))',
                  border: isMercado ? '1px solid rgba(34, 211, 238, 0.28)' : '1px solid rgba(168, 85, 247, 0.2)',
                }}
              >
                {isMercado
                  ? <Store className="w-4 h-4 text-cyan-300 relative z-10" />
                  : <Crown className="w-4 h-4 text-[#a855f7] relative z-10" />}
              </div>
              <div className="hidden xl:flex flex-col relative max-h-10 overflow-hidden">
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden" aria-hidden="true">
                  <GlowOrb
                    className="absolute -top-8 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                    color={isMercado ? '#22d3ee' : '#a855f7'}
                    secondaryColor={isMercado ? '#e879f9' : '#fbbf24'}
                    size={80}
                    intensity={0.5}
                    speed={6}
                    orbitRadius={0}
                    enableTrail={false}
                  />
                </span>
                <span
                  className="text-sm font-black tracking-wide sorteios-glow-purple"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {isMercado ? 'MERCADO BATEU' : 'SORTEIOS & PREMIOS'}
                </span>
                <span className={`text-[9px] tracking-widest font-medium uppercase ${isMercado ? 'text-cyan-400/50' : 'text-[#a855f7]/40'}`}>
                  {isMercado ? 'Procura. Confia. Leva.' : 'Ganhe. Sonhe. Conquiste.'}
                </span>
              </div>
            </button>
          </div>

          <div className="hidden md:flex min-w-0 flex-1 items-center justify-center gap-1 overflow-x-auto px-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <button
                  key={item.path}
                  onClick={() => handleNavClick(item.path)}
                  className={"relative flex items-center gap-1.5 px-2 py-1.5 text-xs font-semibold transition-all duration-300 rounded-full lg:px-3.5 " + (active ? 'text-white' : 'hover:text-white/80')}
                  style={!active ? { color: 'var(--area-text-muted)' } : {}}
                >
                  {active && (
                    <motion.div
                      layoutId="sorteios-nav-active"
                      className="absolute inset-0 rounded-full"
                      style={{
                        background: isMercado
                          ? 'linear-gradient(135deg, rgba(34, 211, 238, 0.16), rgba(232, 121, 249, 0.1))'
                          : 'linear-gradient(135deg, rgba(168, 85, 247, 0.15), rgba(236, 72, 153, 0.1))',
                        border: isMercado ? '1px solid rgba(34, 211, 238, 0.28)' : '1px solid rgba(168, 85, 247, 0.25)',
                        boxShadow: isMercado ? '0 0 20px rgba(34, 211, 238, 0.1)' : '0 0 20px rgba(168, 85, 247, 0.08)',
                      }}
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  <Icon className={"relative z-10 w-3.5 h-3.5 " + (active ? (isMercado ? 'text-cyan-300' : 'text-[#c084fc]') : '')} />
                  <span className="relative z-10 whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden lg:flex items-center">
              <SoundSettings />
            </div>
            <ButtonRipple
              className="hidden lg:flex"
              rippleColor="#fbbf24"
              soundEffect={sfx.click}
            >
              <motion.div
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full"
                style={{
                  background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(251, 191, 36, 0.1))',
                  border: '1px solid rgba(245, 158, 11, 0.2)',
                }}
                animate={{ scale: [1, 1.02, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              >
                <Sparkles className="w-3 h-3 text-[#fbbf24]" />
                <ShimmerText
                  colors={["#fbbf24", "#a855f7", "#fbbf24"]}
                  speed={3}
                  as="span"
                  className="text-[10px] font-bold"
                >
                  PREMIOS
                </ShimmerText>
              </motion.div>
            </ButtonRipple>

            <button
              onClick={() => {
                if (!mobileMenuOpen) { sfx.modalOpen(); } else { sfx.modalClose(); }
                setMobileMenuOpen(!mobileMenuOpen);
              }}
              className="hidden items-center justify-center w-8 h-8 rounded-lg hover:text-[#a855f7] hover:bg-[#a855f7]/5 transition-all duration-200"
              style={{ color: 'var(--area-text-muted)' }}
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="md:hidden overflow-hidden"
              style={{
                background: 'rgba(11,5,21,0.98)',
                borderBottom: '1px solid rgba(168, 85, 247, 0.08)',
              }}
            >
              <div className="px-4 py-3 flex flex-col gap-1">
                {NAV_ITEMS.map((item, index) => {
                  const Icon = item.icon;
                  const active = isActive(item.path);
                  return (
                    <motion.button
                      key={item.path}
                      initial={{ x: -12, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: index * 0.04, duration: 0.2, ease: 'easeOut' }}
                      onClick={() => handleNavClick(item.path)}
                      className={"flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 "}
                      style={active ? {
                        color: 'white',
                        background: isMercado
                          ? 'linear-gradient(135deg, rgba(34, 211, 238, 0.14), rgba(232, 121, 249, 0.08))'
                          : 'linear-gradient(135deg, rgba(168, 85, 247, 0.12), rgba(236, 72, 153, 0.08))',
                        border: isMercado ? '1px solid rgba(34, 211, 238, 0.24)' : '1px solid rgba(168, 85, 247, 0.2)',
                      } : { color: 'var(--area-text-muted)' }}
                    >
                      <Icon className={"w-4 h-4 " + (active ? (isMercado ? 'text-cyan-300' : 'text-[#c084fc]') : '')} />
                      <span>{item.label}</span>
                      {active && (
                        <motion.div
                          layoutId="sorteios-mobile-indicator"
                          className={`ml-auto w-1.5 h-1.5 rounded-full ${isMercado ? 'bg-cyan-400' : 'bg-[#a855f7]'}`}
                          style={{ boxShadow: isMercado ? '0 0 8px rgba(34, 211, 238, 0.5)' : '0 0 8px rgba(168, 85, 247, 0.5)' }}
                          transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                        />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <div className="fixed top-14 left-[var(--nav-lateral,0px)] right-0 h-px z-50"
        style={{
          background: 'linear-gradient(90deg, transparent 0%, rgba(168, 85, 247, 0.4) 25%, rgba(251, 191, 36, 0.3) 50%, rgba(236, 72, 153, 0.2) 75%, transparent 100%)',
        }}
      />

      <ParticleTrail
        className="absolute inset-0 z-[5] pointer-events-none"
        colors={["#a855f7", "#fbbf24", "#ec4899"]}
        particleSize={3}
        lifetime={40}
        spread={20}
      />
      <div className="h-14" />
      <nav
        className="md:hidden sticky top-14 z-40 flex gap-1.5 overflow-x-auto px-3 py-2 scrollbar-none"
        style={{
          background: 'rgba(8,6,16,0.96)',
          borderBottom: isMercado ? '1px solid rgba(34, 211, 238, 0.14)' : '1px solid rgba(168, 85, 247, 0.14)',
        }}
        aria-label={isMercado ? "Secções do mercado" : "Secções de sorteios"}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <button
              key={`mob-${item.path}`}
              onClick={() => handleNavClick(item.path)}
              className={"shrink-0 inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-xs font-bold " + (active ? "text-white" : "text-zinc-400")}
              style={active ? {
                background: isMercado
                  ? 'linear-gradient(135deg, rgba(34, 211, 238, 0.18), rgba(232, 121, 249, 0.12))'
                  : 'linear-gradient(135deg, rgba(168, 85, 247, 0.2), rgba(251, 191, 36, 0.1))',
                border: isMercado ? '1px solid rgba(34, 211, 238, 0.3)' : '1px solid rgba(168, 85, 247, 0.3)',
              } : { background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
            >
              <Icon className={"h-3.5 w-3.5 " + (active ? (isMercado ? "text-cyan-300" : "text-[#c084fc]") : "")} />
              {item.label}
            </button>
          );
        })}
      </nav>
      <ScrollReveal direction='up' delay={100} threshold={0.01}>
      <main className="relative z-10 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-0">
        <Outlet />
      </main>
      </ScrollReveal>
    </div>
  );
}
