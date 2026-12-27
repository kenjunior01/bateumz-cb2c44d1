import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Home, Gamepad2, Radio, Store, LayoutGrid } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useMobileNav } from "@/contexts/MobileNavigationContext";
import { useSoundEffects } from "@/hooks/useSoundEffects";
import { DESTINOS_RAIL, rotaAtiva, semNavGlobal, type ItemNav } from "@/lib/navegacao";

type TabDef = ItemNav & { teste: string };

/* Barra inferior do telemóvel (<768 px; o tablet usa o rail lateral):
   5 destinos com etiqueta, na zona do polegar — Início · Jogos · AO VIVO
   (botão central elevado) · Mercado · Menu. «Menu» abre o catálogo completo
   (todas as áreas, conta e painel do tipo de utilizador), por isso nenhuma
   funcionalidade fica a mais de dois toques, em qualquer página. */
const rail = (href: string) => DESTINOS_RAIL.find((d) => d.href === href)!;
const TABS_ESQ: TabDef[] = [
  { ...rail("/"), icon: Home, teste: "mob-tab-home" },
  { ...rail("/jogos"), icon: Gamepad2, teste: "mob-tab-jogos" },
];
const TAB_MERCADO: TabDef = { ...rail("/marketplace"), icon: Store, labelKey: "navx.mercado", teste: "mob-tab-mercado" };
const LIVE = rail("/lives");

const BottomTabBar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { sfx } = useSoundEffects();
  const { menuOpen, toggleMenu, closeMenu } = useMobileNav();

  if (semNavGlobal(location.pathname)) return null;

  const go = (href: string) => {
    sfx.tabClick();
    closeMenu();
    navigate(href);
  };

  return (
    <nav
      className="mob-bottom-bar md:hidden safe-area-bottom"
      style={menuOpen ? { zIndex: 102 } : undefined}
      data-device-nav="compact"
      aria-label={t("mob.menu")}
    >
      <div className="mob-bottom-bar-glow" />
      <div className="mob-bottom-bar-inner">
        {TABS_ESQ.map((tab) => (
          <BottomTab key={tab.href} tab={tab} active={!menuOpen && rotaAtiva(location.pathname, tab)} onGo={go} t={t} />
        ))}

        <button
          onClick={() => go(LIVE.href)}
          data-testid="mob-tab-live"
          aria-label={t("tab.live")}
          aria-current={rotaAtiva(location.pathname, LIVE) ? "page" : undefined}
          className="btn-press relative -mt-7 flex w-[72px] flex-col items-center"
        >
          <motion.span whileTap={{ scale: 0.88 }} className="mob-world-fab">
            <Radio className="h-6 w-6 text-white drop-shadow" />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-400 shadow-[0_0_6px_rgba(244,63,94,0.95)]">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-60" />
            </span>
          </motion.span>
          <span className="mob-world-fab-label">{t("tab.live")}</span>
        </button>

        <BottomTab tab={TAB_MERCADO} active={!menuOpen && rotaAtiva(location.pathname, TAB_MERCADO)} onGo={go} t={t} />

        <button
          onClick={() => { sfx.tabClick(); toggleMenu(); }}
          data-testid="mob-tab-menu"
          aria-expanded={menuOpen}
          aria-haspopup="dialog"
          className={"btn-press mob-bottom-tab " + (menuOpen ? "mob-bottom-tab-active" : "")}
        >
          <LayoutGrid className={"mob-bottom-tab-icon " + (menuOpen ? "mob-bottom-tab-icon-active" : "")} />
          <span className={"mob-bottom-tab-label " + (menuOpen ? "mob-bottom-tab-label-active" : "")}>{t("mob.menu")}</span>
        </button>
      </div>
    </nav>
  );
};

function BottomTab({
  tab,
  active,
  onGo,
  t,
}: {
  tab: TabDef;
  active: boolean;
  onGo: (href: string) => void;
  t: (key: string, vars?: Record<string, string>) => string;
}) {
  return (
    <button
      onClick={() => onGo(tab.href)}
      data-testid={tab.teste}
      aria-current={active ? "page" : undefined}
      className={"btn-press mob-bottom-tab " + (active ? "mob-bottom-tab-active" : "")}
    >
      {active && (
        <motion.div
          layoutId="bottom-tab-glow"
          className="breathing-glow mob-bottom-tab-glow"
          style={{ "--glow-color": "#a855f7" } as React.CSSProperties}
          transition={{ type: "spring", stiffness: 400, damping: 28 }}
        />
      )}
      {active && (
        <motion.div
          layoutId="bottom-tab-dot"
          className="mob-bottom-tab-dot"
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
        />
      )}
      <tab.icon className={"mob-bottom-tab-icon " + (active ? "mob-bottom-tab-icon-active" : "")} />
      <span className={"mob-bottom-tab-label " + (active ? "mob-bottom-tab-label-active" : "")}>
        {t(tab.labelKey)}
      </span>
    </button>
  );
}

export default BottomTabBar;
