import { useState, useEffect, useRef, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { motion, AnimatePresence, useDragControls, type PanInfo } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { ChevronRight, Radio, Search, Bell, Wallet, Star, LogOut, Settings, X, Clock, Play, Zap, LogIn, CreditCard } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useMobileNav } from "@/contexts/MobileNavigationContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import RegionCountrySwitcher from "@/components/RegionCountrySwitcher";
import ThemeToggle from "@/components/ThemeToggle";
import { abrirBuscaGlobal } from "@/components/search/GlobalSearch";
import { supabase } from "@/integrations/supabase/client";
import { useContagensMenu } from "@/hooks/useContagensMenu";
import {
  GRUPOS_NAV, destinoAtual, destinoDe, entradasDoRole, grupoDaRota, notificacoesDoRole, painelDoRole, rotaAtiva,
  type GrupoNav, type IdGrupo, type ItemNav,
} from "@/lib/navegacao";

/* Menu do telemóvel: folha que sobe da barra inferior (zona do polegar), em vez de
   uma página cheia de mosaicos. Cima → baixo pela ordem de uso:
   pesquisa · conta (saldo, pontos, alertas, painel do tipo de conta) · separadores
   dos mundos (Jogar · Ganhar · Comprar · Conta) com destaque e destinos com uma
   frase que diz o que se faz lá · recentes · ajuda · idioma/tema.
   Arrasta a pega para baixo, toca fora ou Esc para fechar. */

const RECENT_PAGES_KEY = "bateu_recent_pages";
const MAX_RECENT = 6;

function trackPageVisit(path: string) {
  if (path === "/") return;
  try {
    const raw = sessionStorage.getItem(RECENT_PAGES_KEY);
    const pages: string[] = raw ? JSON.parse(raw) : [];
    const filtered = pages.filter((p) => p !== path);
    filtered.unshift(path);
    sessionStorage.setItem(RECENT_PAGES_KEY, JSON.stringify(filtered.slice(0, MAX_RECENT)));
  } catch { /* noop */ }
}

export function useTrackRecentPages() {
  const location = useLocation();
  const chave = destinoAtual(location.pathname, location.search);
  useEffect(() => { trackPageVisit(chave); }, [chave]);
}

const ROUTE_META: Record<string, ItemNav> = {
  ...Object.fromEntries(GRUPOS_NAV.flatMap((g) => g.items).map((i) => [destinoDe(i), i])),
  "/lives-agora": { href: "/lives-agora", icon: Radio, labelKey: "mob.liveNow" },
  "/prestacoes/catalogo": { href: "/prestacoes/catalogo", icon: CreditCard, labelKey: "menu.installments" },
};

const estiloAcento = (acento: string) => ({ "--menu-acento": acento }) as CSSProperties;

type Destaque = { href: string; emoji: string; tituloKey: string; subKey: string; testid?: string };
const DESTAQUE: Partial<Record<IdGrupo, Destaque>> = {
  jogar: { href: "/lives?game=kart", emoji: "🏎️", tituloKey: "navx.kart.titulo", subKey: "navx.kart.sub", testid: "menu-mundo-aberto" },
  ganhar: { href: "/instant-win", emoji: "✨", tituloKey: "navx.instant.titulo", subKey: "navx.instant.sub" },
  comprar: { href: "/leiloes", emoji: "🔨", tituloKey: "navx.leilao.titulo", subKey: "navx.leilao.sub" },
};

