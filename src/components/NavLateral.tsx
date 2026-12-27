import { useEffect, useState, type CSSProperties } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, PanelLeftClose, LogIn, UserPlus, LayoutGrid, Search, ChevronDown, Play } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ThemeToggle from "@/components/ThemeToggle";
import { abrirBuscaGlobal } from "@/components/search/GlobalSearch";
import { useContagensMenu } from "@/hooks/useContagensMenu";
import {
  DESTINOS_RAIL, GRUPOS_NAV, MUNDOS, destinoDe, entradasDoRole, grupoDaRota, painelDoRole, rotaAtiva, semNavGlobal,
  type GrupoNav, type IdGrupo, type ItemNav,
} from "@/lib/navegacao";

/* Navegação lateral para ecrãs ≥768 px (o telemóvel usa a barra inferior):
   · tablet e portátil pequeno (768–1279): rail de 76 px com os destinos de topo;
     «Menu» abre o catálogo completo por cima do conteúdo;
   · desktop (≥1280): barra lateral persistente ao estilo do Stake — pílulas dos
     três mundos no topo, pesquisa, secções recolhíveis com a cor do nicho e a
     conta no rodapé; recolhível para rail, e as duas escolhas ficam guardadas. */

const CHAVE_RECOLHIDA = "bateu_nav_lateral_recolhida";
const CHAVE_FECHADOS = "bateu_nav_grupos_fechados";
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

function lerFechados(): Set<IdGrupo> {
  try {
    const raw = localStorage.getItem(CHAVE_FECHADOS);
    return new Set(raw ? (JSON.parse(raw) as IdGrupo[]) : ["ajuda"]);
  } catch {
    return new Set(["ajuda"]);
  }
}

function guardarFechados(fechados: Set<IdGrupo>) {
  try { localStorage.setItem(CHAVE_FECHADOS, JSON.stringify([...fechados])); } catch { /* armazenamento indisponível */ }
}

const estiloAcento = (acento: string) => ({ "--nav-acento": acento }) as CSSProperties;

