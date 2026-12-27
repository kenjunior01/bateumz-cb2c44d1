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
  live?: boolean;
  /** rotas extra que também acendem este destino */
  tambem?: string[];
};

export type GrupoNav = {
  id: "comprar" | "ganhar" | "jogar" | "conta" | "ajuda";
  titleKey: string;
  items: ItemNav[];
  requerSessao?: boolean;
};

export const GRUPOS_NAV: GrupoNav[] = [
  {
    id: "comprar",
    titleKey: "navx.grupo.comprar",
    items: [
      { href: "/marketplace", labelKey: "menu.marketplace", icon: Store, tambem: ["/raffle"] },
      { href: "/leiloes", labelKey: "navx.leiloes", icon: Gavel },
      { href: "/prestacoes", labelKey: "menu.installments", icon: CreditCard },
      { href: "/alienacao", labelKey: "navx.alienacao", icon: KeyRound },
      { href: "/empresas", labelKey: "menu.directory", icon: Building2, tambem: ["/negocios"] },
    ],
  },
  {
    id: "ganhar",
    titleKey: "navx.grupo.ganhar",
    items: [
      { href: "/concursos", labelKey: "menu.contests", icon: Trophy },
      { href: "/instant-win", labelKey: "menu.instantWin", icon: Sparkles },
      { href: "/premios", labelKey: "nav.quick.premios", icon: Gift },
      { href: "/historico", labelKey: "menu.winners", icon: History },
      { href: "/negocios", labelKey: "navx.negocios", icon: HandCoins },
    ],
  },
  {
    id: "jogar",
    titleKey: "navx.grupo.jogar",
    items: [
      { href: "/jogos", labelKey: "menu.games", icon: Gamepad2, tambem: ["/jogo/", "/jogos-gratis", "/games/"] },
      { href: "/lives", labelKey: "menu.liveHub", icon: Radio, live: true, tambem: ["/lives-agora", "/participar"] },
      { href: "/tournaments", labelKey: "tournament.title", icon: Target },
      { href: "/esports", labelKey: "navx.esports", icon: Swords },
      { href: "/ligas", labelKey: "navx.ligas", icon: Shield },
      { href: "/desporto", labelKey: "desporto.real", icon: Medal },
      { href: "/batalhas", labelKey: "mob.battles", icon: Flame },
      { href: "/arena", labelKey: "navx.arena", icon: Crosshair },
    ],
  },
  {
    id: "conta",
    titleKey: "navx.grupo.conta",
    requerSessao: true,
    items: [
      { href: "/wallet", labelKey: "tab.wallet", icon: Wallet },
      { href: "/my-tickets", labelKey: "menu.myTickets", icon: Ticket },
      { href: "/my-points", labelKey: "menu.points", icon: Star },
      { href: "/pontos", labelKey: "navx.ranking", icon: BarChart3 },
      { href: "/referral", labelKey: "menu.referral", icon: Users },
    ],
  },
  {
    id: "ajuda",
    titleKey: "navx.grupo.ajuda",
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

/** Destinos de topo do rail (tablet) e da barra lateral recolhida: 7 no máximo. */
export const DESTINOS_RAIL: ItemNav[] = [
  { href: "/", labelKey: "tab.home", icon: Home },
  { href: "/jogos", labelKey: "tab.games", icon: Gamepad2, tambem: ["/jogo/", "/premios", "/tournaments", "/esports", "/ligas", "/desporto", "/batalhas", "/arena"] },
  { href: "/lives", labelKey: "tab.live", icon: Radio, live: true, tambem: ["/lives-agora", "/participar"] },
  { href: "/marketplace", labelKey: "navx.mercado", icon: Store, tambem: ["/raffle", "/concursos", "/instant-win", "/prestacoes", "/alienacao"] },
  { href: "/leiloes", labelKey: "navx.leiloes.curto", icon: Gavel },
];

export function rotaAtiva(pathname: string, item: Pick<ItemNav, "href" | "tambem">): boolean {
  const casa = (href: string) =>
    href === "/" ? pathname === "/" : href.endsWith("/") ? pathname.startsWith(href) : pathname === href || pathname.startsWith(href + "/");
  return casa(item.href) || (item.tambem ?? []).some(casa);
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
