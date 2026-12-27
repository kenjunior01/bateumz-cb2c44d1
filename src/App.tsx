import { useState, useEffect, useRef, Component, lazy, Suspense, type ReactNode, type ErrorInfo } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import BackgroundDecorations from "@/components/BackgroundDecorations";
import CountryLanguageSync from "@/components/CountryLanguageSync";
import { BrowserRouter, Route, Routes, useLocation, Navigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import PageTransition from "@/components/PageTransition";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { DynamicThemeProvider } from "@/contexts/DynamicThemeContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { RegionalThemeProvider } from "@/contexts/RegionalThemeContext";
import { RegionalConfigProvider, useRegionalContext } from "@/hooks/useRegionalConfig.tsx";
import { useSwipeBack } from "@/hooks/useSwipeBack";
// Lazy-loaded game components (heavy, only needed on specific routes)
const EnhancedMillionaireGame = lazy(() => import("./components/livegames/EnhancedMillionaireGame.tsx"));
const PrizeWheel = lazy(() => import("./components/livegames/PrizeWheel.tsx"));
import RegionalPreviewBar from "@/components/admin/RegionalPreviewBar";
import WorldSwitcher from "@/components/WorldSwitcher";
import RegionalCEODashboard from "@/components/RegionalCEODashboard";
import PayPalProvider from "@/components/payments/PayPalProvider";
import ProtectedRoute from "@/components/ProtectedRoute";
import ErrorBoundary from "@/components/ErrorBoundary";
import { hardReset } from "@/lib/self-heal";
import DashboardLayout from "./layouts/DashboardLayout.tsx";
import AdminLayout from "./layouts/AdminLayout.tsx";
import LoadingScreen from "./components/LoadingScreen.tsx";
import { initRoutePrefetch } from "@/lib/routePrefetch";
import { ouvirPartidasEsport } from "@/lib/esport"; // v86 E-SPORT: bus de partidas reais (torneios/ligas)
import { trocarUsuarioEsport } from "@/lib/esportStore"; // v91 E-SPORT SEGUE A CONTA: binding + sync

import MascotBuddy from "./components/MascotBuddy.tsx";
import MobileTopBar from "./components/MobileTopBar.tsx";
import { useIsMobile } from "@/hooks/use-mobile";
import BottomTabBar from "./components/BottomTabBar.tsx";
import NavLateral from "./components/NavLateral.tsx";
import MobileMenuDrawer from "./components/mobile/MobileMenuDrawer.tsx";
import { MobileNavProvider } from "./contexts/MobileNavigationContext.tsx";
import RecentPagesTracker from "./components/mobile/RecentPagesTracker.tsx";
import PushNotificationBanner from "./components/notifications/PushNotificationBanner.tsx";

// New live entertainment pages (lazy-loaded for performance)
const KahootMultiplayerQuiz = lazy(() => import("./components/livegames/KahootMultiplayerQuiz.tsx"));
const LiveBingo = lazy(() => import("./components/livegames/LiveBingo.tsx"));
const ChallengeRoulette = lazy(() => import("./components/livegames/ChallengeRoulette.tsx"));
import { Button } from "@/components/ui/button";

// Layout components (used as route wrappers, NOT lazy-loaded)
import EsportsLayout from "./pages/esports/EsportsLayout.tsx";
import SorteiosLayout from "./pages/sorteios/SorteiosLayout.tsx";
import JogosLayout from "./pages/jogos/JogosLayout.tsx";

// ============================================================
// Lazy-loaded page components (~110 pages)
// ============================================================
const AdminRegionalBranding = lazy(() => import("./pages/admin/AdminRegionalBranding.tsx"));
const AdminRegionalDashboard = lazy(() => import("./pages/admin/AdminRegionalDashboard.tsx"));
const AdminSuperDashboard = lazy(() => import("./pages/admin/AdminSuperDashboard.tsx"));
const EngagementLeaderboard = lazy(() => import("./pages/EngagementLeaderboard.tsx"));
const Arena = lazy(() => import("./pages/Arena.tsx"));
const AdminMillionaireManager = lazy(() => import("./pages/admin/AdminMillionaireManager.tsx"));
const AdminSpinWheelManager = lazy(() => import("./pages/admin/AdminSpinWheelManager.tsx"));
const Index = lazy(() => import("./pages/Index.tsx"));
const GameDetail = lazy(() => import("./pages/GameDetail.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));
const Login = lazy(() => import("./pages/Login.tsx"));
const Register = lazy(() => import("./pages/Register.tsx"));
const OAuthConsent = lazy(() => import("./pages/OAuthConsent.tsx"));
const OAuthDevFallback = lazy(() => import("./pages/OAuthDevFallback.tsx"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword.tsx"));
const ResetPassword = lazy(() => import("./pages/ResetPassword.tsx"));
const Marketplace = lazy(() => import("./pages/Marketplace.tsx"));
const RaffleDetail = lazy(() => import("./pages/RaffleDetail.tsx"));
const UserDashboard = lazy(() => import("./pages/UserDashboard.tsx"));
const DashboardOverview = lazy(() => import("./pages/dashboard/DashboardOverview.tsx"));
const DashboardRaffles = lazy(() => import("./pages/dashboard/DashboardRaffles.tsx"));
const DashboardAnalytics = lazy(() => import("./pages/dashboard/DashboardAnalytics.tsx"));
const SocialAnalytics = lazy(() => import("./pages/dashboard/SocialAnalytics.tsx"));
const DashboardParticipants = lazy(() => import("./pages/dashboard/DashboardParticipants.tsx"));
const DashboardSettings = lazy(() => import("./pages/dashboard/DashboardSettings.tsx"));
const CreateRaffle = lazy(() => import("./pages/dashboard/CreateRaffle.tsx"));
const LiveDraw = lazy(() => import("./pages/LiveDraw.tsx"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard.tsx"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers.tsx"));
const AdminRaffles = lazy(() => import("./pages/admin/AdminRaffles.tsx"));
const AdminRevenue = lazy(() => import("./pages/admin/AdminRevenue.tsx"));
const AdminPayments = lazy(() => import("./pages/admin/AdminPayments.tsx"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings.tsx"));
const AdminGameManager = lazy(() => import("./pages/admin/AdminGameManager.tsx"));
const AdminAuditLogs = lazy(() => import("./pages/admin/AdminAuditLogs.tsx"));
const Contests = lazy(() => import("./pages/Contests.tsx"));
const ContestDetail = lazy(() => import("./pages/ContestDetail.tsx"));
const AdminCronJobs = lazy(() => import("./pages/admin/AdminCronJobs.tsx"));
const AdminCoFounders = lazy(() => import("./pages/admin/AdminCoFounders.tsx"));
const AdminAds = lazy(() => import("./pages/admin/AdminAds.tsx"));
const AdminRegionalRevenue = lazy(() => import("./pages/admin/AdminRegionalRevenue.tsx"));
const AdminRegionalManagers = lazy(() => import("./pages/admin/AdminRegionalManagers.tsx"));
const AdminPlans = lazy(() => import("./pages/admin/AdminPlans.tsx"));
const AdminVouchers = lazy(() => import("./pages/admin/AdminVouchers.tsx"));
const Install = lazy(() => import("./pages/Install.tsx"));
const Referral = lazy(() => import("./pages/Referral.tsx"));
const Community = lazy(() => import("./pages/Community.tsx"));
const WhiteLabelConfig = lazy(() => import("./pages/dashboard/WhiteLabelConfig.tsx"));
const DashboardPrizes = lazy(() => import("./pages/dashboard/DashboardPrizes.tsx"));
const DashboardNotifications = lazy(() => import("./pages/dashboard/DashboardNotifications.tsx"));
const Profile = lazy(() => import("./pages/Profile.tsx"));
const Terms = lazy(() => import("./pages/Terms.tsx"));
const Privacy = lazy(() => import("./pages/Privacy.tsx"));
const HowItWorks = lazy(() => import("./pages/HowItWorks.tsx"));
const FAQ = lazy(() => import("./pages/FAQ.tsx"));
// v39 auditoria bateu.online: suporte e protecção do jogador como páginas
// públicas próprias (plano 0–14 dias: «publicar suporte…» + «a um toque»)
const Suporte = lazy(() => import("./pages/Suporte.tsx"));
// v54 — BATEU IA (NVIDIA Nemotron): chat com streaming real + thinking
const IaBateu = lazy(() => import("./pages/IaBateu.tsx"));
const Protecao = lazy(() => import("./pages/Protecao.tsx"));
const RaffleHistory = lazy(() => import("./pages/RaffleHistory.tsx"));
const MyTickets = lazy(() => import("./pages/MyTickets.tsx"));
const EditRaffle = lazy(() => import("./pages/dashboard/EditRaffle.tsx"));
const SocialRaffleManager = lazy(() => import("./pages/dashboard/SocialRaffleManager.tsx"));
const Blog = lazy(() => import("./pages/Blog.tsx"));
const BlogPostDetail = lazy(() => import("./pages/BlogPostDetail.tsx"));
const AllGames = lazy(() => import("./pages/AllGames.tsx"));
const Premios = lazy(() => import("./pages/Premios.tsx")); // v79 ciclo de prémios
const AdminContests = lazy(() => import("./pages/admin/AdminContests.tsx"));
const AdminModeracao = lazy(() => import("./pages/admin/AdminModeracao.tsx")); // v82 moderação com IA
const DashboardContests = lazy(() => import("./pages/dashboard/DashboardContests.tsx"));
const BusinessProfile = lazy(() => import("./pages/BusinessProfile.tsx"));
const BusinessDirectory = lazy(() => import("./pages/BusinessDirectory.tsx"));
const BusinessEcosystem = lazy(() => import("./pages/BusinessEcosystem.tsx"));
const LiveHub = lazy(() => import("./pages/LiveHub.tsx"));
const LiveOverlay = lazy(() => import("./pages/LiveOverlay.tsx"));
const InstantWin = lazy(() => import("./pages/InstantWin.tsx"));
const Transparency = lazy(() => import("./pages/Transparency.tsx"));
const Prestacoes = lazy(() => import("./pages/Prestacoes.tsx"));
const PrestacoesCatalogo = lazy(() => import("./pages/PrestacoesCatalogo.tsx"));
const PrestacoesProduto = lazy(() => import("./pages/PrestacoesProduto.tsx"));
const DashboardPrestacoes = lazy(() => import("./pages/dashboard/DashboardPrestacoes.tsx"));
const DashboardLiveGames = lazy(() => import("./pages/dashboard/DashboardLiveGames.tsx"));
const DashboardLiveHistory = lazy(() => import("./pages/dashboard/DashboardLiveHistory.tsx"));
const DashboardLiveStats = lazy(() => import("./pages/dashboard/DashboardLiveStats.tsx"));
const CompanyPublicProfile = lazy(() => import("./pages/CompanyPublicProfile.tsx"));
const DashboardAmbassadors = lazy(() => import("./pages/dashboard/DashboardAmbassadors.tsx"));
const AmbassadorRedirect = lazy(() => import("./pages/AmbassadorRedirect.tsx"));
const LiveAmbassadorsRanking = lazy(() => import("./pages/LiveAmbassadorsRanking.tsx"));
const ScheduledLivePage = lazy(() => import("./pages/ScheduledLivePage.tsx"));
const DashboardScheduledLives = lazy(() => import("./pages/dashboard/DashboardScheduledLives.tsx"));
const LiveStudio = lazy(() => import("./pages/dashboard/LiveStudio.tsx"));
const OverlayLive = lazy(() => import("./pages/OverlayLive.tsx"));
const OverlayPro = lazy(() => import("./pages/OverlayPro.tsx"));
// 🎪 Jogos de Palco para empresas — roleta/quiz/comentários com controlo total (REA dos melhores do mundo)
const StageShow = lazy(() => import("./pages/StageShow.tsx"));
const GameStudioPage = lazy(() => import("./pages/GameStudioPage.tsx"));
const CompanyLiveManager = lazy(() => import("./pages/dashboard/CompanyLiveManager.tsx"));
const LivesAgora = lazy(() => import("./pages/LivesAgora.tsx"));
const Battles = lazy(() => import("./pages/Battles.tsx"));
const LiveParticipar = lazy(() => import("./pages/LiveParticipar.tsx"));
const TournamentsList = lazy(() => import("./pages/tournaments/TournamentsList.tsx"));
const TournamentDetail = lazy(() => import("./pages/tournaments/TournamentDetail.tsx"));
const CriarTorneio = lazy(() => import("./pages/tournaments/CriarTorneio.tsx")); // v86 E-SPORT
const DashboardTournaments = lazy(() => import("./pages/dashboard/DashboardTournaments.tsx"));
const DashboardLeagues = lazy(() => import("./pages/dashboard/DashboardLeagues.tsx"));
const DashboardBlog = lazy(() => import("./pages/dashboard/DashboardBlog.tsx"));
const LeaguesListPage = lazy(() => import("./pages/leagues/LeaguesListPage.tsx"));
const LeagueDetailPage = lazy(() => import("./pages/leagues/LeagueDetailPage.tsx"));
const EsportsHub = lazy(() => import("./pages/esports/EsportsHub.tsx"));
const ChampionshipDetailPage = lazy(() => import("./pages/esports/ChampionshipDetailPage.tsx"));
const TeamManagementPage = lazy(() => import("./pages/esports/TeamManagementPage.tsx"));
const DashboardEsports = lazy(() => import("./pages/dashboard/DashboardEsports.tsx"));
const DashboardEsportsAdvanced = lazy(() => import("./pages/dashboard/DashboardEsportsAdvanced.tsx"));
const SeasonsPage = lazy(() => import("./pages/esports/SeasonsPage.tsx"));
const BettingPage = lazy(() => import("./pages/esports/BettingPage.tsx"));
const DuelosPage = lazy(() => import("./pages/esports/DuelosPage.tsx"));
const LeaderboardPage = lazy(() => import("./pages/esports/LeaderboardPage.tsx"));
const TransfersPage = lazy(() => import("./pages/esports/TransfersPage.tsx"));
const AchievementsPage = lazy(() => import("./pages/esports/AchievementsPage.tsx"));
const TeamProfilePage = lazy(() => import("./pages/esports/TeamProfilePage.tsx"));
const MillionairePage = lazy(() => import("./pages/games/MillionairePage.tsx"));
const CompanyGamesHub = lazy(() => import("./pages/dashboard/CompanyGamesHub.tsx"));
const Wallet = lazy(() => import("./pages/Wallet.tsx"));
const RegionalManagerPanel = lazy(() => import("./pages/RegionalManagerPanel.tsx"));
const AlienacaoCatalogo = lazy(() => import("./pages/AlienacaoCatalogo.tsx"));
const AlienacaoDetalhe = lazy(() => import("./pages/AlienacaoDetalhe.tsx"));
const DashboardAlienacao = lazy(() => import("./pages/dashboard/DashboardAlienacao.tsx"));
const Leiloes = lazy(() => import("./pages/Leiloes.tsx"));
const LeilaoDetalhe = lazy(() => import("./pages/LeilaoDetalhe.tsx"));
const BracketsPage = lazy(() => import("./pages/esports/BracketsPage.tsx"));
const FantasyPage = lazy(() => import("./pages/esports/FantasyPage.tsx"));
const DesportoHub = lazy(() => import("./pages/desporto/DesportoHub.tsx"));
const FreeGamesHub = lazy(() => import("./pages/games-gratis/FreeGamesHub.tsx"));

const GlobalSearch = lazy(() => import("./components/search/GlobalSearch.tsx"));

const queryClient = new QueryClient();

const MinimalPageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

function PrizeWheelWrapper() {
  const { gameId } = useParams<{ gameId: string }>();
  // Import DEFAULT_WHEEL_PRIZES dynamically to avoid eager loading
  const [prizes, setPrizes] = useState<unknown[]>([]);
  useEffect(() => {
    import("./components/livegames/PrizeWheel.tsx").then((m) => setPrizes(m.DEFAULT_WHEEL_PRIZES));
  }, []);
  if (prizes.length === 0) return <MinimalPageLoader />;
  return (
    <Suspense fallback={<MinimalPageLoader />}>
      <PrizeWheel prizes={prizes as any[]} gameId={gameId} />
    </Suspense>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  const pageRef = useRef<HTMLDivElement>(null);
  useSwipeBack(pageRef);
  /* v26 Web excellence: cada rota abre NO TOPO (a SPA mantinha a posição de
     scroll anterior — clicar num link do rodapé abria a página seguinte a meio)
     e anuncia a nova página a leitores de ecrã via foco no alvo do skip-link.
     Só pathname: mudanças de query (filtros, ?game=) preservam o scroll. */
  const firstRouteRef = useRef(true);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    // Foco no conteúdo só em NAVEGAÇÕES (não no arranque): se focar no mount,
    // o 1º Tab do utilizador salta o skip-link e entra direto nas rotas.
    if (firstRouteRef.current) { firstRouteRef.current = false; return; }
    document.getElementById("conteudo-principal")?.focus({ preventScroll: true });
  }, [location.pathname]);
  return (
    <AnimatePresence mode="wait">
      <PageTransition key={location.pathname}>
        <Suspense fallback={<MinimalPageLoader />}>
          <ErrorBoundary>
          <Routes location={location}>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />
            <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
            {/* v62 (item 5): o arranque do OAuth gerido é só produção — em dev, fallback honesto em vez de 404 seco */}
            <Route path="/~oauth/initiate" element={<OAuthDevFallback />} />
            <Route path="/register" element={<Register />} />

            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/marketplace" element={<SorteiosLayout />}>            <Route index element={<Marketplace />} />          </Route>
            <Route path="/raffle/:slug" element={<RaffleDetail />} />
            <Route path="/raffle/:slug/live" element={<LiveDraw />} />
            <Route path="/install" element={<Install />} />
            <Route path="/referral" element={<Referral />} />
            <Route path="/community" element={<Community />} />
            <Route path="/termos" element={<Terms />} />
            <Route path="/privacidade" element={<Privacy />} />
            <Route path="/privacy" element={<Navigate to="/privacidade" replace />} />
            <Route path="/como-funciona" element={<HowItWorks />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/suporte" element={<Suporte />} />
            <Route path="/ia" element={<IaBateu />} />
            <Route path="/protecao" element={<Protecao />} />
            <Route path="/historico" element={<RaffleHistory />} />
            <Route path="/concursos" element={<SorteiosLayout />}>            <Route index element={<Contests />} />          </Route>
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogPostDetail />} />
            <Route path="/jogos" element={<JogosLayout />}>            <Route index element={<AllGames />} />          </Route>
            <Route path="/premios" element={<JogosLayout />}>            <Route index element={<Premios />} />          </Route>
            <Route path="/meus-premios" element={<Navigate to="/premios" replace />} />
            <Route path="/todos-jogos" element={<Navigate to="/jogos" replace />} />
            <Route path="/jogo/:id" element={<JogosLayout />}>            <Route index element={<GameDetail />} />          </Route>
            <Route path="/pontos" element={<EngagementLeaderboard />} />
            <Route path="/arena" element={<Arena />} />
            <Route path="/games/millionaire/:gameId" element={<MillionairePage />} />
            <Route path="/games/spin-wheel/:gameId" element={<PrizeWheelWrapper />} />
            <Route path="/instant-win" element={<SorteiosLayout />}>            <Route index element={<InstantWin />} />          </Route>
            <Route path="/concursos/:id" element={<ContestDetail />} />
            <Route path="/empresas" element={<BusinessDirectory />} />
            <Route path="/negocios" element={<BusinessEcosystem />} />
            <Route path="/empresa/:id" element={<BusinessProfile />} />
            <Route path="/empresa/:id/publico" element={<CompanyPublicProfile />} />
            <Route path="/life" element={<Navigate to="/lives?game=kart" replace />} />
            <Route path="/vida" element={<Navigate to="/lives?game=kart" replace />} />
            <Route path="/bateulife" element={<Navigate to="/lives?game=kart" replace />} />
            <Route path="/mmorpg" element={<Navigate to="/lives?game=kart" replace />} />
            <Route path="/world" element={<Navigate to="/lives?game=kart" replace />} />
            <Route path="/mundo" element={<Navigate to="/lives?game=kart" replace />} />
            <Route path="/jogos/mmorpg" element={<Navigate to="/lives?game=kart" replace />} />
            <Route path="/lives" element={<JogosLayout />}>            <Route index element={<LiveHub />} />          </Route>
            <Route path="/batalhas" element={<Battles />} />
            <Route path="/lives/overlay" element={<LiveOverlay />} />
            <Route path="/lives/overlay-pro" element={<OverlayPro />} />
            <Route path="/lives/:liveCode/ranking" element={<LiveAmbassadorsRanking />} />
            <Route path="/transparencia" element={<Transparency />} />
            <Route path="/prestacoes" element={<Prestacoes />} />
            <Route path="/prestacoes/catalogo" element={<PrestacoesCatalogo />} />
            <Route path="/prestacoes/:id" element={<PrestacoesProduto />} />
            <Route path="/alienacao" element={<AlienacaoCatalogo />} />
            <Route path="/alienacao/:id" element={<AlienacaoDetalhe />} />
            <Route path="/leiloes" element={<Leiloes />} />
            <Route path="/leiloes/:id" element={<LeilaoDetalhe />} />
            <Route path="/e/:businessId/:refCode" element={<AmbassadorRedirect />} />
            <Route path="/live-evento/:slug" element={<ScheduledLivePage />} />
            <Route path="/lives-agora" element={<LivesAgora />} />
            <Route path="/participar" element={<LiveParticipar />} />
            <Route path="/tournaments" element={<TournamentsList />} />
            <Route path="/tournaments/criar" element={<CriarTorneio />} /> {/* v86: ANTES de /:id — senão «criar» virava id */}
            <Route path="/tournaments/:id" element={<TournamentDetail />} />
            <Route path="/desporto" element={<DesportoHub />} />
            <Route path="/jogos-gratis" element={<FreeGamesHub />} />
            <Route path="/cidade" element={<Navigate to="/lives?game=kart" replace />} />
            <Route path="/ligas" element={<LeaguesListPage />} />
            <Route path="/ligas/:slug" element={<LeagueDetailPage />} />
            <Route path="/esports" element={<EsportsLayout />}>            <Route index element={<EsportsHub />} />            <Route path="seasons" element={<SeasonsPage />} />            <Route path="betting" element={<ProtectedRoute><BettingPage /></ProtectedRoute>} />            <Route path="duelos" element={<ProtectedRoute><DuelosPage /></ProtectedRoute>} />            <Route path="leaderboard" element={<LeaderboardPage />} />            <Route path="brackets" element={<BracketsPage />} />            <Route path="fantasy" element={<FantasyPage />} />            <Route path="transfers" element={<ProtectedRoute><TransfersPage /></ProtectedRoute>} />            <Route path="achievements" element={<ProtectedRoute><AchievementsPage /></ProtectedRoute>} />            <Route path="equipas" element={<ProtectedRoute><TeamManagementPage /></ProtectedRoute>} />            <Route path="team/:id" element={<TeamProfilePage />} />            <Route path=":slug" element={<ChampionshipDetailPage />} />          </Route>
            <Route
              path="/profile"
              element={
                <ProtectedRoute blockRoles={["business", "admin"]}>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-tickets"
              element={
                <ProtectedRoute>
                  <MyTickets />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-points"
              element={
                <ProtectedRoute>
                  <UserDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/wallet"
              element={
                <ProtectedRoute>
                  <Wallet />
                </ProtectedRoute>
              }
            />
            <Route
              path="/regional-panel"
              element={
                <ProtectedRoute requiredRole="regional_manager">
                  <RegionalManagerPanel />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute requiredRole="business">
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardOverview />} />
              <Route path="raffles" element={<DashboardRaffles />} />
              <Route path="raffles/create" element={<CreateRaffle />} />
              <Route path="raffles/:id/edit" element={<EditRaffle />} />
              <Route path="raffles/:id/social" element={<SocialRaffleManager />} />
              <Route path="analytics" element={<DashboardAnalytics />} />
              <Route path="social-analytics" element={<SocialAnalytics />} />
              <Route path="participants" element={<DashboardParticipants />} />
              <Route path="prizes" element={<DashboardPrizes />} />
              <Route path="notifications" element={<DashboardNotifications />} />
              <Route path="white-label" element={<WhiteLabelConfig />} />
              <Route path="contests" element={<DashboardContests />} />
              <Route path="prestacoes" element={<DashboardPrestacoes />} />
              <Route path="alienacao" element={<DashboardAlienacao />} />
              <Route path="live-games" element={<DashboardLiveGames />} />
              <Route path="spin-wheel-manager" element={<AdminSpinWheelManager />} />
              <Route path="millionaire-manager" element={<AdminMillionaireManager />} />
              <Route path="live-history" element={<DashboardLiveHistory />} />
              <Route path="live-stats" element={<DashboardLiveStats />} />
              <Route path="ambassadors" element={<DashboardAmbassadors />} />
              <Route path="scheduled-lives" element={<DashboardScheduledLives />} />
              <Route path="live-studio/:id" element={<LiveStudio />} />
              <Route path="live-manager" element={<CompanyLiveManager />} />
              <Route path="tournaments" element={<DashboardTournaments />} />
              <Route path="leagues" element={<DashboardLeagues />} />
              <Route path="games-hub" element={<CompanyGamesHub />} />
              <Route path="esports" element={<DashboardEsports />} />
              <Route path="esports-advanced" element={<DashboardEsportsAdvanced />} />
              <Route path="blog" element={<DashboardBlog />} />
              <Route path="settings" element={<DashboardSettings />} />
            </Route>
            <Route path="/overlay/live/:id" element={<OverlayLive />} />
            <Route path="/overlay/pro" element={<OverlayPro />} />
            <Route path="/palco" element={<StageShow />} />
            <Route path="/palco/:liveId" element={<StageShow />} />
            <Route path="/estudio-jogos" element={<GameStudioPage />} />
            <Route path="/estudio-jogos/:liveId" element={<GameStudioPage />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="raffles" element={<AdminRaffles />} />
              <Route path="revenue" element={<AdminRevenue />} />
              <Route path="payments" element={<AdminPayments />} />
              <Route path="audit" element={<AdminAuditLogs />} />
              <Route path="cron" element={<AdminCronJobs />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="games" element={<AdminGameManager />} />
              <Route path="contests" element={<AdminContests />} />
              <Route path="moderacao" element={<AdminModeracao />} />
              <Route path="co-founders" element={<AdminCoFounders />} />
              <Route path="ads" element={<AdminAds />} />
              <Route path="regional-revenue" element={<AdminRegionalRevenue />} />
              <Route path="regional-branding" element={<AdminRegionalBranding />} />
              <Route path="regional-dashboard" element={<AdminRegionalDashboard />} />
              <Route path="super-dashboard" element={<AdminSuperDashboard />} />
              <Route path="millionaire-manager" element={<AdminMillionaireManager />} />
              <Route path="spin-wheel-manager" element={<AdminSpinWheelManager />} />
              <Route path="plans" element={<AdminPlans />} />
              <Route path="regional-config" element={<RegionalCEODashboard />} />
              <Route path="regional-managers" element={<AdminRegionalManagers />} />
              <Route path="vouchers" element={<AdminVouchers />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
          </ErrorBoundary>
        </Suspense>
      </PageTransition>
    </AnimatePresence>
  );
}

const AppContent = () => {
  return (
    <TooltipProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppShell />
      </BrowserRouter>
    </TooltipProvider>
  );
};

class AppErrorBoundary extends Component<{children: ReactNode}, {hasError: boolean; error: Error | null}> {
  constructor(props: {children: ReactNode}) { super(props); this.state = {hasError: false, error: null}; }
  static getDerivedStateFromError(error: Error) { return {hasError: true, error}; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error('AppErrorBoundary:', error, info); }
  render() {
    if (this.state.hasError) {
      return (
      <div className="min-h-screen flex items-center justify-center p-6 overflow-hidden" style={{ background: "hsl(var(--background))" }}>
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className="text-center space-y-5 max-w-md relative z-10"
        >
          <motion.div
            className="text-7xl"
            animate={{ y: [0, -10, 0], rotate: [0, 5, -5, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          >
            ⚠️
          </motion.div>
          <h2 className="text-2xl font-display font-bold">Something went wrong</h2>
          <p className="text-muted-foreground text-sm">An unexpected error occurred. Try reloading the page.</p>
          <div className="flex gap-3 justify-center">
            <Button onClick={() => hardReset("try-again")} variant="outline" className="gap-2 rounded-full px-6">
              Try again
            </Button>
            <Button onClick={() => hardReset("reload-button")} className="gap-2 rounded-full px-6">
              Reload page
          </Button>
          </div>
        </motion.div>
      </div>
      );
    }
    return this.props.children;
  }
}

// Inside BrowserRouter — safe to use useLocation, useAuth, etc.
function AppShell() {
  const location = useLocation();
  const { loading: configLoading } = useRegionalContext();
  const { user, loading: authLoading } = useAuth();
  /* v26 Web Excellence: um só ecrã de loading por arranque. O Root já mostra
     o LoadingScreen da marca; aqui só se espera quando a config regional
     AINDA está a carregar (evita flash de conteúdo com região errada) — e com
     teto absoluto de 2s. Quando a config já chegou (cache), ZERO espera extra. */
  const [showLoading, setShowLoading] = useState(configLoading);
  const isOverlay = location.pathname.startsWith("/lives/overlay") || location.pathname.startsWith("/overlay/");
  /* Ferramentas de PALCO (jogos de palco + estúdio) — como overlays: arrancam
     logo (a empresa abre a meio de uma live real) e sem cromos globais. */
  const isStageTool = location.pathname.startsWith("/palco") || location.pathname.startsWith("/estudio-jogos");
  const isTool = isOverlay || isStageTool;
  const isMobile = useIsMobile();
  /* Home mobile tem design escuro próprio (exemplos) — barras globais acompanham */
  const isMobileHome = isMobile && location.pathname === "/";
  /* Áreas com barra própria (jogos, mercado, esports): a topbar global
     ficava POR BAIXO da nav da área e deixava um vão. A área assume o topo. */
  const areaComNavPropria = /^\/(jogos|premios|lives|marketplace|concursos|instant-win|leiloes)\/?$|^\/(jogo|esports)(\/|$)|^\/leiloes\/[^/]+\/?$/.test(location.pathname);
  /* v26 Web Excellence: prefetch de chunks de rota no hover/focus — navegação
     instantânea na web (o chunk descarrega ANTES do clique) */
  useEffect(() => { initRoutePrefetch(); }, []);

  // v86 E-SPORT: um ÚNICO ouvinte global de `bateu:partida` alimenta os
  // torneios/ligas do aparelho com resultados REAIS (idempotente no núcleo).
  useEffect(() => { ouvirPartidasEsport(); }, []);

  // v91 E-SPORT SEGUE A CONTA: o estado de e-sport (torneios/ligas) segue a
  // sessão — convidado lê/escreve o aparelho; conta vincula (absorção → pull →
  // push) pelo gestor singleton do esportStore (padrão v84 da progressão).
  useEffect(() => {
    if (authLoading) return; // auth ainda a resolver → nada (ZERO pedidos ao suspense)
    void trocarUsuarioEsport(user?.id ?? null);
  }, [user?.id, authLoading]);

  useEffect(() => {
    if (!configLoading) { setShowLoading(false); return; }
    // teto absoluto: mesmo com a config lenta, nunca prender a app > 2s
    const timer = setTimeout(() => setShowLoading(false), 1200);
    return () => clearTimeout(timer);
  }, [configLoading]);

  if (showLoading && !isTool) return <LoadingScreen />;

  return (
    <MobileNavProvider>
      {/* v26 a11y: atalho de teclado «saltar para o conteúdo» — 1º Tab em qualquer página */}
      {!isTool && (
        <a
          href="#conteudo-principal"
          className="fixed top-2 left-2 z-[10000] opacity-0 pointer-events-none rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-xl transition-opacity duration-200 focus:opacity-100 focus:pointer-events-auto"
          data-testid="skip-link"
        >Saltar para o conteúdo</a>
      )}
      <div className={isMobileHome ? "dark" : undefined}>
      {/* Toasts (orçamento/prémios) também no palco — ferramentas de palco
          comunicam por toast; decorações e cromos ficam só nas páginas normais */}
      {!isOverlay && <><Toaster /><Sonner /></>}
      {!isTool && <BackgroundDecorations />}
      {!isTool && <>
        {!authLoading && user && <PushNotificationBanner />}
        {!areaComNavPropria && <MobileTopBar />}
        <MobileMenuDrawer />
        <BottomTabBar />
        <NavLateral />
        <RecentPagesTracker />
      </>}
      </div>
      {/* v26 a11y: alvo do skip-link — recebe foco ao saltar via teclado */}
      <div id="conteudo-principal" tabIndex={-1} className="outline-none">
        <AnimatedRoutes />
      </div>
      {/* ⭐ Busca global ⌘K — jogos, leilões ao vivo, esports, sorteios e páginas */}
      <Suspense fallback={null}><GlobalSearch /></Suspense>
      {!isTool && <>
      {/* Assistente único (MascotBuddy): sem pop-ups automáticos — apenas
          celebrações de vitórias reais e chat ao toque do utilizador. */}
      <MascotBuddy />
      <RegionalPreviewBar />
      <WorldSwitcher /></>}
    </MobileNavProvider>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <HelmetProvider>
      <RegionalConfigProvider>
        <ThemeProvider>
          <DynamicThemeProvider>
            <LanguageProvider>
              <CurrencyProvider>
                <RegionalThemeProvider>
                  <CountryLanguageSync />
                  <PayPalProvider>
                    <AuthProvider>
                      <AppErrorBoundary>
                        <AppContent />
                      </AppErrorBoundary>
                    </AuthProvider>
                  </PayPalProvider>
                </RegionalThemeProvider>
              </CurrencyProvider>
            </LanguageProvider>
          </DynamicThemeProvider>
        </ThemeProvider>
      </RegionalConfigProvider>
    </HelmetProvider>
  </QueryClientProvider>
);

export default App;