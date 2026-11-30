import { useEffect, useRef, useState, useCallback, useMemo, Component, lazy, Suspense, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Radio, Zap, Brain, Package, RotateCcw, Sparkles, Trophy, Users, Plus, Copy, Check, Search, Vote, Play, Square, Lock, Loader2, Gamepad2, Skull, Swords, Pencil, Bomb, Hash, SmilePlus, Shuffle, Flame, Heart, Grid3X3, Anchor, Dices, CircleDot, LayoutGrid, Target, Palette, Map, Crosshair, Layers, Globe, Coins, HandCoins, Rocket, Spade, Ticket, Gauge, TrendingUp, Crown, UtensilsCrossed, Flag, Bell, History } from "lucide-react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import GameArt, { GameArtChip, hasArt } from "@/components/games/GameArt";
import Footer from "@/components/Footer";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSoundEffects } from "@/hooks/useSoundEffects";
import PainelDesafios from "@/components/livegames/PainelDesafios";
import { FaixaAnunciosRegionais, CartaoAnuncioRegional } from "@/components/regional/AdSlot";
import GlowPulse from "@/components/ui/GlowPulse";
import ShimmerText from "@/components/ui/ShimmerText";
import NeonBorder from "@/components/ui/NeonBorder";
import ButtonRipple from "@/components/ui/ButtonRipple";
import MobileDiscoveryHeader from "@/components/meituan/MobileDiscoveryHeader";
import PainelProgressao from "@/components/progressao/PainelProgressao";
import ProgressoHero from "@/components/progressao/ProgressoHero";
import { ALL_GAMES, pontosMaxDe } from "@/lib/gamesCatalog";
import { getActiveLives } from "@/lib/livePlatform";
const TapBattle = lazy(() => import("@/components/livegames/TapBattle"));
const QuizBattle = lazy(() => import("@/components/livegames/QuizBattle"));
const MysteryBox = lazy(() => import("@/components/livegames/MysteryBox"));
const KeywordHunt = lazy(() => import("@/components/livegames/KeywordHunt"));
const EmojiBattle = lazy(() => import("@/components/livegames/EmojiBattle"));
const PrizeWheel = lazy(() => import("@/components/livegames/PrizeWheel"));
const EnhancedMillionaireGame = lazy(() => import("@/components/livegames/EnhancedMillionaireGame"));
const KahootMultiplayerQuiz = lazy(() => import("@/components/livegames/KahootMultiplayerQuiz"));
const LiveBingo = lazy(() => import("@/components/livegames/LiveBingo"));
const ChallengeRoulette = lazy(() => import("@/components/livegames/ChallengeRoulette"));
const VSDuelArena = lazy(() => import("@/components/livegames/VSDuelArena"));
const SpeedReaction = lazy(() => import("@/components/livegames/SpeedReaction"));
const TruthOrDare = lazy(() => import("@/components/livegames/TruthOrDare"));
const MemoryChallenge = lazy(() => import("@/components/livegames/MemoryChallenge"));
const PunishmentWheel = lazy(() => import("@/components/livegames/PunishmentWheel"));
const BattleOfKnowledge = lazy(() => import("@/components/livegames/BattleOfKnowledge"));
const GuessTheEmoji = lazy(() => import("@/components/livegames/GuessTheEmoji"));
const QuickDrawChallenge = lazy(() => import("@/components/livegames/QuickDrawChallenge"));
const HotPotatoGame = lazy(() => import("@/components/livegames/HotPotatoGame"));
const NumberGuessBattle = lazy(() => import("@/components/livegames/NumberGuessBattle"));
const ChaosChallenge = lazy(() => import("@/components/livegames/ChaosChallenge"));
const CheckersGame = lazy(() => import("@/components/livegames/CheckersGame"));
const LudoGame = lazy(() => import("@/components/livegames/LudoGame"));
const ConnectFourGame = lazy(() => import("@/components/livegames/ConnectFourGame"));
const BattleshipGame = lazy(() => import("@/components/livegames/BattleshipGame"));
const TicTacToeVS = lazy(() => import("@/components/livegames/TicTacToeVS"));
const UnoCardGame = lazy(() => import("@/components/livegames/UnoCardGame"));
const SnakeBattle = lazy(() => import("@/components/livegames/SnakeBattle"));
const RockPaperScissors = lazy(() => import("@/components/livegames/RockPaperScissors"));
const ColorSequence = lazy(() => import("@/components/livegames/ColorSequence"));
const SpaceShooter = lazy(() => import("@/components/livegames/SpaceShooter"));
const BallBreaker = lazy(() => import("@/components/livegames/BallBreaker"));
const ReactionRace = lazy(() => import("@/components/livegames/ReactionRace"));
const QuickMath = lazy(() => import("@/components/livegames/QuickMath"));
const MemoryCardsVS = lazy(() => import("@/components/livegames/MemoryCardsVS"));
const WordScramble = lazy(() => import("@/components/livegames/WordScramble"));
const TicTacToePro = lazy(() => import("@/components/livegames/TicTacToePro"));
const GuessNumber100 = lazy(() => import("@/components/livegames/GuessNumber100"));
const ColorMatch = lazy(() => import("@/components/livegames/ColorMatch"));
const TargetTap = lazy(() => import("@/components/livegames/TargetTap"));
const DiceDuel = lazy(() => import("@/components/livegames/DiceDuel"));
const PatternMemory = lazy(() => import("@/components/livegames/PatternMemory"));
const TriviaFlash = lazy(() => import("@/components/livegames/TriviaFlash"));
const Dominoes = lazy(() => import("@/components/livegames/Dominoes"));
const MazeRace = lazy(() => import("@/components/livegames/MazeRace"));
const SlotsVS = lazy(() => import("@/components/livegames/SlotsVS"));
const Match4Grid = lazy(() => import("@/components/livegames/Match4Grid"));
const TowerStack = lazy(() => import("@/components/livegames/TowerStack"));
const CannonBattle = lazy(() => import("@/components/livegames/CannonBattle"));
const SpotDifference = lazy(() => import("@/components/livegames/SpotDifference"));
const WordChain = lazy(() => import("@/components/livegames/WordChain"));
const NumberTetris = lazy(() => import("@/components/livegames/NumberTetris"));
const Tetris = lazy(() => import("@/components/livegames/Tetris"));
const PongVS = lazy(() => import("@/components/livegames/PongVS"));
const WhackAMole = lazy(() => import("@/components/livegames/WhackAMole"));
const ColorCatch = lazy(() => import("@/components/livegames/ColorCatch"));
const MexericaGame = lazy(() => import("@/components/livegames/MexericaGame"));
const ChigogoGame = lazy(() => import("@/components/livegames/ChigogoGame"));
const UrusseGame = lazy(() => import("@/components/livegames/UrusseGame"));
const CapulanaQuiz = lazy(() => import("@/components/livegames/CapulanaQuiz"));
const CarromBoard = lazy(() => import("@/components/livegames/CarromBoard"));
const TeenPatti = lazy(() => import("@/components/livegames/TeenPatti"));
const KabaddiRaid = lazy(() => import("@/components/livegames/KabaddiRaid"));
const BattleRoyaleGame = lazy(() => import("@/components/livegames/BattleRoyaleGame"));
const ChessGame = lazy(() => import("@/components/livegames/ChessGame"));
const FlappyBirdGame = lazy(() => import("@/components/livegames/FlappyBirdGame"));
const BounceGame = lazy(() => import("@/components/livegames/BounceGame"));
const FruitNinjaGame = lazy(() => import("@/components/livegames/FruitNinjaGame"));
const TypingRacer = lazy(() => import("@/components/livegames/TypingRacer"));
const BateuKart = lazy(() => import("@/components/livegames/BateuKart"));
const P2PBetArena = lazy(() => import("@/components/livegames/P2PBetArena"));
const NtchuvaGame = lazy(() => import("@/components/livegames/NtchuvaGame"));
const DjikotaGame = lazy(() => import("@/components/livegames/DjikotaGame"));
const BichoGame = lazy(() => import("@/components/livegames/BichoGame"));
const UriGame = lazy(() => import("@/components/livegames/UriGame"));
const MinesGame = lazy(() => import("@/components/livegames/MinesGame"));
const PlinkoGame = lazy(() => import("@/components/livegames/PlinkoGame"));
const CrashGame = lazy(() => import("@/components/livegames/CrashGame"));
const HiLoGame = lazy(() => import("@/components/livegames/HiLoGame"));
const BlackjackGame = lazy(() => import("@/components/livegames/BlackjackGame"));
const PokemonGuess = lazy(() => import("@/components/livegames/PokemonGuess"));
const ChessPuzzle = lazy(() => import("@/components/livegames/ChessPuzzle"));
const SaboresDoMundo = lazy(() => import("@/components/livegames/SaboresDoMundo"));
const RaspadinhaGame = lazy(() => import("@/components/livegames/RaspadinhaGame"));
const KenoGame = lazy(() => import("@/components/livegames/KenoGame"));
const LimboGame = lazy(() => import("@/components/livegames/LimboGame"));
const SnakesLaddersGame = lazy(() => import("@/components/livegames/SnakesLaddersGame"));
import LiveLeaderboard, { type LeaderEntry } from "@/components/livegames/LiveLeaderboard";
import LiveControlPanel from "@/components/livegames/LiveControlPanel";
import LiveGameSettings, { DEFAULT_CONFIG, type LiveGameConfig, type CompanyBranding, DEFAULT_BRANDING } from "@/components/livegames/LiveGameSettings";
import { DEFAULT_WHEEL_PRIZES, type WheelPrize } from "@/components/livegames/PrizeWheel";
import { publish, subscribe, readLatest } from "@/lib/liveBus";
import { jogoValido } from "@/lib/jogosLive";
// v61: o contrato «convidado vs conta» do Mundo 3D — o MESMO módulo puro que as suítes provam
import { modoDoUtilizador, deveReportarUniversal } from "@/lib/mundoConvidado";
import { ParticleBackground } from "@/components/effects";
import { appendHistory } from "@/lib/liveHistory";
import { useToast } from "@/hooks/use-toast";
// v79 — estado vazio honesto do hub: activar notificações é uma acção REAL
import { requestNotificationPermission } from "@/lib/pushNotifications";
import { toast } from "sonner";
import AmbassadorPanel from "@/components/ambassadors/AmbassadorPanel";
import { useAuth } from "@/contexts/AuthContext";
import { getGameManagerPath } from "@/lib/game-manager-paths";
import { supabase } from "@/integrations/supabase/client";
import { MissionsBar, reportUniversalScore } from "@/components/games/kit/MissionsBar";
import GameFullscreenWrapper, { ToggleEcraInteiro } from "@/components/livegames/GameFullscreenWrapper";
import EngagementBar from "@/components/engagement/EngagementBar";
import LevelProgressWidget from "@/components/engagement/LevelProgressWidget";
import { useSEO } from "@/hooks/useSEO";
import RadiosPALOP from "@/components/lives/RadiosPALOP";