export default function NavLateral() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const { t } = useLanguage();
  const largo = useDesktopLargo();
  const [recolhida, setRecolhida] = useState(() => {
    try { return localStorage.getItem(CHAVE_RECOLHIDA) === "1"; } catch { return false; }
  });
  const [painelAberto, setPainelAberto] = useState(false);
  const [fechados, setFechados] = useState<Set<IdGrupo>>(lerFechados);
  const { aoVivo, leiloes } = useContagensMenu();
  const ativa = !semNavGlobal(location.pathname);
  const grupoAtual = grupoDaRota(location.pathname, location.search);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle("com-nav-lateral", ativa);
    html.classList.toggle("nav-lateral-aberta", ativa && !recolhida);
    return () => { html.classList.remove("com-nav-lateral", "nav-lateral-aberta"); };
  }, [ativa, recolhida]);

  useEffect(() => { setPainelAberto(false); }, [location.pathname, location.search, largo]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const aoMudar = () => setPainelAberto(false);
    mq.addEventListener("change", aoMudar);
    return () => mq.removeEventListener("change", aoMudar);
  }, []);

  /* a secção da página actual abre de facto (e fica guardada aberta), para o título
     dela continuar a recolher e expandir como as outras */
  useEffect(() => {
    if (!grupoAtual) return;
    setFechados((antes) => {
      if (!antes.has(grupoAtual)) return antes;
      const novo = new Set(antes);
      novo.delete(grupoAtual);
      guardarFechados(novo);
      return novo;
    });
  }, [grupoAtual]);

  useEffect(() => {
    if (!painelAberto) return;
    document.querySelector<HTMLElement>("[data-testid='nav-lateral-pesquisar']")?.focus();
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setPainelAberto(false);
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-testid='nav-lateral-mais']")?.focus());
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [painelAberto]);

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

  const alternarGrupo = (id: IdGrupo) => {
    setFechados((antes) => {
      const novo = new Set(antes);
      if (novo.has(id)) novo.delete(id); else novo.add(id);
      guardarFechados(novo);
      return novo;
    });
  };

  const pesquisar = () => { setPainelAberto(false); abrirBuscaGlobal(); };
  const contagem = (item: ItemNav) => (item.live ? aoVivo : item.href === "/leiloes" ? leiloes : 0);
  const doRole = user ? entradasDoRole(role) : [];
  const grupos = GRUPOS_NAV.filter((g) => !g.requerSessao || user);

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
        style={{ width: expandida ? (sobreposta ? 300 : 248) : 76 }}
        data-device-nav={largo ? "expanded" : "medium"}
        data-testid="nav-lateral"
        data-expandida={expandida ? "1" : "0"}
        aria-label={t("mob.menu")}
      >
        <div className={"flex h-14 shrink-0 items-center gap-2 border-b border-border/40 " + (expandida ? "px-2.5" : "justify-center")}>
          <button
            type="button"
            onClick={alternar}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-white/10 hover:text-white"
            aria-label={expandida ? t("navx.recolher") : t("navx.expandir")}
            aria-expanded={expandida}
            data-testid="nav-lateral-alternar"
          >
            {expandida ? <PanelLeftClose className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          {expandida && (
            <div className="nav-mundos" role="group" aria-label={t("navx.explorar")}>
              {MUNDOS.map((m) => {
                const ativo = grupoAtual === m.id;
                return (
                  <Link
                    key={m.id}
                    to={m.inicio!}
                    className={"nav-mundo " + (ativo ? "nav-mundo-ativo" : "")}
                    style={estiloAcento(m.acento)}
                    aria-current={ativo ? "true" : undefined}
                    data-testid={`nav-lateral-mundo-${m.id}`}
                  >
                    {t(m.titleKey)}
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <nav className="nav-lateral-scroll flex-1 overflow-y-auto overflow-x-hidden px-2 py-3">
          {!expandida ? (
            <ul className="flex flex-col items-stretch gap-1">
              <li>
                <button type="button" onClick={pesquisar} className="nav-rail-item w-full" title={t("navx.atalhoBusca")} data-testid="nav-rail-pesquisar">
                  <Search className="h-5 w-5" />
                  <span>{t("navx.pesquisar")}</span>
                </button>
              </li>
              {DESTINOS_RAIL.map((item) => (
                <li key={item.href}>
                  <ItemRail item={item} ativo={rotaAtiva(location.pathname, item, location.search)} t={t} contagem={contagem(item)} />
                </li>
              ))}
              {doRole.slice(0, 1).map((item) => (
                <li key={item.href}><ItemRail item={item} ativo={rotaAtiva(location.pathname, item)} t={t} contagem={0} /></li>
              ))}
              <li>
                <button type="button" onClick={alternar} className="nav-rail-item w-full" data-testid="nav-lateral-mais">
                  <LayoutGrid className="h-5 w-5" />
                  <span>{t("mob.menu")}</span>
                </button>
              </li>
            </ul>
          ) : (
            <div className="space-y-3">
              <button type="button" onClick={pesquisar} className="nav-pesquisa" data-testid="nav-lateral-pesquisar">
                <Search className="h-4 w-4" />
                <span className="flex-1 text-left">{t("navx.atalhoBusca")}</span>
                <kbd>⌘K</kbd>
              </button>

              <ul className="space-y-0.5">
                <li><ItemLista item={DESTINOS_RAIL[0]} ativo={location.pathname === "/"} t={t} contagem={0} /></li>
                {doRole.map((item) => (
                  <li key={item.href}><ItemLista item={item} ativo={rotaAtiva(location.pathname, item)} t={t} contagem={0} destaque /></li>
                ))}
              </ul>

              {grupos.map((grupo) => (
                <SeccaoGrupo
                  key={grupo.id}
                  grupo={grupo}
                  aberta={!fechados.has(grupo.id)}
                  onAlternar={() => alternarGrupo(grupo.id)}
                  t={t}
                >
                  {grupo.items.map((item) => (
                    <li key={destinoDe(item)}>
                      <ItemLista item={item} ativo={rotaAtiva(location.pathname, item, location.search)} t={t} contagem={contagem(item)} />
                    </li>
                  ))}
                  {grupo.id === "jogar" && (
                    <li className="pt-1.5">
                      <Link to="/lives?game=kart" className="nav-destaque" data-testid="nav-lateral-destaque">
                        <span className="nav-destaque-emoji" aria-hidden="true">🏎️</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13px] font-extrabold leading-tight text-white">{t("navx.kart.titulo")}</span>
                          <span className="block truncate text-[11px] text-white/75">{t("navx.kart.sub")}</span>
                        </span>
                        <Play className="h-4 w-4 shrink-0 fill-white text-white" />
                      </Link>
                    </li>
                  )}
                </SeccaoGrupo>
              ))}
            </div>
          )}
        </nav>

        {expandida && (
          <div className="shrink-0 space-y-2 border-t border-border/40 p-2.5" data-testid="nav-lateral-rodape">
            {user ? (
              <button type="button" onClick={() => navigate(painelDoRole(role))} className="nav-conta" data-testid="nav-lateral-conta">
                <span className="nav-conta-avatar">{(user.email ?? "U").charAt(0).toUpperCase()}</span>
                <span className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-[13px] font-bold text-white">{t(doRole[0]?.labelKey ?? "mob.profile")}</span>
                  <span className="block truncate text-[11px] text-muted-foreground">{user.email}</span>
                </span>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2" data-testid="nav-lateral-sessao">
                <Link to="/login" className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/15 text-sm font-semibold hover:bg-white/10">
                  <LogIn className="h-4 w-4" /> {t("nav.signin")}
                </Link>
                <Link to="/register" className="nav-cta flex h-10 items-center justify-center gap-1.5 rounded-xl text-sm font-bold">
                  <UserPlus className="h-4 w-4" /> {t("nav.signup")}
                </Link>
              </div>
            )}
            {!largo && (
              <div className="flex items-center justify-center gap-2">
                <LanguageSwitcher />
                <ThemeToggle />
              </div>
            )}
          </div>
        )}
      </aside>
    </>
  );
}

function SeccaoGrupo({
  grupo, aberta, onAlternar, t, children,
}: { grupo: GrupoNav; aberta: boolean; onAlternar: () => void; t: (k: string) => string; children: React.ReactNode }) {
  const id = `nav-lateral-lista-${grupo.id}`;
  return (
    <section data-testid={`nav-lateral-grupo-${grupo.id}`} style={estiloAcento(grupo.acento)}>
      <button type="button" onClick={onAlternar} className="nav-grupo-titulo" aria-expanded={aberta} aria-controls={id}>
        <span className="nav-grupo-icone"><grupo.icon className="h-3.5 w-3.5" /></span>
        <span className="flex-1 text-left">{t(grupo.titleKey)}</span>
        <ChevronDown className={"h-4 w-4 transition-transform " + (aberta ? "rotate-180" : "")} />
      </button>
      {aberta && <ul id={id} className="mt-0.5 space-y-0.5">{children}</ul>}
    </section>
  );
}

type PropsItem = { item: ItemNav; ativo: boolean; t: (k: string) => string; contagem: number; destaque?: boolean };

const testId = (prefixo: string, item: ItemNav) =>
  `${prefixo}-${destinoDe(item).replace(/\W+/g, "-").replace(/^-|-$/g, "") || "inicio"}`;

function ItemRail({ item, ativo, t, contagem }: PropsItem) {
  return (
    <Link
      to={destinoDe(item)}
      className={"nav-rail-item " + (ativo ? "nav-rail-item-ativo" : "")}
      aria-current={ativo ? "page" : undefined}
      title={t(item.labelKey)}
      data-testid={`nav-rail-${item.href.replace(/\W+/g, "") || "inicio"}`}
    >
      <span className="relative">
        <item.icon className="h-5 w-5" />
        {contagem > 0 && <span className={"nav-rail-ponto " + (item.live ? "nav-rail-ponto-live" : "")} />}
      </span>
      <span>{t(item.labelKey)}</span>
    </Link>
  );
}

function ItemLista({ item, ativo, t, contagem, destaque }: PropsItem) {
  return (
    <Link
      to={destinoDe(item)}
      className={"nav-lateral-item " + (ativo ? "nav-lateral-item-ativo " : "") + (destaque ? "nav-lateral-item-destaque" : "")}
      style={item.acento ? estiloAcento(item.acento) : undefined}
      aria-current={ativo ? "page" : undefined}
      title={item.descKey ? t(item.descKey) : undefined}
      data-testid={testId("nav-lateral", item)}
    >
      <item.icon className="h-[18px] w-[18px] shrink-0" />
      <span className="truncate">{t(item.labelKey)}</span>
      {contagem > 0 && (
        <span className={"nav-contagem " + (item.live ? "nav-contagem-live" : "")}>{contagem > 99 ? "99+" : contagem}</span>
      )}
    </Link>
  );
}
