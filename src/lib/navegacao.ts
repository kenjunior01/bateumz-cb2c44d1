import {
  Home, Store, Gavel, CreditCard, KeyRound, Building2, Trophy, Sparkles, Gift, History,
  Gamepad2, Radio, Target, Swords, Shield, Medal, Flame, Crosshair, Wallet, Ticket, Star,
  BarChart3, Users, MessageCircle, BrainCircuit, Newspaper, LifeBuoy, HelpCircle, BookOpen,
  ShieldCheck, HeartHandshake, LayoutDashboard, Crown, MapPin, PlusCircle, User, HandCoins,
} from "lucide-react";

export type ItemNav = {
  href: string;
  labelKey: string;
  icon: typeof Home;
  /** frase curta que diz o que se faz ali (menu do telemóvel e dica no desktop) */
  descKey?: string;
  live?: boolean;
  /** rotas extra que também acendem este destino */
  tambem?: string[];
  /** query que faz parte do destino (ex.: sorteios = /marketplace?tab=raffles) */
  query?: string;
  /** outras queries que também acendem o item (links antigos que levam ao mesmo filtro) */
  consultas?: string[];
  /** não acende quando a URL tem uma destas queries (ficam para o item que as usa) */
  naoCom?: string[];
  /** cor própria (HSL sem hsl()) quando o nicho pede outra emoção que a do grupo */
  acento?: string;
};

export type IdGrupo = "jogar" | "ganhar" | "comprar" | "conta" | "ajuda";

export type GrupoNav = {
  id: IdGrupo;
  titleKey: string;
  icon: typeof Home;
  /** HSL sem hsl(): verde = progresso/energia, ouro = recompensa, ciano = confiança */
  acento: string;
  /** página principal do mundo (pílulas do topo da barra lateral e da folha do telemóvel) */
  inicio?: string;
  items: ItemNav[];
  requerSessao?: boolean;
};

/* o Marketplace mostra só sorteios com ?tab=raffles e com o link antigo ?filter=cheap */
const CONSULTAS_SORTEIOS = ["tab=raffles", "filter=cheap"];

const ACENTO_LEILAO = "28 95% 56%";
const ACENTO_LIVE = "350 89% 62%";

export const GRUPOS_NAV: GrupoNav[] = [
  {
    id: "jogar",
    titleKey: "navx.grupo.jogar",
    icon: Gamepad2,
    acento: "142 70% 48%",
    inicio: "/jogos",
    items: [
      { href: "/jogos", labelKey: "menu.games", descKey: "navd.jogos", icon: Gamepad2, tambem: ["/jogo/", "/jogos-gratis", "/games/"] },
      { href: "/lives", labelKey: "menu.liveHub", descKey: "navd.lives", icon: Radio, live: true, acento: ACENTO_LIVE, tambem: ["/lives-agora", "/participar"] },
      { href: "/tournaments", labelKey: "tournament.title", descKey: "navd.torneios", icon: Target },
      { href: "/esports", labelKey: "navx.esports", descKey: "navd.esports", icon: Swords },
      { href: "/ligas", labelKey: "navx.ligas", descKey: "navd.ligas", icon: Shield },
      { href: "/desporto", labelKey: "desporto.real", descKey: "navd.desporto", icon: Medal },
      { href: "/batalhas", labelKey: "mob.battles", descKey: "navd.batalhas", icon: Flame },
      { href: "/arena", labelKey: "navx.arena", descKey: "navd.arena", icon: Crosshair },
    ],
  },
  {
    id: "ganhar",
    titleKey: "navx.grupo.ganhar",
    icon: Trophy,
    acento: "43 96% 56%",
    inicio: "/concursos",
    items: [
      { href: "/marketplace", query: "tab=raffles", consultas: CONSULTAS_SORTEIOS, labelKey: "navx.sorteios", descKey: "navd.sorteios", icon: Ticket },
      { href: "/concursos", labelKey: "menu.contests", descKey: "navd.concursos", icon: Trophy },
      { href: "/instant-win", labelKey: "menu.instantWin", descKey: "navd.instantwin", icon: Sparkles },
      { href: "/premios", labelKey: "nav.quick.premios", descKey: "navd.premios", icon: Gift },
      { href: "/historico", labelKey: "menu.winners", descKey: "navd.vencedores", icon: History },
      { href: "/negocios", labelKey: "navx.negocios", descKey: "navd.negocios", icon: HandCoins },
    ],
  },
  {
    id: "comprar",
    titleKey: "navx.grupo.comprar",
    icon: Store,
    acento: "199 89% 56%",
    inicio: "/marketplace",
    items: [
      { href: "/marketplace", naoCom: CONSULTAS_SORTEIOS, labelKey: "menu.marketplace", descKey: "navd.mercado", icon: Store, tambem: ["/raffle"] },
      { href: "/leiloes", labelKey: "navx.leiloes", descKey: "navd.leiloes", icon: Gavel, acento: ACENTO_LEILAO },
      { href: "/prestacoes", labelKey: "menu.installments", descKey: "navd.prestacoes", icon: CreditCard },
      { href: "/alienacao", labelKey: "navx.alienacao", descKey: "navd.alienacao", icon: KeyRound },
      { href: "/empresas", labelKey: "menu.directory", descKey: "navd.empresas", icon: Building2 },
    ],
  },
  {
    id: "conta",
    titleKey: "navx.grupo.conta",
    icon: Wallet,
    acento: "252 83% 72%",
    requerSessao: true,
    items: [
      { href: "/wallet", labelKey: "tab.wallet", descKey: "navd.carteira", icon: Wallet },
      { href: "/my-tickets", labelKey: "menu.myTickets", descKey: "navd.bilhetes", icon: Ticket },
      { href: "/my-points", labelKey: "menu.points", descKey: "navd.pontos", icon: Star },
      { href: "/pontos", labelKey: "navx.ranking", descKey: "navd.ranking", icon: BarChart3 },
      { href: "/referral", labelKey: "menu.referral", descKey: "navd.convidar", icon: Users },
    ],
  },
  {
    id: "ajuda",
    titleKey: "navx.grupo.ajuda",
    icon: HelpCircle,
    acento: "215 25% 68%",
    items: [
      { href: "/community", labelKey: "menu.hub", icon: MessageCircle },
      { href: "/ia", labelKey: "nav.ia", icon: BrainCircuit },
      { href: "/blog", labelKey: "navx.blog", icon: Newspaper },
      { href: "/suporte", labelKey: "navx.suporte", icon: LifeBuoy },
      { href: "/faq", labelKey: "menu.faq", icon: HelpCircle },
      { href: "/como-funciona", labelKey: "menu.howItWorks", icon: BookOpen },
      { href: "/transparencia", labelKey: "menu.transparency", icon: ShieldCheck },
      { href: "/protecao", labelKey: "nav79.protecao", icon: HeartHandshake },
    ],
  },
];