// Per-game error boundary so one crashing game does not kill the whole page
class GameErrorBoundary extends Component<{children: ReactNode; gameName: string}, {hasError: boolean; resetKey: number; errorMsg: string}> {
  constructor(props: {children: ReactNode; gameName: string}) { super(props); this.state = {hasError: false, resetKey: 0, errorMsg: ""}; }
  static getDerivedStateFromError() { return {hasError: true}; }
  componentDidCatch(err: Error) {
    console.error(`[GameErrorBoundary] ${this.props.gameName}:`, err);
    const msg = err.message || "Erro desconhecido";
    this.setState({ errorMsg: msg.length > 120 ? msg.slice(0, 120) + "..." : msg });
  }
  handleRetry = () => { this.setState((s) => ({ hasError: false, resetKey: (s.resetKey || 0) + 1, errorMsg: "" })); };
  handleSelectOther = () => {
    window.dispatchEvent(new CustomEvent("game-error-select-other"));
  };
  render() {
    if (this.state.hasError) return (
      <div className="flex flex-col items-center justify-center py-20 px-6 rounded-2xl border border-dashed border-destructive/30 bg-gradient-to-b from-destructive/5 to-transparent">
        <div className="text-5xl mb-4">⚠️</div>
        <p className="text-sm font-bold mb-1">Erro ao carregar {this.props.gameName}</p>
        <p className="text-[11px] text-muted-foreground mb-2 text-center max-w-xs">{this.state.errorMsg}</p>
        <div className="flex items-center gap-2">
          <button onClick={this.handleRetry} className="text-xs px-4 py-2 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 font-semibold transition-colors">Tentar Novamente</button>
          <button onClick={this.handleSelectOther} className="text-xs px-4 py-2 rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/80 font-semibold transition-colors">Outro jogo</button>
        </div>
      </div>
    );
    return <div key={this.state.resetKey}>{this.props.children}</div>;
  }
}
type GameId = "wheel" | "bounce" | "tap" | "quiz" | "mystery" | "keyword" | "emoji" | "millionaire" | "kahoot" | "bingo" | "challenge" | "vsduel" | "speed" | "truthordare" | "memory" | "punishment" | "boknowledge" | "guessEmoji" | "quickdraw" | "hotpotato" | "numguess" | "chaos" | "checkers" | "ludo" | "connect4" | "battleship" | "tictactoe" | "uno" | "snakebattle" | "rps" | "colorsequence" | "spaceshooter" | "ballbreaker" | "reactionrace" | "quickmath" | "memorycards" | "wordscramble" | "tictactoepro" | "guessnumber100" | "colormatch" | "targettap" | "diceluel" | "patternmemory" | "triviaflash" | "dominoes" | "mazerace" | "slotsvs" | "match4" | "towerstack" | "cannonbattle" | "spotdifference" | "wordchain" | "numbertetris" | "pongvs" | "whackamole" | "colorcatch" | "mexerica" | "chigogo" | "urusse" | "capulanaquiz" | "carromboard" | "teenpatti" | "kabaddiraid" | "battleroyale" | "chess" | "flappybird" | "fruitninja" | "typingracer" | "kart" | "p2pbet" | "ntchuva" | "djikota" | "bicho" | "uri" | "mines" | "plinko" | "crash" | "hilo" | "blackjack" | "pokemon" | "raspadinha" | "keno" | "limbo" | "snakesladders" | "chesspuzzle" | "sabores" | "tetris";

interface SavedWheelGame {
  id: string;
  name: string;
  is_published?: boolean;
  segment_count?: number;
  rotation_duration?: number;
  wheel_background_color?: string;
  wheel_border_color?: string;
  spin_cost?: number;
  sound_enabled?: boolean;
  particle_effects?: boolean;
  background_image_url?: string;
  background_color?: string;
  company_logo_url?: string;
  company_slogan?: string;
  default_effect?: string;
}

const GAME_DEFS: { id: GameId; icon: any; emoji: string; grad: string }[] = [
  { id: "kart", icon: Flag, emoji: "🏎️", grad: "from-orange-500 via-red-500 to-rose-600" },
  { id: "bounce", icon: CircleDot, emoji: "⚽", grad: "from-sky-500 to-indigo-600" },
  { id: "spaceshooter", icon: Zap, emoji: "🚀", grad: "from-slate-500 to-blue-700" },
  { id: "flappybird", icon: Gamepad2, emoji: "🐦", grad: "from-sky-400 to-green-500" },
  { id: "snakebattle", icon: Gamepad2, emoji: "🐍", grad: "from-emerald-500 to-teal-600" },
  { id: "numbertetris", icon: LayoutGrid, emoji: "#", grad: "from-orange-600 to-red-700" },
  { id: "tetris", icon: Layers, emoji: "🧱", grad: "from-cyan-500 to-violet-600" },
  { id: "pongvs", icon: Gamepad2, emoji: "🏓", grad: "from-blue-600 to-indigo-700" },
  { id: "tictactoepro", icon: Grid3X3, emoji: "✖", grad: "from-violet-600 to-indigo-700" },
  { id: "connect4", icon: LayoutGrid, emoji: "🔴", grad: "from-blue-500 to-yellow-500" },
  { id: "checkers", icon: Grid3X3, emoji: "♟️", grad: "from-amber-700 to-red-800" },
  // v75: Ludo e Batalha Naval TINHAM painel no hub mas nenhum caminho até lá
  // (?game= era recusado pelo catálogo — furo fechado: entram na grelha a valer)
  { id: "ludo", icon: Dices, emoji: "🎲", grad: "from-emerald-500 to-teal-700" },
  { id: "chess", icon: Crown, emoji: "♚", grad: "from-slate-700 to-zinc-900" },
  { id: "dominoes", icon: LayoutGrid, emoji: "🎲", grad: "from-slate-600 to-zinc-700" },
  { id: "snakesladders", icon: TrendingUp, emoji: "🪜", grad: "from-lime-600 to-emerald-700" },
  { id: "battleship", icon: Anchor, emoji: "🚢", grad: "from-blue-600 to-cyan-700" },
  { id: "memory", icon: Brain, emoji: "🧠", grad: "from-indigo-500 to-purple-600" },
  { id: "urusse", icon: Gamepad2, emoji: "🧴", grad: "from-green-700 to-amber-900" },
  { id: "mexerica", icon: Zap, emoji: "✋", grad: "from-amber-600 to-red-700" },
  { id: "blackjack", icon: Spade, emoji: "♠", grad: "from-emerald-600 to-teal-700" },
  { id: "pokemon", icon: Sparkles, emoji: "✨", grad: "from-amber-500 to-red-600" },
  { id: "chesspuzzle", icon: Crown, emoji: "♞", grad: "from-emerald-800 to-slate-900" },
  { id: "sabores", icon: UtensilsCrossed, emoji: "🍤", grad: "from-orange-500 to-amber-600" },
];

const genCode = () => Math.random().toString(36).slice(2, 7).toUpperCase();

// v60: os IDS reais do catálogo — toda a fonte EXTERNA (URL, localStorage,
// bus) passa por jogoValido() contra esta lista antes de entrar no estado
const IDS_GAMES: GameId[] = GAME_DEFS.map((g) => g.id);