export default function MobileMenuDrawer() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, role, signOut } = useAuth();
  const { t } = useLanguage();
  const { format } = useCurrency();
  const { menuOpen, setMenuOpen } = useMobileNav();
  const arrasto = useDragControls();
  const { aoVivo, leiloes } = useContagensMenu({ realtime: true });

  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [unread, setUnread] = useState(0);
  const [recentPages, setRecentPages] = useState<string[]>([]);
  const separadores = GRUPOS_NAV.filter((g) => g.id !== "ajuda" && (!g.requerSessao || user));
  const [aba, setAba] = useState<IdGrupo>("jogar");
  /* ao escolher um destino a folha esconde-se num render próprio e só depois se navega:
     páginas pesadas demoram a montar e a folha ficaria por cima da página nova */
  const [escondida, setEscondida] = useState(false);

  const folhaRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setMenuOpen(false); }, [location.pathname, location.search, setMenuOpen]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const aoMudar = () => { if (mq.matches) setMenuOpen(false); };
    mq.addEventListener("change", aoMudar);
    return () => mq.removeEventListener("change", aoMudar);
  }, [setMenuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    setEscondida(false);
    const atual = grupoDaRota(location.pathname, location.search);
    setAba(atual && atual !== "ajuda" && (atual !== "conta" || user) ? atual : "jogar");
    try {
      const raw = sessionStorage.getItem(RECENT_PAGES_KEY);
      setRecentPages(raw ? JSON.parse(raw) : []);
    } catch { /* noop */ }
    /* diálogo modal: o foco entra na folha, fica preso nela e volta a quem a abriu */
    const anterior = document.activeElement as HTMLElement | null;
    const entrada = requestAnimationFrame(() => folhaRef.current?.querySelector<HTMLElement>("[data-testid='menu-pesquisar']")?.focus());
    const aoTeclar = (e: KeyboardEvent) => {
      /* menus de idioma/país vivem num portal no body: deixá-los gerir o próprio teclado */
      if ((document.activeElement as HTMLElement | null)?.closest("[data-radix-popper-content-wrapper], [role='menu'], [role='listbox']")) return;
      if (e.key === "Escape") { setMenuOpen(false); return; }
      if (e.key !== "Tab" || !folhaRef.current) return;
      const focaveis = [...folhaRef.current.querySelectorAll<HTMLElement>("button, a[href], input, select, [tabindex]:not([tabindex='-1'])")]
        .filter((el) => !el.hasAttribute("disabled") && el.offsetParent !== null);
      if (!focaveis.length) return;
      const primeiro = focaveis[0], ultimo = focaveis[focaveis.length - 1];
      const dentro = folhaRef.current.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === primeiro || !dentro)) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && (document.activeElement === ultimo || !dentro)) { e.preventDefault(); primeiro.focus(); }
    };
    window.addEventListener("keydown", aoTeclar);
    return () => {
      cancelAnimationFrame(entrada);
      window.removeEventListener("keydown", aoTeclar);
      if (anterior && document.contains(anterior)) anterior.focus({ preventScroll: true });
    };
    // abre no mundo da página actual sempre que a folha abre
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuOpen]);

  useEffect(() => {
    if (!user) { setWalletBalance(null); setUnread(0); return; }
    let mounted = true;
    const load = async () => {
      const { data: wd } = await (supabase as any)
        .from("wallets").select("balance").eq("user_id", user.id).single();
      if (mounted && wd) setWalletBalance(wd.balance);
      const { count } = await (supabase as any)
        .from("notifications").select("id", { count: "exact", head: true })
        .eq("user_id", user.id).eq("read", false);
      if (mounted) setUnread(count || 0);
    };
    load();
    const ch = supabase
      .channel("mob-menu-data")
      .on("postgres_changes", { event: "*", schema: "public", table: "wallets", filter: "user_id=eq." + user.id }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: "user_id=eq." + user.id }, () => load())
      .subscribe();
    return () => { mounted = false; supabase.removeChannel(ch); };
  }, [user]);

  const ir = (href: string, requerSessao = false) => {
    flushSync(() => setEscondida(true));
    setMenuOpen(false);
    requestAnimationFrame(() => setTimeout(() => navigate(requerSessao && !user ? "/login" : href), 0));
  };

  const aoLargar = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 600) setMenuOpen(false);
  };

  if (location.pathname.startsWith("/overlay")) return null;

  const grupo = separadores.find((g) => g.id === aba) ?? separadores[0];
  const ajuda = GRUPOS_NAV.find((g) => g.id === "ajuda")!;
  const entradasPainel = user ? entradasDoRole(role).filter((e) => e.href !== "/profile") : [];
  const saudacao = role === "admin" || role === "superadmin" ? t("mob.admin") : role === "business" ? t("mob.business") : role === "regional_manager" ? t("navx.painel.regional") : t("mob.hiUser");
  const recentes = recentPages.filter((p) => ROUTE_META[p] && p !== destinoAtual(location.pathname, location.search));
  const contagem = (item: ItemNav) => (item.live ? aoVivo : item.href === "/leiloes" ? leiloes : 0);
  const destaque = DESTAQUE[grupo.id];

  return (
    <AnimatePresence>
      {menuOpen && (
        <>
          <motion.div
            key="mob-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={escondida ? { display: "none" } : undefined}
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm md:hidden"
            onClick={() => setMenuOpen(false)}
          />

          <motion.div
            key="mob-drawer"
            ref={folhaRef}
            role="dialog"
            aria-modal="true"
            aria-label={t("mob.menu")}
            data-testid="menu-folha"
            className="menu-folha fixed inset-x-0 bottom-0 z-[101] flex flex-col md:hidden"
            initial={{ y: "100%" }}
            animate={{ y: 0, transition: { type: "spring", stiffness: 340, damping: 34 } }}
            exit={{ y: "100%", transition: { duration: 0.2, ease: "easeIn" } }}
            style={escondida ? { display: "none" } : undefined}
            drag="y"
            dragControls={arrasto}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={aoLargar}
          >
            <div className="shrink-0 touch-none px-4 pt-2" onPointerDown={(e) => arrasto.start(e)}>
              <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-muted-foreground/30" aria-hidden="true" />
              <div className="flex items-center gap-3">
                {user ? (
                  <button onClick={() => ir(painelDoRole(role))} className="flex min-w-0 flex-1 items-center gap-3 text-left" data-testid="menu-conta">
                    <span className="menu-avatar">{(user.email ?? "U").charAt(0).toUpperCase()}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-extrabold leading-tight">{saudacao}</span>
                      <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
                    </span>
                  </button>
                ) : (
                  <span className="flex-1 font-display text-lg font-extrabold">{t("mob.menu")}</span>
                )}
                <button
                  onClick={() => setMenuOpen(false)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground"
                  aria-label={t("navx.recolher")}
                  data-testid="menu-fechar"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="menu-folha-scroll flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-3">
              <button
                onClick={() => { setMenuOpen(false); abrirBuscaGlobal(); }}
                className="flex h-12 w-full items-center gap-3 rounded-2xl border border-border bg-card px-4 text-left"
                data-testid="menu-pesquisar"
              >
                <Search className="h-[18px] w-[18px] text-muted-foreground" />
                <span className="flex-1 truncate text-sm text-muted-foreground">{t("mob.searchPlaceholder")}</span>
              </button>

              {user ? (
                <div className="mt-3 grid grid-cols-3 gap-2" data-testid="menu-resumo-conta">
                  <ResumoConta icon={Wallet} rotulo={t("navx.saldo")} valor={walletBalance !== null ? format(walletBalance) : "—"} onClick={() => ir("/wallet")} acento="252 83% 66%" />
                  <ResumoConta icon={Star} rotulo={t("mob.points")} valor="" onClick={() => ir("/my-points")} acento="43 96% 50%" />
                  <ResumoConta icon={Bell} rotulo={t("mob.alerts")} valor={unread > 0 ? String(unread > 9 ? "9+" : unread) : ""} onClick={() => ir(notificacoesDoRole(role))} acento="350 89% 60%" />
                </div>
              ) : (
                <div className="menu-convite mt-3" data-testid="menu-convite">
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-extrabold leading-tight text-white">{t("navx.entrarTitulo")}</p>
                    <p className="mt-0.5 text-xs text-white/80">{t("navx.entrarSub")}</p>
                  </div>
                  <div className="flex shrink-0 flex-col gap-1.5">
                    <button onClick={() => ir("/register")} className="flex h-9 items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-[13px] font-extrabold text-slate-900">
                      <Zap className="h-3.5 w-3.5" /> {t("mob.signup")}
                    </button>
                    <button onClick={() => ir("/login")} className="flex h-9 items-center justify-center gap-1.5 rounded-xl border border-white/40 px-3 text-[13px] font-bold text-white">
                      <LogIn className="h-3.5 w-3.5" /> {t("mob.signin")}
                    </button>
                  </div>
                </div>
              )}

              {entradasPainel.length > 0 && (
                <div className="mt-2 grid grid-cols-2 gap-2" data-testid="mob-menu-painel">
                  {entradasPainel.map((e) => (
                    <button
                      key={e.href}
                      onClick={() => ir(e.href, true)}
                      className="flex min-h-12 items-center gap-2 rounded-2xl border border-primary/25 bg-primary/5 px-3 text-left text-[13px] font-bold"
                    >
                      <e.icon className="h-4 w-4 shrink-0 text-primary" />
                      <span className="leading-tight">{t(e.labelKey)}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="menu-abas mt-4" role="tablist" aria-label={t("navx.explorar")}>
                {separadores.map((g) => (
                  <button
                    key={g.id}
                    role="tab"
                    aria-selected={g.id === grupo.id}
                    aria-controls="menu-painel-aba"
                    onClick={() => setAba(g.id)}
                    className={"menu-aba " + (g.id === grupo.id ? "menu-aba-ativa" : "")}
                    style={estiloAcento(g.acento)}
                    data-testid={`menu-aba-${g.id}`}
                  >
                    <g.icon className="h-4 w-4" />
                    <span>{t(g.titleKey)}</span>
                  </button>
                ))}
              </div>

              <div id="menu-painel-aba" role="tabpanel" className="mt-3" style={estiloAcento(grupo.acento)} data-testid={`menu-painel-${grupo.id}`}>
                {destaque && (
                  <button onClick={() => ir(destaque.href)} className={"menu-destaque menu-destaque-" + grupo.id} data-testid={destaque.testid}>
                    <span className="menu-destaque-emoji" aria-hidden="true">{destaque.emoji}</span>
                    <span className="min-w-0 flex-1 text-left">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-white/75">{t("navx.emDestaque")}</span>
                      <span className="block text-base font-extrabold leading-tight text-white">{t(destaque.tituloKey)}</span>
                      <span className="block truncate text-xs text-white/85">
                        {grupo.id === "comprar" && leiloes > 0 ? t("navx.leiloesDecorrer", { n: String(leiloes) }) : t(destaque.subKey)}
                      </span>
                    </span>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/25">
                      <Play className="h-4 w-4 fill-white text-white" />
                    </span>
                  </button>
                )}
                <ul className="menu-lista mt-2">
                  {grupo.items.map((item) => (
                    <li key={destinoDe(item)}>
                      <LinhaDestino
                        item={item}
                        grupo={grupo}
                        ativo={rotaAtiva(location.pathname, item, location.search)}
                        contagem={contagem(item)}
                        t={t}
                        onClick={() => ir(destinoDe(item), grupo.requerSessao)}
                      />
                    </li>
                  ))}
                </ul>
              </div>

              {recentes.length > 0 && (
                <section className="mt-4">
                  <h2 className="mb-2 flex items-center gap-1.5 px-1 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                    <Clock className="h-3 w-3" /> {t("mob.recent")}
                  </h2>
                  <div className="menu-folha-scroll -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
                    {recentes.map((path) => {
                      const meta = ROUTE_META[path];
                      return (
                        <button key={path} onClick={() => ir(path)} className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-semibold">
                          <meta.icon className="h-3.5 w-3.5 text-primary" />
                          {t(meta.labelKey)}
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              <section className="mt-4" data-testid="menu-ajuda">
                <h2 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{t("navx.ajudaInfo")}</h2>
                <div className="grid grid-cols-2 gap-1.5">
                  {ajuda.items.map((item) => (
                    <button key={item.href} onClick={() => ir(item.href)} className="flex h-11 items-center gap-2 rounded-xl bg-secondary/60 px-3 text-left text-[13px] font-semibold">
                      <item.icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{t(item.labelKey)}</span>
                    </button>
                  ))}
                </div>
              </section>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 border-t border-border pt-4">
                <LanguageSwitcher />
                <RegionCountrySwitcher compact />
                <ThemeToggle />
                {user && (
                  <>
                    <button onClick={() => ir(role === "business" ? "/dashboard/settings" : "/profile")} className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-muted-foreground hover:bg-secondary" data-testid="menu-definicoes">
                      <Settings className="h-4 w-4" /> {t("mob.settings")}
                    </button>
                    <button onClick={() => { setMenuOpen(false); signOut(); }} className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-muted-foreground hover:bg-secondary">
                      <LogOut className="h-4 w-4" /> {t("mob.logout")}
                    </button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function ResumoConta({ icon: Icone, rotulo, valor, onClick, acento }: { icon: typeof Wallet; rotulo: string; valor: string; onClick: () => void; acento: string }) {
  return (
    <button onClick={onClick} className="menu-resumo" style={estiloAcento(acento)}>
      <span className="menu-resumo-icone"><Icone className="h-4 w-4" /></span>
      <span className="text-[11px] font-semibold text-muted-foreground">{rotulo}</span>
      {valor && <span className="truncate text-[13px] font-extrabold tabular-nums">{valor}</span>}
    </button>
  );
}

function LinhaDestino({
  item, grupo, ativo, contagem, t, onClick,
}: { item: ItemNav; grupo: GrupoNav; ativo: boolean; contagem: number; t: (k: string, v?: Record<string, string>) => string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={"menu-linha " + (ativo ? "menu-linha-ativa" : "")}
      style={estiloAcento(item.acento ?? grupo.acento)}
      aria-current={ativo ? "page" : undefined}
      data-testid={`menu-item-${destinoDe(item).replace(/\W+/g, "-").replace(/^-|-$/g, "")}`}
    >
      <span className="menu-linha-icone"><item.icon className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-[15px] font-bold leading-tight">{t(item.labelKey)}</span>
        {item.descKey && <span className="mt-0.5 block truncate text-xs text-muted-foreground">{t(item.descKey)}</span>}
      </span>
      {contagem > 0 ? (
        <span className={"menu-contagem " + (item.live ? "menu-contagem-live" : "")}>
          {item.live && <span className="menu-contagem-ponto" />}
          {contagem > 99 ? "99+" : contagem}
        </span>
      ) : (
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60" />
      )}
    </button>
  );
}