/** Os três mundos da plataforma, pela ordem das pílulas (como Casino/Desporto no Stake). */
export const MUNDOS = GRUPOS_NAV.filter((g) => g.inicio);

/** Destinos de topo do rail (tablet) e da barra lateral recolhida: 7 no máximo. */
export const DESTINOS_RAIL: ItemNav[] = [
  { href: "/", labelKey: "tab.home", icon: Home },
  { href: "/jogos", labelKey: "tab.games", icon: Gamepad2, tambem: ["/jogo/", "/premios", "/tournaments", "/esports", "/ligas", "/desporto", "/batalhas", "/arena"] },
  { href: "/lives", labelKey: "tab.live", icon: Radio, live: true, tambem: ["/lives-agora", "/participar"] },
  { href: "/marketplace", labelKey: "navx.mercado", icon: Store, tambem: ["/raffle", "/concursos", "/instant-win", "/prestacoes", "/alienacao"] },
  { href: "/leiloes", labelKey: "navx.leiloes.curto", icon: Gavel },
];

/** URL de destino, com a query quando o item a tem. */
export function destinoDe(item: Pick<ItemNav, "href" | "query">): string {
  return item.query ? `${item.href}?${item.query}` : item.href;
}

export function rotaAtiva(pathname: string, item: Pick<ItemNav, "href" | "tambem" | "query" | "consultas" | "naoCom">, search = ""): boolean {
  const casa = (href: string) =>
    href === "/" ? pathname === "/" : href.endsWith("/") ? pathname.startsWith(href) : pathname === href || pathname.startsWith(href + "/");
  const params = new URLSearchParams(search);
  const temQuery = (q: string) => { const [k, v] = q.split("="); return params.get(k) === v; };
  if (item.query) return casa(item.href) && (item.consultas ?? [item.query]).some(temQuery);
  if (item.naoCom?.some(temQuery)) return false;
  return casa(item.href) || (item.tambem ?? []).some(casa);
}

/** Destino do mapa que corresponde à URL actual, com a query quando ela distingue o item (recentes). */
export function destinoAtual(pathname: string, search = ""): string {
  const comQuery = GRUPOS_NAV.flatMap((g) => g.items).find((i) => i.query && rotaAtiva(pathname, i, search));
  return comQuery ? destinoDe(comQuery) : pathname;
}

/** Grupo da página actual (abre esse separador / secção por defeito). */
export function grupoDaRota(pathname: string, search = ""): IdGrupo | null {
  for (const g of GRUPOS_NAV) if (g.items.some((i) => rotaAtiva(pathname, i, search))) return g.id;
  return null;
}

/** Painel próprio de cada tipo de conta (o mesmo destino que o ProtectedRoute aceita). */
export function painelDoRole(role: string | null | undefined): string {
  if (role === "admin" || role === "superadmin") return "/admin";
  if (role === "business") return "/dashboard";
  if (role === "regional_manager") return "/regional-panel";
  return "/profile";
}

/** Notificações: só a empresa tem centro próprio no painel; os restantes vêem-nas no seu painel. */
export function notificacoesDoRole(role: string | null | undefined): string {
  return role === "business" ? "/dashboard/notifications" : painelDoRole(role);
}

/** Entradas que dependem do tipo de conta (painéis e acções de gestão). */
export function entradasDoRole(role: string | null | undefined): ItemNav[] {
  if (role === "admin" || role === "superadmin") return [{ href: "/admin", labelKey: "navx.painel.admin", icon: Crown }];
  if (role === "business") {
    return [
      { href: "/dashboard", labelKey: "navx.painel.empresa", icon: LayoutDashboard },
      { href: "/dashboard/raffles/create", labelKey: "menu.createRaffle", icon: PlusCircle },
    ];
  }
  if (role === "regional_manager") return [{ href: "/regional-panel", labelKey: "navx.painel.regional", icon: MapPin }];
  return [{ href: "/profile", labelKey: "mob.profile", icon: User }];
}

/** Rotas com navegação própria (painéis, palco, autenticação, white-label) — sem barras globais. */
export function semNavGlobal(pathname: string): boolean {
  return (
    /^\/(dashboard|admin|overlay|palco|estudio-jogos|login|register|forgot-password|reset-password)(\/|$)/.test(pathname) ||
    pathname.startsWith("/lives/overlay") ||
    pathname.startsWith("/empresa/") ||
    pathname.startsWith("/~oauth") ||
    pathname.startsWith("/.lovable")
  );
}