const LiveHub = () => {
  const { toast: uiToast } = useToast();
  const { t } = useLanguage();
  useSEO({ title: 'Lives ao Vivo', description: 'Assista e participe em lives ao vivo na Bateu. Sorteios em direto, interação em tempo real e a oportunidade de ganhar prémios exclusivos.', canonicalPath: '/lives' });
  const { sfx } = useSoundEffects();
  const navigate = useNavigate();
  const GAMES = useMemo(() => GAME_DEFS.map(g => ({
    ...g,
    label: t("livehub.game." + g.id),
    desc: t("livehub.game." + g.id + ".desc"),
    pontosMax: pontosMaxDe(g.id), // v78 RETENÇÃO: o cartão mostra o BENEFÍCIO (Até X pontos)
  })), [t]);
  const [searchParams] = useSearchParams();
  // v60: o ?game= do URL é DADO EXTERNO — validado contra o catálogo; antes
  // era `searchParams.get("game") as GameId` (o compilador não podia verificar)
  const gameFromUrl = jogoValido(searchParams.get("game"), IDS_GAMES);

  /* ⭐ REA Twitch: descoberta de consumo — lives de criadores/empresas ao vivo AGORA */
  const [livesAgora, setLivesAgora] = useState<{ id: string; title: string; slug: string; display_name?: string; company_name?: string }[]>([]);
  useEffect(() => {
    let alive = true;
    getActiveLives().then(({ data }) => {
      if (!alive || !data) return;
      setLivesAgora(data.map((l: any) => ({
        id: l.id,
        title: l.title,
        slug: l.slug,
        display_name: l.profiles?.display_name || l.profiles?.company_name || undefined,
      })));
    }).catch(() => {});
    const iv = setInterval(() => { getActiveLives().then(({ data }) => { if (alive && data) setLivesAgora(data.map((l: any) => ({ id: l.id, title: l.title, slug: l.slug, display_name: l.profiles?.display_name || l.profiles?.company_name || undefined }))); }).catch(() => {}); }, 30000);
    return () => { alive = false; clearInterval(iv); };
  }, []);

  const templateId = searchParams.get("template");
  const { user, role } = useAuth();
  // v61: o modo honesto no mundo — convidado é UM MODO, não um erro (padrão v58)
  const modoMundo = modoDoUtilizador(user);
  const spinWheelManagerPath = getGameManagerPath(role, "spin-wheel");
  const [templateName, setTemplateName] = useState<string | null>(null);
  const [buscaJogos, setBuscaJogos] = useState("");
  // v74 DESKTOP: a grelha passa a respeitar a busca (a pesquisa desktop filtra DE VERDADE)
  const jogosFiltradosDesktop = useMemo(() => {
    const q = buscaJogos.trim().toLowerCase();
    if (!q) return GAMES;
    return GAMES.filter((g) => g.label.toLowerCase().includes(q) || g.desc.toLowerCase().includes(q));
  }, [GAMES, buscaJogos]);
  const [active, setActive] = useState<GameId | null>(() => {
    try {
      const fromUrl = gameFromUrl;
      if (fromUrl) return fromUrl;
      // v60: o valor guardado é DADO EXTERNO — validado; um valor podre já não
      // deixa o hub com o painel vazio (caía no `as GameId` sem verificação)
      return jogoValido(localStorage.getItem("liveActiveGame"), IDS_GAMES) ?? "wheel";
    } catch { return "wheel"; }
  });
  const [config, setConfig] = useState<LiveGameConfig>(() => {
    try {
      const s = localStorage.getItem("liveGameConfig");
      return s ? { ...DEFAULT_CONFIG, ...JSON.parse(s) } : DEFAULT_CONFIG;
    } catch { return DEFAULT_CONFIG; }
  });
  const [branding, setBranding] = useState<CompanyBranding>(() => {
    try {
      const s = localStorage.getItem("liveBranding");
      return s ? { ...DEFAULT_BRANDING, ...JSON.parse(s) } : DEFAULT_BRANDING;
    } catch { return DEFAULT_BRANDING; }
  });

  // Load template from ?template= param
  useEffect(() => {
    if (!templateId) return;
    const loadTemplate = async () => {
      try {
        const { data: tpl } = await (supabase as any)
          .from("live_templates")
          .select("name, game_ids, branding, rules, challenges")
          .eq("id", templateId)
          .single();
        if (!tpl) return;
        setTemplateName(tpl.name);
        // Apply template branding if available
        if (tpl.branding) {
          const b = tpl.branding;
          const tplBranding: Partial<CompanyBranding> = {};
          if (b.primaryColor) tplBranding.primaryColor = b.primaryColor;
          if (b.secondaryColor) tplBranding.secondaryColor = b.secondaryColor;
          if (b.accentColor) tplBranding.accentColor = b.accentColor;
          if (b.backgroundColor) tplBranding.backgroundColor = b.backgroundColor;
          if (b.textColor) tplBranding.textColor = b.textColor;
          if (Object.keys(tplBranding).length > 0) {
            setBranding(prev => ({ ...prev, ...tplBranding }));
          }
        }
        // Pre-select first game from template if available
        if (tpl.game_ids && Array.isArray(tpl.game_ids) && tpl.game_ids.length > 0) {
          const firstGame = tpl.game_ids[0];
          if (GAMES.some(g => g.id === firstGame)) {
            setActive(firstGame);
          }
        }
      } catch (err) {
        console.error("Error loading template:", err);
      }
    };
    loadTemplate();
  }, [templateId]);
  const [wheelPrizes, setWheelPrizes] = useState<WheelPrize[]>(() => {
    try {
      const s = localStorage.getItem("liveWheelPrizes");
      return s ? JSON.parse(s) : DEFAULT_WHEEL_PRIZES;
    } catch { return DEFAULT_WHEEL_PRIZES; }
  });
  const [leaderboard, setLeaderboard] = useState<LeaderEntry[]>(() => {
    try {
      const s = localStorage.getItem("liveLeaderboard");
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });
  const [savedGames, setSavedGames] = useState<SavedWheelGame[]>([]);
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [loadingGames, setLoadingGames] = useState(false);

  // Persist branding to localStorage
  useEffect(() => {
    localStorage.setItem("liveBranding", JSON.stringify(branding));
  }, [branding]);

  // Apply branding to CSS variables
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--theme-primary', branding.primaryColor);
    root.style.setProperty('--theme-secondary', branding.secondaryColor);
    root.style.setProperty('--theme-accent', branding.accentColor);
    root.style.setProperty('--theme-background', branding.backgroundColor);
    root.style.setProperty('--theme-text', branding.textColor);
  }, [branding]);

  // Load saved games from database
  useEffect(() => {
    if (!user) return;

    const loadSavedGames = async () => {
      setLoadingGames(true);
      try {
        const { data, error } = await supabase
          .from("spin_wheel_games")
          .select("*")
          .eq("created_by", user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;

        setSavedGames(data || []);
      } catch (error) {
        console.error("Error loading saved games:", error);
        toast.error(t("livehub.errorLoading"));
      } finally {
        setLoadingGames(false);
      }
    };

    loadSavedGames();
  }, [user]);

  // Live session lifecycle
  const [isLive, setIsLive] = useState<boolean>(() => {
    try { return localStorage.getItem("liveActive") === "1"; } catch { return false; }
  });
  const [liveCode, setLiveCode] = useState<string>(() => {
    try { return localStorage.getItem("liveCurrentCode") || ""; } catch { return ""; }
  });
  const [startedAt, setStartedAt] = useState<number>(() => {
    try { return Number(localStorage.getItem("liveStartedAt") || 0); } catch { return 0; }
  });
  const winnersRef = useRef<{ name: string; meta?: string; at: number }[]>([]);
  const [copied, setCopied] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  // Session timer
  useEffect(() => {
    if (!isLive || !startedAt) return;
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(t);
  }, [isLive, startedAt]);

  // Persist & broadcast
  useEffect(() => {
    try { localStorage.setItem("liveGameConfig", JSON.stringify(config)); } catch {}
    publish({ type: "config", payload: config });
  }, [config]);
  useEffect(() => {
    try { localStorage.setItem("liveWheelPrizes", JSON.stringify(wheelPrizes)); } catch {}
    publish({ type: "wheelPrizes", payload: wheelPrizes });
  }, [wheelPrizes]);
  useEffect(() => {
    try { localStorage.setItem("liveLeaderboard", JSON.stringify(leaderboard)); } catch {}
    publish({ type: "leaderboard", payload: leaderboard });
    // v60: com o estado honesto GameId | null, sem jogo ativo não há ronda
    // para anunciar (antes era escondido pelo tipo mentiroso)
    if (isLive && active) {
      const myScore = leaderboard.filter((e) => e.game === active).reduce((a, b) => a + b.score, 0);
      publish({
        type: "roundState",
        payload: { game: active, phase: "running", timeLeft: 0, score: myScore, at: Date.now() },
      });
    }
  }, [leaderboard, isLive, active]);
  useEffect(() => {
    try { localStorage.setItem("liveActiveGame", active ?? ""); } catch {}
    // v60: sem jogo ativo (null) NADA é publicado — publicar null no bus
    // seria inventar um estado que os consumidores não conhecem
    if (!active) return;
    publish({ type: "activeGame", payload: active });
    if (isLive) publish({ type: "roundState", payload: { game: active, phase: "running", timeLeft: 0, at: Date.now() } });
  }, [active, isLive]);

  // Listen for active-game changes from the dashboard tab
  const hidratarBusRef = useRef(true);
  useEffect(() => {
    const unsub = subscribe((evt) => {
      if (evt.type !== "activeGame") return;
      // v60: o payload do bus é DADO EXTERNO — validado, sem cast
      const jogo = jogoValido(evt.payload, IDS_GAMES);
      if (jogo && jogo !== active) setActive(jogo);
    });
    // Hidratar o último valor do bus UMA vez no montar — o URL ?game= tem prioridade
    if (hidratarBusRef.current) {
      hidratarBusRef.current = false;
      const latest = jogoValido(readLatest<string>("activeGame"), IDS_GAMES);
      if (latest && latest !== active && !gameFromUrl) setActive(latest);
    }
    return unsub;
  }, [active, gameFromUrl]);

  // Sync active game when URL ?game= param changes (e.g. from AllGames page)
  useEffect(() => {
    if (gameFromUrl && GAMES.some(g => g.id === gameFromUrl) && gameFromUrl !== active) {
      setActive(gameFromUrl);
    }
  }, [gameFromUrl]);

  // Auto-scroll to game content on mobile when game changes
  useEffect(() => {
    if (window.innerWidth < 768) {
      setTimeout(() => {
        document.getElementById('game-content-area')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 200);
    }
  }, [active]);

  const activeMeta = useMemo(() => GAMES.find((g) => g.id === active), [GAMES, active]);
  const isImmersiveWorld = active === "kart";

  const recordScore = useCallback((game: string) => (name: string, score: number) => {
    if (!name) return;
    setLeaderboard((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random()}`, name, score, game, at: Date.now() },
    ]);
    // v20 PRO KIT: TODOS os jogos alimentam missões/XP/créditos universalmente
    // (o kart tem progressão PRÓPRIA no aparelho — garagem/moedas)
    // v60: com o estado honesto GameId | null, sem jogo ativo não há score
    // v61: a regra vive no núcleo mundoConvidado (testável em Node) — o kit é
    // TUDO do aparelho, nunca recompensa de conta
    if (deveReportarUniversal(active)) reportUniversalScore(active, activeMeta?.label ?? game, score);
  }, [active, activeMeta]);

  const broadcastWinner = (name: string, meta?: string) => {
    const w = { name, meta, at: Date.now() };
    winnersRef.current = [...winnersRef.current, w];
    if (isLive) publish({ type: "winner", payload: w });
  };

  const resetConfig = () => { setConfig(DEFAULT_CONFIG); setWheelPrizes(DEFAULT_WHEEL_PRIZES); };

  const startLive = () => {
    const code = genCode();
    const now = Date.now();
    setLiveCode(code);
    setStartedAt(now);
    setIsLive(true);
    setLeaderboard([]);
    winnersRef.current = [];
    try {
      localStorage.setItem("liveCurrentCode", code);
      localStorage.setItem("liveStartedAt", String(now));
      localStorage.setItem("liveActive", "1");
    } catch {}
    publish({ type: "liveCode", payload: code });
    publish({ type: "liveStarted", payload: { code, at: now } });
    // v60: null = nenhum jogo ativo (estado real desde a saída do mundo) —
    // o bus conhece string; «» é o representante honesto de «nenhum»
    publish({ type: "roundState", payload: { game: active ?? "", phase: "running", timeLeft: 0, at: now } });
    uiToast({ title: "Live iniciada", description: `Código gerado: ${code}` });
  };

  const [endOpen, setEndOpen] = useState(false);
  const [endCountdown, setEndCountdown] = useState(3);
  const [ending, setEnding] = useState(false);

  // Countdown timer for end-live confirmation
  useEffect(() => {
    if (!endOpen) return;
    setEndCountdown(3);
    const t = setInterval(() => {
      setEndCountdown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [endOpen]);

  const requestEndLive = () => {
    if (!isLive || !liveCode || ending) return;
    setEndOpen(true);
  };

  const confirmEndLive = () => {
    if (ending || endCountdown > 0) return;
    setEnding(true);
    const endedAt = Date.now();
    appendHistory({
      code: liveCode,
      startedAt: startedAt || endedAt,
      endedAt,
      durationSec: Math.max(1, Math.floor((endedAt - (startedAt || endedAt)) / 1000)),
      activeGame: active ?? undefined,
      winners: winnersRef.current,
      leaderboard,
    });
    publish({ type: "liveEnded", payload: { code: liveCode, at: endedAt } });
    publish({ type: "roundState", payload: { game: active ?? "", phase: "ended", timeLeft: 0, at: endedAt } });
    publish({ type: "liveCode", payload: "" });
    setIsLive(false);
    setLiveCode("");
    setStartedAt(0);
    setElapsed(0);
    try {
      localStorage.removeItem("liveCurrentCode");
      localStorage.removeItem("liveStartedAt");
      localStorage.setItem("liveActive", "0");
    } catch {}
    uiToast({ title: "Live encerrada", description: "Vencedores e ranking guardados no histórico." });
    setEndOpen(false);
    setEnding(false);
  };

  const copyCode = async () => {
    if (!liveCode) return;
    await navigator.clipboard.writeText(`${window.location.origin}/lives?code=${liveCode}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const fmtTime = (s: number) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-0">
      {/* v9: SEM Navbar global — o JogosLayout já tem navegação própria fixa;
          as duas navs fixed top-0 sobrepunham-se e esmagavam o topo */}

      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-background to-accent/10" />
        <ParticleBackground preset="stars" count={25} className="absolute inset-0 pointer-events-none" />
        {/* v74 DESKTOP: brilhos ambiente + painel de destaque à direita — o hero
            era max-w-2xl e metade do ecrã desktop ficava MORTA */}
        <div className="desktop-ambient hidden lg:block" aria-hidden="true" />
        <div className="relative container mx-auto px-4 py-6 md:py-10 lg:py-6 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(360px,440px)] lg:gap-10 lg:items-start lg:pt-10">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold mb-3">
              <Gamepad2 className="h-3.5 w-3.5" />
              {GAMES.length} {t("livehub.title")}
            </div>
            <h1 className="font-display text-3xl md:text-5xl font-bold mb-2">
              Jogos <ShimmerText colors={['#00d4ff', '#7b2ff7', '#fbbf24', '#00d4ff']} speed={3} className="text-primary">Online</ShimmerText>
            </h1>
            <p className="text-muted-foreground text-sm md:text-base mb-4">
              {t("livehub.title")}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              {isLive ? (
                <>
                  <div className="flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse pulse-dot" />
                    <span className="text-[11px] text-emerald-700 dark:text-emerald-300 font-bold">AO VIVO · {fmtTime(elapsed)}</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-full bg-card border border-border px-3 py-2">
                    <span className="text-[11px] text-muted-foreground">Código:</span>
                    <span className="font-mono text-sm font-bold text-primary">{liveCode}</span>
                    <button onClick={copyCode} className="p-1 rounded hover:bg-secondary" aria-label="Copiar">
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <ButtonRipple as="div" soundEffect={() => sfx.click()}>
                    <button onClick={requestEndLive} disabled={ending} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-destructive text-destructive-foreground text-xs font-bold hover:bg-destructive/90 disabled:opacity-50">
                      <Square className="h-3.5 w-3.5 fill-current" /> Encerrar Live
                    </button>
                  </ButtonRipple>
                </>
              ) : (
                <>
                  {templateName && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-primary/10 border border-primary/20">
                      <Sparkles className="h-3 w-3 text-primary" />
                      <span className="text-[11px] text-primary font-bold">{templateName}</span>
                    </div>
                  )}
                  <ButtonRipple as="div" soundEffect={() => sfx.success()}>
                    <button onClick={startLive} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-sm font-bold shadow-lg hover:shadow-xl transition-shadow">
                      <Play className="h-4 w-4 fill-current" /> Iniciar Live
                    </button>
                  </ButtonRipple>
                  <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-muted/50 text-muted-foreground text-[11px] font-medium">
                    <Gamepad2 className="h-3 w-3" /> Modo jogo livre
                  </div>
                </>
              )}
              <LiveGameSettings 
                config={config} 
                onChange={setConfig} 
              />
              <ButtonRipple as="div" soundEffect={() => sfx.click()}>
                <Link
                  to="/dashboard/raffles/create"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90"
                >
                  <Plus className="h-3.5 w-3.5" /> Criar Sorteio Vinculado
                </Link>
              </ButtonRipple>
            </div>

            {/* v94: factos REAIS do catálogo no desktop — a coluna esquerda deixa de
                ter espaço morto acima da dobra (números da própria plataforma, nada
                inventado: GAMES.length do catálogo e teto pontosMaxDe do kart) */}
            <div className="hidden lg:flex flex-wrap items-center gap-2 mt-4" data-testid="livehub-hero-factos">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card/60 px-3 py-1.5 text-[11px] font-bold text-muted-foreground">
                <Gamepad2 className="h-3 w-3 text-primary" />
                {t("livehub.hero.factos.jogos", { n: String(GAMES.length) })}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card/60 px-3 py-1.5 text-[11px] font-bold text-muted-foreground">
                🏁 {t("livehub.hero.factos.kart", { n: String(pontosMaxDe("kart")) })}
              </span>
            </div>

            {activeMeta && (
              <NeonBorder colors={['#00d4ff', '#7b2ff7']} speed={3} borderRadius="1rem" glowIntensity={0.4}>
              <div className="mt-4 inline-flex items-center gap-3 rounded-2xl bg-card border border-border px-4 py-2.5">
                {hasArt(activeMeta.id) ? (
                  <GameArtChip id={activeMeta.id} size={36} />
                ) : (
                  <div className={`h-9 w-9 rounded-xl bg-gradient-to-br ${activeMeta.grad} flex items-center justify-center text-lg`}>{activeMeta.emoji}</div>
                )}
                <div className="text-left">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">A jogar agora</p>
                  <p className="text-sm font-bold leading-tight">{activeMeta.label}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${isLive ? "bg-emerald-500/15 text-emerald-600" : "bg-primary/15 text-primary"}`}>
                  {isLive ? "ao vivo" : "pronto a jogar"}
                </span>
              </div>
              </NeonBorder>
            )}
          </motion.div>

          {/* v74 DESKTOP: painel de destaque (SÓ ≥lg). v89 «DESKTOP DE
              PRODUTO»: kart com ARTE real + PRÉMIO visível, PROGRESSÃO acima
              da dobra (leitura da MESMA store) e atalhos com conteúdo
              específico (nada de «clássico · direto» genérico) */}
          <div className="hidden lg:flex flex-col gap-3" data-testid="livehub-hero-desktop">
            {(() => {
              const kartMeta = GAMES.find((g) => g.id === "kart");
              if (!kartMeta) return null;
              const kartPontos = pontosMaxDe("kart");
              return (
                <button
                  onClick={() => setActive("kart")}
                  data-testid="livehub-hero-kart"
                  className="group relative text-left rounded-3xl overflow-hidden border border-rose-400/40 p-5 transition-all hover:border-rose-400/80 hover:shadow-[0_10px_44px_rgba(244,63,94,0.28)]"
                  style={{ background: "linear-gradient(135deg, #4c0519 0%, #7c2d12 55%, #312e81 130%)" }}
                >
                  <div className="absolute inset-0 opacity-60" style={{ background: "radial-gradient(320px 140px at 85% 10%, rgba(251,191,36,0.22), transparent 70%)" }} aria-hidden="true" />
                  <div className="relative flex items-start gap-4">
                    {/* v89: ARTE REAL do kart (cena SVG do catálogo) em vez de emoji */}
                    <div data-testid="livehub-hero-kart-art" className="h-16 w-16 shrink-0 rounded-2xl overflow-hidden border border-rose-400/40 shadow-lg shadow-rose-900/50 group-hover:scale-105 transition-transform" aria-hidden="true">
                      <GameArt id="kart" className="h-full w-full" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-black tracking-widest text-rose-300 uppercase">Destaque de hoje</p>
                      <p className="font-display text-xl font-black text-white leading-tight mt-0.5">{kartMeta.label}</p>
                      <p className="text-[11px] text-white/70 mt-1 line-clamp-2">{kartMeta.desc}</p>
                    </div>
                  </div>
                  <div className="relative mt-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" /> 12 pilotos · online partilhado · garagem com upgrades
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-400 px-4 py-2 text-xs font-black text-white shadow-lg shadow-rose-900/40 group-hover:brightness-110 transition-all">
                      JOGAR ▶
                    </span>
                  </div>
                  {/* v89: o PRÉMIO visível — número REAL do teto de pontos (pontosMaxDe) */}
                  {!!kartPontos && (
                    <span data-testid="livehub-hero-kart-pontos" className="relative mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-400/15 px-2.5 py-1 text-[10px] font-black text-amber-200">
                      🏆 {t("livehub.hero.kartPontos", { n: String(kartPontos) })}
                    </span>
                  )}
                </button>
              );
            })()}

            {/* v89: PROGRESSÃO ACIMA DA DOBRA — leitura da MESMA store;
                reclamar continua SÓ no painel (zero mutações aqui) */}
            <ProgressoHero onVerPainel={() => {
              document.querySelector('[data-testid="painel-progressao"]')?.scrollIntoView({ behavior: "smooth", block: "start" });
            }} />

            <div className="grid grid-cols-3 gap-3">
              {["tetris", "spaceshooter", "chess"].map((id) => {
                const g = GAMES.find((x) => x.id === id);
                if (!g) return null;
                // v89: dados ESPECÍFICOS vêm do CATÁLOGO (fonte única da v78)
                const cat = ALL_GAMES.find((x) => x.id === g.id);
                const difKey = cat?.dificuldade === "Fácil" ? "livehub.dif.facil" : cat?.dificuldade === "Difícil" ? "livehub.dif.dificil" : "livehub.dif.media";
                return (
                  <button
                    key={g.id}
                    onClick={() => setActive(g.id)}
                    className="rounded-2xl border border-border bg-card/80 p-3 text-left transition-all hover:border-primary/50 hover:bg-card hover:-translate-y-0.5"
                    data-testid={`livehub-hero-atalho-${g.id}`}
                  >
                    <div className={`h-9 w-9 rounded-xl bg-gradient-to-br ${g.grad} grid place-items-center text-lg mb-1.5`}>{g.emoji}</div>
                    <p className="text-xs font-bold truncate">{g.label}</p>
                    {/* v89: minutos/pontos/dificuldade REAIS do catálogo */}
                    <p data-testid={`livehub-hero-atalho-info-${g.id}`} className="text-[9px] text-muted-foreground mt-0.5 leading-tight">
                      {t("livehub.hero.atalhoMeta", { p: String(cat?.pontosMax ?? 0), m: String(cat?.minutos ?? 0), d: t(difKey) })}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {modoMundo === "convidado" && (
        <div className="container mx-auto px-3 sm:px-4 pt-3">
          {/* v61: HONESTO — o convidado é um MODO do mundo, não uma carência:
             o progresso do Mundo 3D guarda-se NO APARELHO (IndexedDB + localStorage,
             v41); a conta só é precisa para as recompensas da plataforma (pontos,
             carteira, jogos do gestor), que ficam FORA do perímetro do convidado */}
          <div data-testid="livehub-convidado" className="rounded-xl border border-dashed border-emerald-500/40 bg-emerald-500/5 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
            🧭 <strong>{t("live.convidado.titulo")}</strong> {t("live.convidado.corpo")} <Link to="/register" className="underline font-bold">{t("live.convidado.criar")}</Link> · <Link to="/login" className="underline font-bold">{t("live.convidado.entrar")}</Link>
          </div>
        </div>
      )}

      {/* v72: ANÚNCIOS DO CO-FUNDADOR REGIONAL — o país do jogador vê a
          publicidade DO SEU país (MZ/AO/BR/PT), rotativa e com CTA interna */}
      <div className="container mx-auto px-3 sm:px-4 pt-3">
        <FaixaAnunciosRegionais />
      </div>

      {/* v74 DESKTOP: ordem real de desktop — em ≥lg os JOGOS vêm primeiro
          (destaque → grelha → jogo → desafios) e as RÁDIOS/lives descem;
          no telemóvel a ordem original é mantida (flex só existe em lg) */}
      <section className="container mx-auto px-3 sm:px-4 pt-2 md:py-8 pb-4 sm:pb-8 lg:flex lg:flex-col">
        {/* v13 MOBILE: com o Bateu World ativo o header NÃO renderiza — ele ficava
            por cima da UI full-screen do jogo (criação/HUD) e roubava os toques.
            A navegação de jogos volta ao sair do mundo (pílula «◀ Jogos»). */}
        {!isImmersiveWorld && (
          <MobileDiscoveryHeader
            title={t("livehub.all")}
            searchValue={buscaJogos}
            onSearchChange={setBuscaJogos}
            searchPlaceholder={t("livehub.search")}
            categories={GAMES.filter((g) => !buscaJogos.trim() || g.label.toLowerCase().includes(buscaJogos.trim().toLowerCase())).map((g) => ({ id: g.id, label: g.label, icon: hasArt(g.id) ? <GameArtChip id={g.id} size={18} /> : g.emoji }))}
            activeCategory={active ?? ""}
            onCategoryChange={(id) => {
              // v60: o id vem de componente externo — validado, sem cast
              const jogo = jogoValido(id, IDS_GAMES);
              if (jogo) setActive(jogo);
            }}
          />
        )}

        {/* v78 RETENÇÃO: «JOGOS NO CENTRO» — progressão (Pontos → Nível →
            Missões → Prémios), recomendações por REGRAS e banner honesto de
            convidado. Fica no TOPO da secção (antes da grelha) em telemóvel
            E em desktop (ordem 0 < order-2 da grelha). */}
        {!isImmersiveWorld && (
          <div className="lg:order-1">
            <PainelProgressao onAbrirJogo={(id) => { const j = jogoValido(id, IDS_GAMES); if (j) setActive(j); }} />
          </div>
        )}

        {/* ⭐ REA Twitch: secção de CONSUMO — quem está ao vivo agora na plataforma */}
        {!isImmersiveWorld && livesAgora.length > 0 && (
          <div className="mb-4 lg:order-5" data-testid="livehub-lives-agora">
            <div className="flex items-center gap-2 mb-2">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping bg-rose-500" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
              </span>
              <h2 className="text-sm font-black text-foreground">AO VIVO AGORA</h2>
              <span className="text-[10px] text-muted-foreground">· {livesAgora.length} transmissã{livesAgora.length === 1 ? "o" : "ões"} da comunidade</span>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
              {livesAgora.slice(0, 10).map((lv, i) => (
                <motion.button
                  key={lv.id}
                  onClick={() => navigate(`/live-evento/${lv.slug}`)}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="relative shrink-0 w-[220px] sm:w-[250px] text-left rounded-2xl overflow-hidden border border-rose-500/30 bg-card hover:border-rose-400/60 transition-colors group"
                  data-testid={`live-agora-${i + 1}`}
                >
                  <div className="relative h-[92px] flex items-end p-3" style={{ background: "linear-gradient(135deg, #3f0d1f, #1f0a2e 60%, #0a0a12)" }}>
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[8px] font-black tracking-wider">
                      ● LIVE
                    </span>
                    <span className="absolute top-2 right-2 text-[9px] font-bold text-white/70">▶ assistir</span>
                    <p className="relative text-[12px] font-bold text-white line-clamp-2 leading-snug">{lv.title}</p>
                  </div>
                  <div className="px-3 py-2 flex items-center gap-2">
                    <span className="h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-black text-white" style={{ background: "linear-gradient(135deg, #e11d48, #a855f7)" }}>
                      {(lv.display_name || "B").charAt(0).toUpperCase()}
                    </span>
                    <span className="text-[11px] font-semibold text-muted-foreground truncate">{lv.display_name || "Bateu Oficial"}</span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {/* v79 — estado vazio HONESTO: quando não há transmissões, a página
            nunca fica «em branco» — diz-se a verdade e dá-se a acção real:
            activar notificações (permissão de push) e ver resultados. */}
        {!isImmersiveWorld && livesAgora.length === 0 && (
          <div className="mb-4 rounded-2xl border border-dashed border-border bg-card/60 p-5 text-center lg:order-5" data-testid="livehub-lives-vazio">
            <p className="text-sm font-bold text-foreground">Não há transmissões a decorrer neste momento.</p>
            <p className="mt-1 text-xs text-muted-foreground">A próxima transmissão será anunciada aqui.</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={async () => {
                  const perm = await requestNotificationPermission();
                  if (perm === "granted") toast.success("Notificações activadas — avisamos quando começar a próxima live.");
                  else if (perm === "denied") toast.error("A permissão de notificações está bloqueada nas definições do navegador.");
                  else toast("Sem permissão de notificações — podes activar mais tarde.");
                }}
                data-testid="livehub-activar-notificacoes"
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-transform active:scale-[0.97]"
              >
                <Bell className="h-3.5 w-3.5" />
                Activar notificações
              </button>
              <Link
                to="/historico"
                data-testid="livehub-ver-resultados"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2 text-xs font-bold text-foreground transition-colors hover:bg-secondary"
              >
                <History className="h-3.5 w-3.5" />
                Ver resultados recentes
              </Link>
            </div>
          </div>
        )}

        {/* ⭐ v34 — Rádios PALOP ao vivo (dados REAIS do Radio Browser) */}
        {!isImmersiveWorld && (
          <div className="mb-4 lg:order-6" data-testid="livehub-radios">
            <RadiosPALOP />
          </div>
        )}

        {/* ⭐ BATEU KART — banner destaque permanente (jogo principal) */}
        {!isImmersiveWorld && (
          <motion.button
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
            onClick={() => setActive("kart")}
            data-testid="livehub-destaque-bateu-world"
            className="relative w-full overflow-hidden rounded-2xl mb-4 mt-3 lg:mt-0 lg:order-1 text-left"
            style={{ background: "linear-gradient(120deg, #4c0519 0%, #7c2d12 45%, #713f12 100%)", border: "1px solid rgba(251,113,133,0.5)", boxShadow: "0 0 36px rgba(244,63,94,0.35)" }}
          >
            <motion.div className="absolute inset-0" style={{ background: "radial-gradient(circle at 12% 25%, rgba(255,255,255,0.16), transparent 50%), radial-gradient(circle at 88% 80%, rgba(251,191,36,0.3), transparent 45%)" }} animate={{ opacity: [0.5, 0.9, 0.5] }} transition={{ duration: 4, repeat: Infinity }} />
            <div className="relative z-10 px-4 py-3.5 flex items-center gap-3">
              <motion.span className="text-3xl" animate={{ y: [0, -3, 0] }} transition={{ duration: 2.2, repeat: Infinity }}>🏎️</motion.span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-display text-base font-black text-white">🏎️ BATEU KART: CIRCUITO DAS LENDAS</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-gradient-to-r from-emerald-500 to-lime-400 text-white text-[8px] font-black animate-pulse">JOGO PRINCIPAL · DESTAQUE</span>
                </div>
                <p className="text-[10px] font-semibold text-white/80 truncate">
                  Corridas LONGAS contra 11 pilotos — derrapa para o mini-turbo, usa armas e melhora o carro na garagem. ONLINE: sala partilhada de verdade!
                </p>
              </div>
              <span className="shrink-0 px-3 py-1.5 rounded-lg bg-gradient-to-r from-rose-500 to-amber-400 text-white text-[10px] font-black">JOGAR ▶</span>
            </div>
          </motion.button>
        )}

        {/* ⭐ v70 — DESAFIOS DE EMPRESAS: prémios patrocinados (o mecanismo real vive no aparelho) */}
        {!isImmersiveWorld && (
          <div className="lg:order-4">
            <PainelDesafios onJogar={() => setActive("kart")} />
          </div>
        )}

        {/* v74 DESKTOP: pesquisa + contagem — o MobileDiscoveryHeader é md:hidden,
            o desktop NÃO TINHA pesquisa nenhuma no hub */}
        {!isImmersiveWorld && (
          <div className="hidden md:flex items-center gap-3 mb-5 lg:order-0">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <input
                value={buscaJogos}
                onChange={(e) => setBuscaJogos(e.target.value)}
                placeholder={t("livehub.search")}
                className="w-full h-10 pl-9 pr-3 rounded-full bg-card border border-border text-sm outline-none transition-colors focus:border-primary/50"
                data-testid="livehub-busca-desktop"
              />
            </div>
            <span className="text-xs text-muted-foreground font-medium">
              {jogosFiltradosDesktop.length} de {GAMES.length} jogos
            </span>
          </div>
        )}

        <div data-testid="livehub-grelha" className="hidden md:grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3 mb-8 mt-4 lg:mt-5 lg:order-2">
          {jogosFiltradosDesktop.map((g) => {
            const isActive = active === g.id;
            const featured = g.id === "kart";
            return (
              <button
                key={g.id}
                onClick={() => setActive(g.id)}
                className={`group text-left rounded-2xl border-2 p-4 transition-all duration-200 relative overflow-hidden hover:-translate-y-1 ${
                  featured
                    ? "border-rose-400/70 bg-gradient-to-br from-rose-500/10 via-card to-indigo-500/10 shadow-[0_0_18px_rgba(244,63,94,0.18)] hover:shadow-[0_0_26px_rgba(244,63,94,0.3)] col-span-2 lg:col-span-2"
                    : isActive ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/40 hover:shadow-lg"
                }`}
              >
                {featured && (
                  <span className="absolute right-0 top-0 rounded-bl-xl bg-gradient-to-r from-rose-500 to-orange-500 px-2 py-0.5 text-[9px] font-black tracking-wider text-white">
                    ⭐ DESTAQUE
                  </span>
                )}
                <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${g.grad} mb-2 ${featured ? "h-12 w-12 ring-2 ring-fuchsia-400/50" : ""}`}>
                  <g.icon className={`text-white ${featured ? "h-6 w-6" : "h-5 w-5"}`} />
                </div>
                <p className={`font-display font-bold mb-1 ${featured ? "text-base" : "text-sm"}`}>{g.label}</p>
                <p className="text-[11px] text-muted-foreground line-clamp-2">{g.desc}</p>
                {/* v78 RETENÇÃO: o cartão mostra o BENEFÍCIO — não só «Jogar» */}
                {!!g.pontosMax && (
                  <span data-testid={`livehub-card-pontos-${g.id}`} className="mt-2 inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-400/10 px-2 py-1 text-[10px] font-black text-amber-300">
                    Até {g.pontosMax} pontos
                  </span>
                )}
                {/* v74 DESKTOP: chip JOGAR no hover — o cartão diz o que faz */}
                <span className="mt-2 inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-1 text-[10px] font-black text-primary opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all">
                  JOGAR ▶
                </span>
                {featured && (
                  <p className="mt-1.5 text-[10px] font-bold text-fuchsia-400 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-fuchsia-400 animate-pulse" />
                    Corridas online · garagem com melhorias de carro e armas
                  </p>
                )}
              </button>
            );
          })}
          {/* v72: cartão PATROCINADO do co-fundador regional (destaque na grelha) */}
          <CartaoAnuncioRegional className="col-span-2 lg:col-span-2" />
        </div>

        {/* v88 DESIGN DESKTOP: minmax(0,…) em AMBAS as colunas + min-w-0 nos filhos —
            o 1fr simples deixa a pista crescer com o min-content dos jogos
            (roda/canvas) e empurrava a página 360px além do ecrã no desktop */}
        <div id="game-content-area" className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)] gap-6 mt-4 lg:mt-0 lg:order-3">
          <div className="min-w-0">
            {/* v20 PRO KIT: progressão universal — missões diárias do jogo activo */}
            {!isImmersiveWorld && (
              <div className="mb-3">
                <MissionsBar gameId={active} gameName={activeMeta?.label ?? "Jogo"} />
              </div>
            )}
            {/* v13+: o BATEU KART tem HUD própria — chrome do wrapper escondido
                (evita 2 botões de ecrã inteiro e sobreposição no modo foto) */}
            <GameFullscreenWrapper gameName={activeMeta?.label ?? ""} hideChrome={isImmersiveWorld}>
            <AnimatePresence mode="wait">
              <Suspense fallback={
                <div className="flex flex-col items-center justify-center py-24 gap-3" data-testid="hub-loading">
                  <Loader2 className="h-9 w-9 animate-spin text-primary" />
                  <p className="text-xs font-bold text-muted-foreground">A carregar o jogo…</p>
                  <p className="text-[10px] text-muted-foreground/60">prepara-te, isto é grande 😄</p>
                </div>
              }>
              {active === "wheel" && (
                <motion.div key="wheel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <div className="mb-8">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-xl font-bold flex items-center gap-2">
                        <Gamepad2 className="w-5 h-5" />
                        {selectedGameId ? "Jogo Selecionado" : "Escolha um Jogo Salvo"}
                      </h3>
                      <Link
                        to={spinWheelManagerPath}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90"
                      >
                        <Plus className="h-3.5 w-3.5" /> Criar/Editar Jogo
                      </Link>
                    </div>
                    
                    {loadingGames ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      </div>
                    ) : savedGames.length === 0 ? (
                      <div className="text-center py-8 bg-card border border-dashed border-border rounded-2xl">
                        <p className="text-muted-foreground mb-4">Ainda não tens nenhum jogo salvo!</p>
                        <Link
                          to={spinWheelManagerPath}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90"
                        >
                          <Plus className="h-3.5 w-3.5" /> Criar Primeiro Jogo
                        </Link>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <button
                          onClick={() => setSelectedGameId(null)}
                          className={`p-4 rounded-2xl border-2 transition-all text-left ${
                            !selectedGameId ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/40"
                          }`}
                        >
                          <p className="font-bold">Modo Rápido</p>
                          <p className="text-xs text-muted-foreground">Edita prêmios diretamente aqui</p>
                        </button>

                        {savedGames.map(game => (
                          <button
                            key={game.id}
                            onClick={() => setSelectedGameId(game.id)}
                            className={`p-4 rounded-2xl border-2 transition-all text-left ${
                              selectedGameId === game.id ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/40"
                            }`}
                          >
                            <div className="flex justify-between items-start">
                              <p className="font-bold">{game.name}</p>
                              {game.is_published ? (
                                <span className="px-2 py-0.5 rounded-full bg-green-500/10 text-green-600 text-xs font-bold">
                                  Publicado
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 text-xs font-bold">
                                  Rascunho
                                </span>
                              )}
                            </div>
                            {game.company_slogan && <p className="text-xs text-muted-foreground mt-1">{game.company_slogan}</p>}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  <GameErrorBoundary gameName="Roda de Prémios">
                  <PrizeWheel 
                    prizes={wheelPrizes} 
                    onChange={setWheelPrizes} 
                    gameId={selectedGameId || undefined}
                    branding={branding}
                  />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "tap" && (
                <motion.div key="tap" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Tap Battle">
                  <TapBattle duration={config.tapDuration} onScore={recordScore("Tap Battle")} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "quiz" && (
                <motion.div key="quiz" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Quiz Battle">
                  <QuizBattle totalQuestions={config.quizQuestions} timePerQ={config.quizTimePerQ} onScore={recordScore("Quiz Battle")} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "mystery" && (
                <motion.div key="mystery" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Caixa Misteriosa">
                  <MysteryBox
                    highChance={config.mysteryHigh}
                    lowChance={config.mysteryLow}
                    noneChance={config.mysteryNone}
                    onScore={recordScore("Caixa Misteriosa")}
                  />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "keyword" && (
                <motion.div key="keyword" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Caça à Palavra">
                  <KeywordHunt
                    liveCode={liveCode}
                    onScore={recordScore("Caça à Palavra")}
                    onWinner={(name, kw) => broadcastWinner(name, `Caça à Palavra · "${kw}"`)}
                  />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "emoji" && (
                <motion.div key="emoji" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Batalha de Emojis">
                  <EmojiBattle
                    onScore={recordScore("Batalha de Emojis")}
                    onWinner={(label, votes) => broadcastWinner(label, `Batalha de Emojis · ${votes} votos`)}
                  />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "millionaire" && (
                <motion.div key="millionaire" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Quem Quer Ser Milionário?">
                  <EnhancedMillionaireGame />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "kahoot" && (
                <motion.div key="kahoot" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Quiz ao Vivo">
                  <KahootMultiplayerQuiz scheduledLiveId={undefined} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "bingo" && (
                <motion.div key="bingo" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Bingo ao Vivo">
                  <LiveBingo liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "challenge" && (
                <motion.div key="challenge" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Roleta de Desafios">
                  <ChallengeRoulette />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "vsduel" && (
                <motion.div key="vsduel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Arena de Duelo VS">
                  <VSDuelArena onScore={recordScore("Arena de Duelo VS")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "speed" && (
                <motion.div key="speed" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Duelo de Velocidade">
                  <SpeedReaction onScore={recordScore("Duelo de Velocidade")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "truthordare" && (
                <motion.div key="truthordare" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Verdade ou Desafio">
                  <TruthOrDare onScore={recordScore("Verdade ou Desafio")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "memory" && (
                <motion.div key="memory" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Jogo da Memória VS">
                  <MemoryChallenge onScore={recordScore("Jogo da Memória VS")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "punishment" && (
                <motion.div key="punishment" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Roleta de Castigos">
                  <PunishmentWheel />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "boknowledge" && (
                <motion.div key="boknowledge" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Batalha de Conhecimentos">
                  <BattleOfKnowledge onScore={recordScore("Batalha de Conhecimentos")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "guessEmoji" && (
                <motion.div key="guessEmoji" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Adivinhe o Emoji">
                  <GuessTheEmoji onScore={recordScore("Adivinhe o Emoji")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "quickdraw" && (
                <motion.div key="quickdraw" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Desenho Rápido">
                  <QuickDrawChallenge onScore={recordScore("Desenho Rápido")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "hotpotato" && (
                <motion.div key="hotpotato" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Batata Quente">
                  <HotPotatoGame onScore={recordScore("Batata Quente")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "numguess" && (
                <motion.div key="numguess" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Adivinha o Número VS">
                  <NumberGuessBattle onScore={recordScore("Adivinha o Número VS")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "chaos" && (
                <motion.div key="chaos" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Desafio Caótico">
                  <ChaosChallenge onScore={recordScore("Desafio Caótico")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "checkers" && (
                <motion.div key="checkers" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Damas">
                  <CheckersGame onScore={recordScore("Damas")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "ludo" && (
                <motion.div key="ludo" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Ludo">
                  <LudoGame onScore={recordScore("Ludo")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "snakesladders" && (
                <motion.div key="snakesladders" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Cobras e Escadas">
                  <SnakesLaddersGame onScore={recordScore("Cobras e Escadas")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "connect4" && (
                <motion.div key="connect4" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Ligar 4">
                  <ConnectFourGame onScore={recordScore("Ligar 4")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "battleship" && (
                <motion.div key="battleship" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Batalha Naval">
                  <BattleshipGame onScore={recordScore("Batalha Naval")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "tictactoe" && (
                <motion.div key="tictactoe" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Galo VS">
                  <TicTacToeVS onScore={recordScore("Galo VS")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "uno" && (
                <motion.div key="uno" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="UNO Cartas">
                  <UnoCardGame onScore={recordScore("UNO Cartas")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "snakebattle" && (
                <motion.div key="snakebattle" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Batalha de Cobras">
                  <SnakeBattle onScore={recordScore("Batalha de Cobras")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "rps" && (
                <motion.div key="rps" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Pedra Papel Tesoura">
                  <RockPaperScissors onScore={recordScore("Pedra Papel Tesoura")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "colorsequence" && (
                <motion.div key="colorsequence" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Sequência de Cores">
                  <ColorSequence onScore={recordScore("Sequência de Cores")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "spaceshooter" && (
                <motion.div key="spaceshooter" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Nave Espacial VS">
                  <SpaceShooter onScore={recordScore("Nave Espacial VS")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "ballbreaker" && (
                <motion.div key="ballbreaker" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Quebra-Bloco VS">
                  <BallBreaker onScore={recordScore("Quebra-Bloco VS")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "reactionrace" && (
                <motion.div key="reactionrace" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Corrida de Reação">
                  <ReactionRace onScore={recordScore("Corrida de Reação")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "quickmath" && (
                <motion.div key="quickmath" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Duelo de Matemática">
                  <QuickMath onScore={recordScore("Duelo de Matemática")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "memorycards" && (
                <motion.div key="memorycards" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Memória VS Cartas">
                  <MemoryCardsVS onScore={recordScore("Memória VS Cartas")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "wordscramble" && (
                <motion.div key="wordscramble" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Palavras Embaralhadas">
                  <WordScramble onScore={recordScore("Palavras Embaralhadas")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "tictactoepro" && (
                <motion.div key="tictactoepro" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Galo PRO">
                  <TicTacToePro onScore={recordScore("Galo PRO")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "guessnumber100" && (
                <motion.div key="guessnumber100" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Adivinha 1 a 100">
                  <GuessNumber100 onScore={recordScore("Adivinha 1 a 100")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "colormatch" && (
                <motion.div key="colormatch" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Cor versus Palavra">
                  <ColorMatch onScore={recordScore("Cor versus Palavra")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "targettap" && (
                <motion.div key="targettap" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Alvo Rápido">
                  <TargetTap onScore={recordScore("Alvo Rápido")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "diceluel" && (
                <motion.div key="diceluel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Duelo de Dados">
                  <DiceDuel onScore={recordScore("Duelo de Dados")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "patternmemory" && (
                <motion.div key="patternmemory" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Memória de Padrões">
                  <PatternMemory onScore={recordScore("Memória de Padrões")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "triviaflash" && (
                <motion.div key="triviaflash" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Trivia Flash">
                  <TriviaFlash onScore={recordScore("Trivia Flash")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "dominoes" && (
                <motion.div key="dominoes" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Dominó">
                  <Dominoes onScore={recordScore("Dominó")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "mazerace" && (
                <motion.div key="mazerace" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Corrida no Labirinto">
                  <MazeRace onScore={recordScore("Corrida no Labirinto")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "slotsvs" && (
                <motion.div key="slotsvs" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Caça-Níqueis VS">
                  <SlotsVS onScore={recordScore("Caça-Níqueis VS")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "match4" && (
                <motion.div key="match4" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Combina 4">
                  <Match4Grid onScore={recordScore("Combina 4")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "towerstack" && (
                <motion.div key="towerstack" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Torre VS">
                  <TowerStack onScore={recordScore("Torre VS")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "cannonbattle" && (
                <motion.div key="cannonbattle" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Batalha de Canhões">
                  <CannonBattle onScore={recordScore("Batalha de Canhões")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "spotdifference" && (
                <motion.div key="spotdifference" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Encontre Diferenças">
                  <SpotDifference onScore={recordScore("Encontre Diferenças")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "wordchain" && (
                <motion.div key="wordchain" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Corrente de Palavras">
                  <WordChain onScore={recordScore("Corrente de Palavras")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "numbertetris" && (
                <motion.div key="numbertetris" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Números Caindo">
                  <NumberTetris onScore={recordScore("Números Caindo")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "tetris" && (
                <motion.div key="tetris" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Tetris">
                  <Tetris onScore={recordScore("Tetris")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "pongvs" && (
                <motion.div key="pongvs" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Pong VS">
                  <PongVS onScore={recordScore("Pong VS")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "whackamole" && (
                <motion.div key="whackamole" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Bate o Alvo">
                  <WhackAMole onScore={recordScore("Bate o Alvo")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "colorcatch" && (
                <motion.div key="colorcatch" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Pesca Cores">
                  <ColorCatch onScore={recordScore("Pesca Cores")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "mexerica" && (
                <motion.div key="mexerica" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Mexerica">
                  <MexericaGame onScore={recordScore("Mexerica")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "chigogo" && (
                <motion.div key="chigogo" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Chigogo">
                  <ChigogoGame onScore={recordScore("Chigogo")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "urusse" && (
                <motion.div key="urusse" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Urusse">
                  <UrusseGame onScore={recordScore("Urusse")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "capulanaquiz" && (
                <motion.div key="capulanaquiz" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Capulana Quiz">
                  <CapulanaQuiz onScore={recordScore("Capulana Quiz")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "carromboard" && (
                <motion.div key="carromboard" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Carrom">
                  <CarromBoard onScore={recordScore("Carrom")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "teenpatti" && (
                <motion.div key="teenpatti" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Teen Patti">
                  <TeenPatti onScore={recordScore("Teen Patti")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "kabaddiraid" && (
                <motion.div key="kabaddiraid" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Kabaddi Raid">
                  <KabaddiRaid onScore={recordScore("Kabaddi Raid")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "battleroyale" && (
                <motion.div key="battleroyale" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Battle Royale">
                  <BattleRoyaleGame onScore={recordScore("Battle Royale")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "chess" && (
                <motion.div key="chess" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Xadrez">
                  <ChessGame onScore={recordScore("Xadrez")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "flappybird" && (
                <motion.div key="flappybird" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Flappy Bird">
                  <FlappyBirdGame onScore={recordScore("Flappy Bird")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "bounce" && (
                <motion.div key="bounce" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Bounce">
                  <BounceGame onScore={recordScore("Bounce")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "fruitninja" && (
                <motion.div key="fruitninja" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Fruta Ninja">
                  <FruitNinjaGame onScore={recordScore("Fruta Ninja")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "typingracer" && (
                <motion.div key="typingracer" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Corrida de Digitacao">
                  <TypingRacer onScore={recordScore("Corrida de Digitacao")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "kart" && createPortal(
                <motion.div key="kart" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[80] bg-black">
                  <ToggleEcraInteiro />
                  <GameErrorBoundary gameName="BATEU KART: Circuito das Lendas">
                    <BateuKart onScore={(moedas: number) => recordScore("BATEU KART")("BATEU KART", moedas)} onExit={() => { setActive(null); try { window.history.replaceState(null, "", "/lives"); } catch { /* ignore */ } window.scrollTo({ top: 0 }); }} />
                  </GameErrorBoundary>
                </motion.div>, document.body)}
              {active === "p2pbet" && (
                <motion.div key="p2pbet" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Arena de Apostas P2P">
                  <P2PBetArena onScore={recordScore("Arena de Apostas P2P")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "ntchuva" && (
                <motion.div key="ntchuva" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Ntchuva">
                  <NtchuvaGame onScore={recordScore("Ntchuva")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "djikota" && (
                <motion.div key="djikota" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Djikota">
                  <DjikotaGame onScore={recordScore("Djikota")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "bicho" && (
                <motion.div key="bicho" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Jogo do Bicho">
                  <BichoGame onScore={recordScore("Jogo do Bicho")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "uri" && (
                <motion.div key="uri" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Uri">
                  <UriGame onScore={recordScore("Uri")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "mines" && (
                <motion.div key="mines" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Mines">
                  <MinesGame onScore={recordScore("Mines")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "plinko" && (
                <motion.div key="plinko" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Plinko">
                  <PlinkoGame onScore={recordScore("Plinko")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "crash" && (
                <motion.div key="crash" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Crash">
                  <CrashGame onScore={recordScore("Crash")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "hilo" && (
                <motion.div key="hilo" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Hi-Lo">
                  <HiLoGame onScore={recordScore("Hi-Lo")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "raspadinha" && (
                <motion.div key="raspadinha" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Raspadinha">
                  <RaspadinhaGame onScore={recordScore("Raspadinha")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "keno" && (
                <motion.div key="keno" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Keno">
                  <KenoGame onScore={recordScore("Keno")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "limbo" && (
                <motion.div key="limbo" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Limbo">
                  <LimboGame onScore={recordScore("Limbo")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>              )}
              {active === "blackjack" && (
                <motion.div key="blackjack" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Blackjack">
                    <BlackjackGame onScore={recordScore("Blackjack")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "pokemon" && (
                <motion.div key="pokemon" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Pokémon Quiz">
                    <PokemonGuess onScore={recordScore("Pokémon Quiz")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "chesspuzzle" && (
                <motion.div key="chesspuzzle" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Puzzle de Xadrez">
                    <ChessPuzzle onScore={recordScore("Xadrez Puzzle")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              {active === "sabores" && (
                <motion.div key="sabores" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GameErrorBoundary gameName="Sabores do Mundo">
                    <SaboresDoMundo onScore={recordScore("Sabores do Mundo")} liveCode={liveCode} />
                  </GameErrorBoundary>
                </motion.div>
              )}
              </Suspense>
            </AnimatePresence>
            </GameFullscreenWrapper>
          </div>

          <aside className="min-w-0 space-y-4">
            {/* v9: widgets de streamer só em ecrãs grandes — no mobile ficavam
                empilhados abaixo do jogo a tapar o essencial */}
            <div className="hidden lg:block">
              <LevelProgressWidget />
            </div>
            <div className="hidden lg:block">
              <LiveControlPanel
                liveCode={liveCode}
                entries={leaderboard}
                onClear={() => setLeaderboard([])}
                onResetConfig={resetConfig}
                isLive={isLive}
                elapsedSec={elapsed}
                activeGameLabel={activeMeta?.label}
                onStartLive={startLive}
                onEndLive={requestEndLive}
                onBroadcastWinner={broadcastWinner}
              />
            </div>
            <LiveLeaderboard entries={leaderboard} onClear={() => setLeaderboard([])} />
            {user && (
              <AmbassadorPanel
                businessUserId={user.id}
                businessName={user.email?.split("@")[0] || "esta empresa"}
                liveCode={liveCode}
                compact
              />
            )}

            <GlowPulse glowColor="#fbbf24" intensity={0.3} speed={4} borderRadius="1rem">
            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <h3 className="font-display text-sm font-bold"><ShimmerText colors={['#00d4ff', '#fbbf24']} speed={4} className="font-display text-sm font-bold">Dicas</ShimmerText></h3>
              </div>
              <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4">
                <li>Escolhe qualquer jogo da lista e joga imediatamente.</li>
                <li>Empresas podem iniciar uma live para envolver a audiência.</li>
                <li>O teu ranking local é guardado automaticamente.</li>
                <li>Desafia os teus amigos e supera o teu recorde!</li>
              </ul>
            </div>
            </GlowPulse>

            <GlowPulse glowColor="#7b2ff7" intensity={0.3} speed={5} borderRadius="1rem">
            <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/10 to-accent/10 p-4">
              <div className="flex items-center gap-2 mb-1">
                <Users className="h-4 w-4 text-primary" />
                <h3 className="font-display text-sm font-bold"><ShimmerText colors={['#7b2ff7', '#a855f7']} speed={4} className="font-display text-sm font-bold">Modo Multi-jogador</ShimmerText></h3>
              </div>
              <p className="text-xs text-muted-foreground">
                Vários jogos suportam 1v1 ou contra bot IA — perfeito para desafiar amigos. Inicia uma live para partilhar com a audiência!
              </p>
            </div>
            </GlowPulse>
          </aside>
        </div>
      </section>

      <Footer />
      <EngagementBar />

      <AnimatePresence>
        {endOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => !ending && setEndOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9 }}
              className="w-full max-w-md rounded-3xl bg-card border border-border p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="h-12 w-12 rounded-2xl bg-destructive/15 text-destructive flex items-center justify-center">
                  <Square className="h-5 w-5 fill-current" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold">Encerrar a Live?</h3>
                  <p className="text-xs text-muted-foreground">O código <span className="font-mono font-bold text-foreground">{liveCode}</span> será invalidado e o ranking será arquivado no histórico.</p>
                </div>
              </div>

              <div className="rounded-2xl bg-muted/40 border border-border p-4 mb-4 text-center">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold mb-1">Confirmação disponível em</p>
                <p className={`font-mono text-3xl font-bold ${endCountdown === 0 ? "text-destructive" : "text-primary"}`}>
                  {endCountdown > 0 ? `${endCountdown}s` : "Pronto"}
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => !ending && setEndOpen(false)}
                  disabled={ending}
                  className="flex-1 px-4 py-2.5 rounded-full bg-secondary text-foreground text-sm font-bold disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmEndLive}
                  disabled={endCountdown > 0 || ending}
                  className="flex-1 px-4 py-2.5 rounded-full bg-destructive text-destructive-foreground text-sm font-bold hover:bg-destructive/90 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {ending ? "A encerrar…" : "Encerrar Live"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LiveHub;
