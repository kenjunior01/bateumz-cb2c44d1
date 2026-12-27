import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, PanelLeftClose, LogIn, UserPlus, LayoutGrid } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { getActiveLiveCount, subscribeActiveLiveCount } from "@/lib/liveCount";
import { DESTINOS_RAIL, GRUPOS_NAV, entradasDoRole, rotaAtiva, semNavGlobal, type ItemNav } from "@/lib/navegacao";

/* Navegação lateral para ecrãs ≥768 px (o telemóvel usa a barra inferior):
   · tablet e portátil pequeno (768–1279): rail de 76 px com os destinos de topo;
     «Menu» abre o catálogo completo por cima do conteúdo;
   · desktop (≥1280): barra lateral persistente com todas as áreas agrupadas
     (estilo Stake), recolhível para rail — a escolha fica guardada. */

const CHAVE_RECOLHIDA = "bateu_nav_lateral_recolhida";
const MQ_DESKTOP = "(min-width: 1280px)";

function useDesktopLargo(): boolean {
  const [largo, setLargo] = useState(() => typeof window !== "undefined" && window.matchMedia(MQ_DESKTOP).matches);
  useEffect(() => {
    const mq = window.matchMedia(MQ_DESKTOP);
    const aoMudar = () => setLargo(mq.matches);
    mq.addEventListener("change", aoMudar);
    return () => mq.removeEventListener("change", aoMudar);
  }, []);
  return largo;
}

export default function NavLateral() {
  const location = useLocation();
  const { user, role } = useAuth();
  const { t } = useLanguage();
  const largo = useDesktopLargo();
  const [recolhida, setRecolhida] = useState(() => {
    try { return localStorage.getItem(CHAVE_RECOLHIDA) === "1"; } catch { return false; }
  });
  const [painelAberto, setPainelAberto] = useState(false);
  const [aoVivo, setAoVivo] = useState(0);
  const ativa = !semNavGlobal(location.pathname);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle("com-nav-lateral", ativa);
    html.classList.toggle("nav-lateral-aberta", ativa && !recolhida);
    return () => { html.classList.remove("com-nav-lateral", "nav-lateral-aberta"); };
  }, [ativa, recolhida]);

  useEffect(() => { setPainelAberto(false); }, [location.pathname, location.search]);

  useEffect(() => {
    if (!painelAberto) return;
    const aoTeclar = (e: KeyboardEvent) => { if (e.key === "Escape") setPainelAberto(false); };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [painelAberto]);

  useEffect(() => {
    let vivo = true;
    getActiveLiveCount().then((n) => { if (vivo) setAoVivo(n ?? 0); });
    const sair = subscribeActiveLiveCount((n) => { if (vivo) setAoVivo(n ?? 0); });
    return () => { vivo = false; sair(); };
  }, []);

  if (!ativa) return null;

  const expandida = largo ? !recolhida : painelAberto;
  const sobreposta = !largo && painelAberto;

  const alternar = () => {
    if (largo) {
      const nova = !recolhida;
      setRecolhida(nova);
      try { localStorage.setItem(CHAVE_RECOLHIDA, nova ? "1" : "0"); } catch { /* armazenamento indisponível */ }
    } else {
      setPainelAberto((v) => !v);
    }
  };

  const doRole = user ? entradasDoRole(role) : [];

  return (
    <>
      <AnimatePresence>
        {sobreposta && (
          <motion.div
            key="nav-lateral-fundo"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[55] hidden bg-black/55 backdrop-blur-sm md:block"
            onClick={() => setPainelAberto(false)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>
      <aside
        className={"nav-lateral fixed inset-y-0 left-0 hidden flex-col md:flex " + (sobreposta ? "z-[56] shadow-2xl" : "z-[45]")}
        style={{ width: expandida ? (sobreposta ? 288 : 248) : 76 }}
        data-device-nav={largo ? "expanded" : "medium"}
        data-testid="nav-lateral"
        data-expandida={expandida ? "1" : "0"}
        aria-label={t("mob.menu")}
      >
        <div className={"flex h-14 shrink-0 items-center gap-2 border-b border-border/40 " + (expandida ? "px-3" : "justify-center")}>
          <button
            type="button"
            onClick={alternar}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-white/10 hover:text-white"
            aria-label={expandida ? t("navx.recolher") : t("navx.expandir")}
            aria-expanded={expandida}
            data-testid="nav-lateral-alternar"
          >
            {expandida ? <PanelLeftClose className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          {expandida && (
            <div className="grid flex-1 grid-cols-2 gap-1.5">
              <Link to="/jogos" className={"nav-lateral-mundo " + (rotaAtiva(location.pathname, DESTINOS_RAIL[1]) ? "nav-lateral-mundo-ativo" : "")} data-testid="nav-lateral-mundo-jogar">
                {t("navx.grupo.jogar")}
              </Link>
              <Link to="/marketplace" className={"nav-lateral-mundo " + (rotaAtiva(location.pathname, DESTINOS_RAIL[3]) ? "nav-lateral-mundo-ativo" : "")} data-testid="nav-lateral-mundo-comprar">
                {t("navx.grupo.comprar")}
              </Link>
            </div>
          )}
        </div>

        <nav className="nav-lateral-scroll flex-1 overflow-y-auto overflow-x-hidden px-2 py-3">
          {!expandida ? (
            <ul className="flex flex-col items-stretch gap-1">
              {DESTINOS_RAIL.map((item) => (
                <li key={item.href}><ItemRail item={item} ativo={rotaAtiva(location.pathname, item)} t={t} aoVivo={aoVivo} /></li>
              ))}
              {doRole.slice(0, 1).map((item) => (
                <li key={item.href}><ItemRail item={item} ativo={rotaAtiva(location.pathname, item)} t={t} aoVivo={0} /></li>
              ))}
              <li>
                <button type="button" onClick={alternar} className="nav-rail-item w-full" data-testid="nav-lateral-mais">
                  <LayoutGrid className="h-5 w-5" />
                  <span>{t("mob.menu")}</span>
                </button>
              </li>
            </ul>
          ) : (
            <div className="space-y-4">
              <ul className="space-y-0.5">
                <li><ItemLista item={DESTINOS_RAIL[0]} ativo={location.pathname === "/"} t={t} aoVivo={0} /></li>
                {doRole.map((item) => (
                  <li key={item.href}><ItemLista item={item} ativo={rotaAtiva(location.pathname, item)} t={t} aoVivo={0} destaque /></li>
                ))}
              </ul>
              {GRUPOS_NAV.filter((g) => !g.requerSessao || user).map((grupo) => (
                <section key={grupo.id} data-testid={`nav-lateral-grupo-${grupo.id}`}>
                  <h2 className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground/70">{t(grupo.titleKey)}</h2>
                  <ul className="space-y-0.5">
                    {grupo.items.map((item) => (
                      <li key={item.href}><ItemLista item={item} ativo={rotaAtiva(location.pathname, item)} t={t} aoVivo={aoVivo} /></li>
                    ))}
                  </ul>
                </section>
              ))}
              {!user && (
                <div className="grid grid-cols-2 gap-2 px-1" data-testid="nav-lateral-sessao">
                  <Link to="/login" className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/15 text-sm font-semibold hover:bg-white/10">
                    <LogIn className="h-4 w-4" /> {t("nav.signin")}
                  </Link>
                  <Link to="/register" className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary text-sm font-bold text-primary-foreground hover:opacity-90">
                    <UserPlus className="h-4 w-4" /> {t("nav.signup")}
                  </Link>
                </div>
              )}
            </div>
          )}
        </nav>
      </aside>
    </>
  );
}

type PropsItem = { item: ItemNav; ativo: boolean; t: (k: string) => string; aoVivo: number; destaque?: boolean };

function ItemRail({ item, ativo, t, aoVivo }: PropsItem) {
  return (
    <Link
      to={item.href}
      className={"nav-rail-item " + (ativo ? "nav-rail-item-ativo" : "")}
      aria-current={ativo ? "page" : undefined}
      data-testid={`nav-rail-${item.href.replace(/\W+/g, "") || "inicio"}`}
    >
      <span className="relative">
        <item.icon className="h-5 w-5" />
        {item.live && aoVivo > 0 && <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.9)]" />}
      </span>
      <span>{t(item.labelKey)}</span>
    </Link>
  );
}

function ItemLista({ item, ativo, t, aoVivo, destaque }: PropsItem) {
  return (
    <Link
      to={item.href}
      className={"nav-lateral-item " + (ativo ? "nav-lateral-item-ativo " : "") + (destaque ? "nav-lateral-item-destaque" : "")}
      aria-current={ativo ? "page" : undefined}
      data-testid={`nav-lateral-${item.href.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "inicio"}`}
    >
      <item.icon className="h-[18px] w-[18px] shrink-0" />
      <span className="truncate">{t(item.labelKey)}</span>
      {item.live && aoVivo > 0 && (
        <span className="ml-auto rounded-full bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-rose-500">{aoVivo > 99 ? "99+" : aoVivo}</span>
      )}
    </Link>
  );
}
