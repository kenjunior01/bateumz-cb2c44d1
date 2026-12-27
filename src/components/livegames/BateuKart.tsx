// ============================================================
// BATEU KART: CIRCUITO DAS LENDAS — Interface (v65)
// ────────────────────────────────────────────────────────────
// Kart racer estilo Mario Kart com CORRIDAS LONGAS (3 pistas de
// 1,5-2 km × 3-5 voltas) e GARAGEM: moedas ganhas em corrida
// melhoram o CARRO (motor, turbo, pneus, blindagem) e as ARMAS.
//
// Menu: pista (desbloqueada por nível) + voltas + garagem.
// Corrida: HUD arcade — posição, volta, velocímetro, item, moedas,
// minimapa, contagem 3-2-1-JÁ, «sentido contrário», pausa,
// resultados com payout.
// HONESTO: corrida contra 11 pilotos IA — corridas ONLINE são o
// passo futuro declarado (nada finge multiplayer).
// Móvel: botões grandes (◀ ▶ · acelerar · derrapar · item).
// v95 «KART EM MOVIMENTO»: CENA DA CORRIDA no menu (pista+kart selecionados,
// dados REAIS) · ROLETA DO ITEM (anúncio cosmético, item REAL por baixo) ·
// resultados com CONFETE no pódio + payout CONTADO + selo de recorde ·
// HUD ≥lg maior (minimapa 176 · velocímetro · pílulas).
// v96 «KART EM GRANDE»: BANNER «ÚLTIMA VOLTA» + FLASH DE CHEGADA (gatilhos
// REAIS do core) · menu desktop em LINHA + AMBIENTE (linhas de velocidade).
// v97 «GARAGEM DE VITRINE»: BARRAS DE STATS REAIS na prévia (statsDe — a
// mesma fonte do motor; fração do teto declarado TETO_STATS) · garagem ≥lg
// em DUAS colunas · km/h REAL nos cartões de kart · recorde REAL por pista
// nos cartões · i18n do bloco garagem/stats fechado para as 6 línguas.
// ============================================================
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, CarFront, Check, ChevronUp, Coins, Flag, Gauge,
  Lock, Pause, Play, Timer, Trophy, Volume2, VolumeX, Wifi, Wrench, X, Zap,
} from "lucide-react";
import { MotorKart, type EstadoHudKart, type AvisosKart, type GanchosKart } from "@/game/kart/motor.ts";
import { pontosMaxDe } from "@/lib/gamesCatalog";
import {
  listarDesafios, lerEstado, progDe, metaAlvo, podeClamar, clamar, registarResultado, desafioPorId,
  type ResultadoKart,
} from "@/lib/desafios.ts";
import { RedeKart, type EstadoMpKart } from "@/game/kart/mp.ts";
import { supabase } from "@/integrations/supabase/client";
import { adaptadorSomKart, somGlobal, type MotorSom } from "@/game/som.ts";
import {
  IDS_KARTS, IDS_MELHORIAS, PISTAS, KARTS, custoMelhoria, kartDesbloqueado,
  nivelDeXp, pistaPorId, recompensaCorrida, statsDe, validarSaveKart,
  xpDoNivel, xpTotalAteNivel, NIVEL_TETO,
  type KartId, type MelhoriaId, type SaveKart, type DificuldadeKart, type StatsKart,
} from "@/game/kart/core.ts";
import { ArtePista, ArteKart } from "./KartArte.tsx";
import { useLanguage } from "@/contexts/LanguageContext";

interface Props {
  onScore?: (score: number) => void;
  onExit?: () => void;
}

interface InicioRede {
  meuId: number;
  pistaId: string;
  voltas: number;
  corredores: { id: number; nome: string; kart: string; cor: number; eJogador: boolean }[];
}

// ── Save do aparelho (honesto: o progresso é do dispositivo) ──
const LS_SAVE = "bateu_kart_save";
function lerSave(): SaveKart {
  try {
    const raw = localStorage.getItem(LS_SAVE);
    if (!raw) return validarSaveKart(null);
    return validarSaveKart(JSON.parse(raw));
  } catch { return validarSaveKart(null); }
}
function guardarSave(s: SaveKart): void {
  try { localStorage.setItem(LS_SAVE, JSON.stringify({ ...s, ts: Date.now() })); } catch { /* sem espaço — honesto */ }
}

const ehToque = typeof window !== "undefined" && ("ontouchstart" in window || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches));

declare global {
  interface Window { __kart?: GanchosKart; __som?: MotorSom }
}

interface Toast { id: number; texto: string; tipo: "item" | "golpe" | "info" | "turbo" }

const ICONES_ITEM: Record<string, string> = {
  cogumelo: "🍄", cogumelo3: "🍄×3", casca: "🟢", cascaAlvo: "🔴",
  oleo: "🛢️", missil: "🚀", raio: "⚡", escudo: "🛡️",
};

function melhoriasDe(s: SaveKart, kart: KartId): Partial<Record<MelhoriaId, number>> {
  const out: Partial<Record<MelhoriaId, number>> = {};
  for (const m of IDS_MELHORIAS) out[m] = s.melhorias[`${kart}.${m}`] ?? 0;
  return out;
}

const ORDEM = (p: number): string => `${p}º`;

// ── v95: cores do confete (só apresentação — o gatilho é REAL: posição ≤3 do core) ──
const CORES_CONFETE = ["#fcd34d", "#fb923c", "#38bdf8", "#34d399"];

// ── v95: contagem do payout (0 → valor REAL do core; prefers-reduced-motion salta a animação) ──
// O prefixo («+») vive DENTRO do span: um só flex item = innerText «+400»
// contíguo — o contrato da suíte v65 (/\+\d+/) mantém-se byte-a-byte.
function ContagemPayout({ valor, testeId, prefixo = "" }: { valor: number; testeId: string; prefixo?: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    try {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setN(valor); return; }
    } catch { /* sem matchMedia — mostra o valor real */ }
    setN(0);
    if (valor <= 0) return;
    let raf = 0;
    const t0 = performance.now();
    const passo = (t: number) => {
      const f = Math.min(1, (t - t0) / 1100);
      setN(Math.round(valor * (1 - Math.pow(1 - f, 3))));
      if (f < 1) raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [valor]);
  return <span data-testid={testeId} data-fim={n === valor ? "1" : "0"}>{prefixo}{n}</span>;
}

// ── v97 «GARAGEM DE VITRINE»: BARRAS DE STATS — os números vêm SEMPRE de
//    statsDe() (a MESMA função isomórfica que o motor usa na pista — nada
//    inventado); a LARGURA da barra é a fração do TETO ALCANÇÁVEL de cada
//    stat (o kart mais forte da casa com a melhoria a 5 — declarado abaixo,
//    aritmética do core: velMax = k.velMax + motor·1,3 · acel = k.acel +
//    pneus·0,35 · turboMult = 1,32 + turbo·0,03 · stunReducao clamp 0..0,6 ·
//    poderArma = k.armas + armas·0,15). O rótulo é o valor REAL, a barra é
//    honesta: fracao = valor / teto. Reduced-motion não releva aqui — barras
//    são estáticas (sem keyframes), a largura transita por transition-all.
const TETO_STATS = {
  vel: 41.5 + 5 * 1.3,      // Tanque + motor 5 → 48,0 u/s (mostrado ×4 km/h, como no HUD)
  acel: 16.5 + 5 * 0.35,    // Foguetinho + pneus 5 → 18,25
  turbo: 1.32 + 5 * 0.03,   // 1,47
  blind: 0.6,               // clamp do core
  armas: 0.5 + 5 * 0.15,    // Tanque + armas 5 → 1,25
} as const;

function BarrasStats({ stats, t }: { stats: StatsKart; t: (k: string) => string }) {
  const barras = [
    { id: "vel", valor: stats.velMax, teto: TETO_STATS.vel, rotulo: t("kart.stats.vel"), texto: `${Math.round(stats.velMax * 4)} km/h`, grad: "from-sky-400 to-cyan-300" },
    { id: "acel", valor: stats.acel, teto: TETO_STATS.acel, rotulo: t("kart.stats.acel"), texto: stats.acel.toFixed(1), grad: "from-emerald-400 to-lime-300" },
    { id: "turbo", valor: stats.turboMult, teto: TETO_STATS.turbo, rotulo: t("kart.stats.turbo"), texto: `×${stats.turboMult.toFixed(2)}`, grad: "from-orange-400 to-amber-300" },
    { id: "blind", valor: stats.stunReducao, teto: TETO_STATS.blind, rotulo: t("kart.stats.blind"), texto: `−${Math.round(stats.stunReducao * 100)}%`, grad: "from-violet-400 to-purple-300" },
    { id: "armas", valor: stats.poderArma, teto: TETO_STATS.armas, rotulo: t("kart.stats.armas"), texto: `+${Math.round(stats.poderArma * 100)}%`, grad: "from-rose-400 to-red-300" },
  ];
  return (
    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-x-6 gap-y-2" data-testid="kart-garagem-stats">
      {barras.map((b) => {
        const frac = Math.min(1, Math.max(0, b.valor / b.teto));
        return (
          <div key={b.id} data-testid={`kart-stat-${b.id}`} data-frac={frac.toFixed(3)}>
            <div className="flex items-baseline justify-between gap-2 text-[11px]">
              <span className="font-bold text-slate-300">{b.rotulo}</span>
              <span className="font-black text-white tabular-nums">{b.texto}</span>
            </div>
            <div className="mt-0.5 h-1.5 rounded-full bg-slate-800 overflow-hidden border border-white/5">
              <div className={`h-full rounded-full bg-gradient-to-r ${b.grad} transition-all duration-300`} style={{ width: `${Math.max(2, Math.round(frac * 100))}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── v86 FORMA DE JOGAR: preferências persistidas no aparelho ──
function lerDificuldade(): DificuldadeKart {
  try {
    const v = localStorage.getItem("bateu_kart_dif");
    if (v === "facil" || v === "normal" || v === "dificil") return v;
  } catch { /* sem storage — honesto */ }
  return "normal";
}
function lerBool(chave: string): boolean {
  try { return localStorage.getItem(chave) === "1"; } catch { return false; }
}
function guardarBool(chave: string, v: boolean): void {
  try { localStorage.setItem(chave, v ? "1" : "0"); } catch { /* sem storage — honesto */ }
}

// ═══════════════════════════════════════════════════════════════
export default function BateuKart({ onScore, onExit }: Props) {
  const { t } = useLanguage();
  const [fase, setFase] = useState<"menu" | "corrida">("menu");
  const [save, setSave] = useState<SaveKart>(() => lerSave());
  const [pistaSel, setPistaSel] = useState<string>(() => lerSave().kart === "cupim" ? "vulcao" : "praia");
  const [voltasSel, setVoltasSel] = useState<number>(4);
  // v68 BATALHA: modo do jogo (solo) — corrida clássica OU batalha de balões no Coliseu
  const [modoJogo, setModoJogo] = useState<"corrida" | "batalha">("corrida");
  const [garagemAberta, setGaragemAberta] = useState(false);
  const [kartSel, setKartSel] = useState<KartId>(() => lerSave().kart);
  const [hud, setHud] = useState<EstadoHudKart | null>(null);
  const [pausa, setPausa] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [corridaKey, setCorridaKey] = useState(0);
  // ── v66 ONLINE ──
  const [modoRede, setModoRede] = useState(false);            // corrida online EM CURSO
  const [redeEstado, setRedeEstado] = useState<EstadoMpKart | null>(null);
  const [lobbyInfo, setLobbyInfo] = useState<{ espera: number; presentes: number; teto: number } | null>(null);
  const [avisoRede, setAvisoRede] = useState<string | null>(null);
  const [nomePiloto] = useState(() => `Piloto-${Math.floor(1000 + Math.random() * 9000)}`);
  // ── v67 SOM ──
  const [mudo, setMudo] = useState(() => somGlobal().estaMudo());
  // ── v70 DESAFIOS DE EMPRESAS: tick para re-render + contadores da corrida EM CURSO ──
  const [desafioTick, setDesafioTick] = useState(0);
  const miniTurbosRef = useRef(0);
  // ── v69 GRÁFICOS: qualidade persistida no aparelho (alta = bloom/ACES/sombras/partículas) ──
  const [qualidade, setQualidade] = useState<"alta" | "leve">(() => {
    try {
      const v = localStorage.getItem("bateu_gfx");
      if (v === "leve" || v === "alta") return v;
    } catch { /* sem storage — honesto */ }
    return "alta";
  });
  // ── v86 FORMA DE JOGAR: dificuldade + assistência + auto-aceleração ──
  const [dificuldade, setDificuldade] = useState<DificuldadeKart>(() => lerDificuldade());
  const [assistencia, setAssistencia] = useState<boolean>(() => lerBool("bateu_kart_assist"));
  const [autoAcelerar, setAutoAcelerar] = useState<boolean>(() => lerBool("bateu_kart_auto"));
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const miniRef = useRef<HTMLCanvasElement | null>(null);
  const motorRef = useRef<MotorKart | null>(null);
  const redeRef = useRef<RedeKart | null>(null);
  const inicioRedeRef = useRef<InicioRede | null>(null);
  const motorIdRef = useRef(6);                               // MEU slot (solo = 6)
  const pistaRecRef = useRef<string>(pistaSel);               // pista da corrida EM CURSO (a rede decide)
  const fimRedeRef = useRef(false);                           // payout local injetado 1×
  const modoRedeRef = useRef(false);
  modoRedeRef.current = modoRede;
  const modoJogoRef = useRef<"corrida" | "batalha">("corrida");
  const rafMini = useRef(0);
  const toastSeq = useRef(1);
  const salvoRef = useRef(false);
  const pausaRef = useRef(false);
  pausaRef.current = pausa;
  // ── v95 ROLETA DO ITEM: anúncio COSMÉTICO de item novo (o item REAL chega já pelo core —
  //    o slot é utilizável durante a roleta; prefers-reduced-motion mostra o item de imediato) ──
  const roletaTimerRef = useRef<number | null>(null);
  const [roletaRodando, setRoletaRodando] = useState(false);
  const [roletaIcon, setRoletaIcon] = useState("");
  const pararRoleta = useCallback(() => {
    if (roletaTimerRef.current !== null) { window.clearInterval(roletaTimerRef.current); roletaTimerRef.current = null; }
    setRoletaRodando(false);
  }, []);
  const iniciarRoleta = useCallback(() => {
    try {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    } catch { /* sem matchMedia — o item real chega já */ }
    if (roletaTimerRef.current !== null) window.clearInterval(roletaTimerRef.current);
    const chaves = Object.keys(ICONES_ITEM);
    let passo = 0;
    setRoletaRodando(true);
    setRoletaIcon(ICONES_ITEM[chaves[0]] ?? "?");
    roletaTimerRef.current = window.setInterval(() => {
      passo++;
      if (passo >= 9) { pararRoleta(); return; } // ~0,8 s e assenta no item REAL (hud.item)
      setRoletaIcon(ICONES_ITEM[chaves[passo % chaves.length]] ?? "?");
    }, 90);
  }, [pararRoleta]);
  // ── v95 DESKTOP: minimapa MAIOR no ecrã grande (o desenho usa mini.width — escala sozinho) ──
  const [miniLado, setMiniLado] = useState(140);
  // ── v96 ÚLTIMA VOLTA + FLASH DE CHEGADA: os dois MOMENTOS da corrida, com gatilho REAL ──
  //    banner: aviso voltaNova === TOTAL de voltas (o core é quem manda) · flash: transição REAL
  //    corrida→fim no hud. Só em CORRIDAS (a batalha tem os seus avisos), o flash é decorativo
  //    (zero texto), prefers-reduced-motion respeitado, ZERO timers órfãos (contrato v95).
  const voltasTotalRef = useRef(4);                           // total REAL da corrida EM CURSO
  const bannerTimerRef = useRef<number | null>(null);
  const [bannerUltima, setBannerUltima] = useState(false);
  const flashTimerRef = useRef<number | null>(null);
  const [flashChegada, setFlashChegada] = useState(false);
  const faseAnteriorRef = useRef<string>("");
  const limparMomentos = useCallback(() => {
    if (bannerTimerRef.current !== null) { window.clearTimeout(bannerTimerRef.current); bannerTimerRef.current = null; }
    if (flashTimerRef.current !== null) { window.clearTimeout(flashTimerRef.current); flashTimerRef.current = null; }
    setBannerUltima(false);
    setFlashChegada(false);
  }, []);
  useEffect(() => () => limparMomentos(), [limparMomentos]);   // morrem com o componente
  const mostrarUltimaVolta = useCallback(() => {
    setBannerUltima(true);
    if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => { bannerTimerRef.current = null; setBannerUltima(false); }, 2100);
  }, []);

  const pushToast = useCallback((texto: string, tipo: Toast["tipo"]) => {
    const id = toastSeq.current++;
    setToasts((at) => [...at.slice(-3), { id, texto, tipo }]);
    window.setTimeout(() => setToasts((at) => at.filter((x) => x.id !== id)), 2400);
  }, []);

  const nivel = nivelDeXp(save.xp);

  // pausa do React → motor (congela a SIMULAÇÃO, não só o overlay)
  useEffect(() => {
    motorRef.current?.pausar(pausa);
  }, [pausa]);

  // ── v95: minimapa responde a lg em VIVO (176 no ecrã grande, 140 no telemóvel) ──
  useEffect(() => {
    try {
      const mq = window.matchMedia("(min-width: 1024px)");
      const aplicar = () => setMiniLado(mq.matches ? 176 : 140);
      aplicar();
      mq.addEventListener?.("change", aplicar);
      return () => mq.removeEventListener?.("change", aplicar);
    } catch { return undefined; }
  }, []);

  // ── v95: a roleta morre com o componente — ZERO timers órfãos ──
  useEffect(() => () => { if (roletaTimerRef.current !== null) window.clearInterval(roletaTimerRef.current); }, []);

  // ── v95: o item foi USADO a meio da roleta (hud.item → null) — o slot mostra o vazio REAL ──
  useEffect(() => {
    if (hud !== null && !hud.item && roletaRodando) {
      if (roletaTimerRef.current !== null) { window.clearInterval(roletaTimerRef.current); roletaTimerRef.current = null; }
      setRoletaRodando(false);
    }
  }, [hud, roletaRodando]);

  // ── v67 SOM: despertar no 1.º gesto (política de autoplay) + gancho honesto p/ testes ──
  useEffect(() => {
    const som = somGlobal();
    window.__som = som;
    const gesto = () => som.despertar();
    window.addEventListener("pointerdown", gesto);
    window.addEventListener("keydown", gesto);
    return () => {
      window.removeEventListener("pointerdown", gesto);
      window.removeEventListener("keydown", gesto);
      som.musica(null);
      som.pararLoops();
      window.__som = undefined;
    };
  }, []);

  // ── v69: música segue a fase E A PISTA (tema único por mundo; batalha tem tema próprio) ──
  const temaMusica = modoJogo === "batalha" ? "batalha" as const
    : pistaPorId(pistaSel)?.tema === "praia" ? "praia" as const
    : pistaPorId(pistaSel)?.tema === "deserto" ? "deserto" as const
    : pistaPorId(pistaSel)?.tema === "vulcao" ? "vulcao" as const
    : "corrida" as const;
  useEffect(() => {
    somGlobal().musica(fase === "corrida" ? temaMusica : "menu");
  }, [fase, temaMusica]);

  // ── v69: alternar qualidade gráfica (persistido; aplica na PRÓXIMA corrida) ──
  const alternarGraficos = useCallback(() => {
    setQualidade((q) => {
      const novo = q === "alta" ? "leve" : "alta";
      try { localStorage.setItem("bateu_gfx", novo); } catch { /* sem storage — honesto */ }
      somGlobal().tocar("ui");
      return novo;
    });
  }, []);

  const alternarSom = useCallback(() => {
    const som = somGlobal();
    som.despertar();
    som.definirMudo(!som.estaMudo());
    setMudo(som.estaMudo());
    som.tocar("ui");
  }, []);

  // ── v66: cliente da sala de corridas (uma instância por componente) ──
  useEffect(() => {
    const rede = new RedeKart();
    redeRef.current = rede;
    rede.definirEscutas({
      aoEstado: (e) => {
        setRedeEstado({ ...e });
        if (e.estado === "solo") setAvisoRede(t("kart.mp.semServidor"));
      },
      aoLobby: (info) => setLobbyInfo({ ...info }),
      aoInicio: (info) => {
        inicioRedeRef.current = info;
        motorIdRef.current = info.meuId;
        pistaRecRef.current = info.pistaId;
        fimRedeRef.current = false;
        setModoRede(true);
        setAvisoRede(null);
        setHud(null);
        setPausa(false);
        setCorridaKey((k) => k + 1);
        setFase("corrida");
      },
      aoSnap: (s) => motorRef.current?.aplicarSnap(s),
      aoFim: () => { /* a fase fim chega pela própria snapshot — nada aqui */ },
      aoSaiuCorredor: (id, nome) => {
        if (motorRef.current && id !== motorRef.current.idMeu()) pushToast(t("kart.mp.saiuCorredor", { nome }), "info");
      },
      aoCorrigido: (motivo) => {
        if (motivo === "autenticacao-necessaria") {
          setAvisoRede("A sessão não foi aceite pelo servidor. Inicia sessão novamente ou tenta mais tarde. O modo solo continua disponível.");
          return;
        }
        if (motivo === "sala-cheia-espera") pushToast(t("kart.mp.espectando"), "info");
        else pushToast(t("kart.mp.corrigido", { motivo }), "golpe");
      },
    });
    return () => { rede.fechar(); redeRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── ciclo de vida da corrida ──────────────────────────────────
  useEffect(() => {
    if (fase !== "corrida" || !canvasRef.current) return;
    salvoRef.current = false;
    const inicioRede = modoRedeRef.current ? inicioRedeRef.current : null;
    const pistaId = inicioRede ? inicioRede.pistaId : pistaSel;
    pistaRecRef.current = pistaId;
    const def = pistaPorId(pistaId);
    if (!def) return;
    const leve = new URLSearchParams(window.location.search).has("kart-leve") || qualidade === "leve";
    const recordeAnterior = lerSave().recordes[pistaId] ?? Infinity;
    voltasTotalRef.current = inicioRede ? inicioRede.voltas : voltasSel; // v96: total REAL desta corrida

    const motor = new MotorKart({
      canvas: canvasRef.current,
      pistaId,
      voltas: inicioRede ? inicioRede.voltas : voltasSel,
      kartJogador: kartSel,
      melhorias: melhoriasDe(lerSave(), kartSel),
      nomeJogador: inicioRede ? nomePiloto : "Tu",
      recordeAnterior,
      leve,
      dificuldade,                       // v86 forma de jogar
      assistencia,                       // v86 smart steering
      autoAcelerar,                      // v86 acelerador preso
      som: adaptadorSomKart(somGlobal()), // v67
      batalha: modoJogoRef.current === "batalha", // v68
      aoHud: (e) => {
        // v96: FLASH DE CHEGADA — a transição REAL corrida→fim (só corridas; decorativo; o
        // prefers-reduced-motion salta-o — é decoração, sem informação).
        if (faseAnteriorRef.current === "corrida" && e.fase === "fim" && modoJogoRef.current !== "batalha") {
          try {
            if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
              if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
              setFlashChegada(true);
              flashTimerRef.current = window.setTimeout(() => { flashTimerRef.current = null; setFlashChegada(false); }, 700);
            }
          } catch { /* sem matchMedia — sem flash */ }
        }
        faseAnteriorRef.current = e.fase;
        // v66 ONLINE: o payout é DO APARELHO — calculado localmente 1× quando a sala fecha
        if (e.fase === "fim" && !e.payout && modoRedeRef.current && !fimRedeRef.current) {
          fimRedeRef.current = true;
          const meuTempo = e.resultados.find((r) => r.id === motorIdRef.current)?.tempo ?? 0;
          const rec = recompensaCorrida(e.posicao, e.moedas, e.voltas);
          const recorde = meuTempo > 0 && meuTempo < recordeAnterior;
          setHud({ ...e, payout: { moedas: rec.moedas, xp: rec.xp, recorde } });
          return;
        }
        setHud(e);
      },
      aoAviso: (a: AvisosKart) => {
        if (a.itemNovo) { pushToast(`${ICONES_ITEM[a.itemNovo] ?? ""} ${t(`kart.item.${a.itemNovo}`)}`, "item"); iniciarRoleta(); } // v95: anúncio com roleta
        if (a.golpeRecebido) pushToast(t("kart.golpeRecebido", { item: a.golpeRecebido === "raio" ? "⚡" : t(`kart.item.${a.golpeRecebido}`) }), "golpe");
        if (a.voltaNova && modoJogoRef.current !== "batalha") {
          if (a.voltaNova === voltasTotalRef.current && voltasTotalRef.current >= 2) {
            mostrarUltimaVolta(); // v96: a ÚLTIMA VOLTA tem BANNER — o toast fica para as voltas normais
          } else {
            pushToast(t("kart.voltaNova", { n: String(a.voltaNova) }), "info");
          }
        }
        if (a.derivaTurbo) {
          pushToast(a.derivaTurbo === 2 ? t("kart.turboLaranja") : t("kart.turboAzul"), "turbo");
          if (a.derivaTurbo === 2) miniTurbosRef.current++; // v70: contador honesto para desafios
        }
        if (a.rampa) pushToast(t("kart.rampa"), "turbo");
        // v68 BATALHA
        if (a.balaoPerdido) pushToast(t("batalha.balaoPerdido"), "golpe");
        if (a.eliminadoEu) pushToast(t("batalha.eliminadoEu"), "golpe");
        if (a.eliminadoOutro) {
          pushToast(a.eliminadoOutro.por
            ? t("batalha.eliminadoPor", { v: a.eliminadoOutro.nome, p: a.eliminadoOutro.por })
            : t("batalha.eliminadoSem", { v: a.eliminadoOutro.nome }), "info");
        }
      },
      // v66 ONLINE: o uso de item vai por MENSAGEM própria (o servidor é quem usa)
      ...(inicioRede ? {
        idJogador: inicioRede.meuId,
        corredoresRede: inicioRede.corredores as never,
        aoPulsarItemRede: () => redeRef.current?.mandarUso(),
      } : {}),
    });
    motorRef.current = motor;
    if (inicioRede) redeRef.current?.definirFonteEntrada(() => motor.obterEntrada());
    window.__kart = motor.ganchos();

    // minimapa no próprio rAF
    const desenharMini = () => {
      const mini = miniRef.current;
      if (mini && motorRef.current && !motorRef.current.estaDestruido()) {
        const ctx = mini.getContext("2d");
        if (ctx) motorRef.current.desenharMinimapa(ctx, mini.width);
      }
      rafMini.current = requestAnimationFrame(desenharMini);
    };
    rafMini.current = requestAnimationFrame(desenharMini);

    // Esc = pausa
    const aoTecla = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setPausa((v) => !v);
    };
    window.addEventListener("keydown", aoTecla);

    return () => {
      window.removeEventListener("keydown", aoTecla);
      cancelAnimationFrame(rafMini.current);
      limparMomentos(); // v96: ZERO estados/timers de momentos entre corridas
      if (inicioRede) redeRef.current?.definirFonteEntrada(null);
      motorRef.current?.destruir();
      motorRef.current = null;
      window.__kart = undefined;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, corridaKey]);

  // ── fim de corrida: payout + recordes UMA vez ─────────────────
  useEffect(() => {
    if (fase !== "corrida" || !hud || hud.fase !== "fim" || !hud.payout || salvoRef.current) return;
    salvoRef.current = true;
    setSave((atual) => {
      const s = validarSaveKart(atual);
      const tempoFim = hud.resultados.find((r) => r.id === motorIdRef.current)?.tempo ?? 0;
      const pistaId = pistaRecRef.current;
      const novo: SaveKart = {
        ...s,
        moedas: s.moedas + hud.payout!.moedas,
        xp: s.xp + hud.payout!.xp,
        corridas: s.corridas + 1,
        vitorias: s.vitorias + (hud.posicao === 1 ? 1 : 0),
        recordes: tempoFim > 0 ? { ...s.recordes, [pistaId]: Math.min(s.recordes[pistaId] ?? Infinity, tempoFim) } : s.recordes,
        ts: Date.now(),
      };
      guardarSave(novo);
      return novo;
    });
    if (onScore) onScore(hud.payout.moedas);
    // v69: PÓDIO — fanfarra triunfal para 1.º/2.º/3.º (corrida E batalha)
    if (hud.posicao <= 3) somGlobal().tocar("podio");
    // ── v70 DESAFIOS DE EMPRESAS: alimenta TODOS os desafios com o resultado real ──
    const res: ResultadoKart = {
      modo: modoRedeRef.current ? "online" : modoJogoRef.current,
      pista: pistaRecRef.current,
      posicao: hud.posicao,
      total: hud.total,
      moedas: hud.moedas,
      caixas: motorRef.current?.ganchos().graficos().caixasAbertas ?? 0,
      miniTurbos: miniTurbosRef.current,
      baloes: hud.batalha?.golpes ?? 0,
      venceu: hud.posicao === 1,
    };
    miniTurbosRef.current = 0;
    const concluidos = registarResultado(res);
    for (const id of concluidos) {
      const d = desafioPorId(id);
      if (d) pushToast(`🏆 ${d.empresa.nome}: ${d.titulo} — ${t("desafios.concluido")}`, "item");
      somGlobal().tocar("recorde");
    }
    setDesafioTick((k) => k + 1);
    // ── v78 PROGRESSÃO: a partida alimenta o ciclo de RETENÇÃO (Pontos →
    //    Nível → Missões) — pontos pela posição com o TETO do catálogo (120).
    //    O painel é o DONO da store; o jogo só anuncia no bus do window.
    //    v86 E-SPORT: o bus leva a MINHA posição E o CAMPO COMPLETO (nomes
    //    + posições reais dos 12 pilotos) — torneios/ligas alimentam-se
    //    de resultados VERDADEIROS, nunca inventados.
    try {
      const teto = pontosMaxDe("kart");
      const pontos = Math.max(10, Math.min(teto, teto - (hud.posicao - 1) * 10));
      const campo = hud.resultados.map((r) => ({
        id: r.id === motorIdRef.current ? "eu" : r.nome,
        nome: r.nome,
        posicao: r.posicao,
      }));
      window.dispatchEvent(new CustomEvent("bateu:partida", { detail: { jogoId: "kart", vitoria: hud.posicao === 1, pontos, posicao: hud.posicao, total: hud.total, campo } }));
    } catch { /* bus indisponível — a partida continua a valer no kart */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hud?.fase, fase]);

  const sair = useCallback(() => {
    setFase("menu");
    setHud(null);
    setPausa(false);
    setGaragemAberta(false);
    setModoRede(false);
    if (onExit) onExit();
  }, [onExit]);

  const correrOutraVez = useCallback(() => {
    setHud(null);
    setPausa(false);
    // v66 ONLINE: o fim devolve ao MENU — a sala manda a próxima corrida sozinha
    if (modoRedeRef.current) { setFase("menu"); return; }
    setCorridaKey((k) => k + 1);
  }, []);

  // ── v66 ONLINE: entrar/sair da sala ──
  const entrarRede = useCallback(async () => {
    setAvisoRede(null);
    try {
      const { data, error } = await supabase.auth.getSession();
      const session = data.session;
      if (error || !session?.access_token || session.user.is_anonymous !== false) {
        setAvisoRede("Inicia sessão numa conta registada para jogar online. O modo solo continua disponível.");
        return;
      }
      redeRef.current?.ligar(RedeKart.urlPadrao(), {
        nome: nomePiloto,
        kart: kartSel,
        melhorias: melhoriasDe(lerSave(), kartSel),
        accessToken: session.access_token,
      });
    } catch {
      setAvisoRede("Não foi possível verificar a sessão. Tenta novamente. O modo solo continua disponível.");
    }
  }, [kartSel, nomePiloto]);

  const sairRede = useCallback(() => {
    redeRef.current?.fechar();
    setRedeEstado(null);
    setLobbyInfo(null);
    setAvisoRede(null);
  }, []);

  const comprarMelhoria = useCallback((mel: MelhoriaId) => {
    setSave((atual) => {
      const s = validarSaveKart(atual);
      const chave = `${kartSel}.${mel}`;
      const nv = s.melhorias[chave] ?? 0;
      const custo = custoMelhoria(nv);
      if (custo === 0 || s.moedas < custo) return s;
      const novo = { ...s, moedas: s.moedas - custo, melhorias: { ...s.melhorias, [chave]: nv + 1 } };
      guardarSave(novo);
      return novo;
    });
  }, [kartSel]);

  const escolherKart = useCallback((id: KartId) => {
    setSave((atual) => {
      const s = validarSaveKart(atual);
      const nivelAgora = nivelDeXp(s.xp);
      const est = kartDesbloqueado(id, s.possuidos, nivelAgora, s.moedas);
      if (!est.sim) return s;
      if (!s.possuidos.includes(id)) {
        const novo: SaveKart = { ...s, possuidos: [...s.possuidos, id], moedas: s.moedas - KARTS[id].custoMoedas, kart: id };
        guardarSave(novo);
        setKartSel(id);
        return novo;
      }
      const novo = { ...s, kart: id };
      guardarSave(novo);
      setKartSel(id);
      return novo;
    });
  }, []);

  // ═══════════════════════ MENU ═══════════════════════
  if (fase === "menu") {
    const stats = statsDe(kartSel, melhoriasDe(save, kartSel));
    return (
      <div className="fixed inset-0 z-[80] bg-gradient-to-b from-[#07111f] via-[#12263d] to-[#1a0f18] overflow-y-auto" data-testid="kart-menu">
        {/* v96: AMBIENTE do menu — linhas de velocidade + auroras (CSS puro, decorativo,
            aria-hidden + pointer-events-none; prefers-reduced-motion desliga TUDO no CSS) */}
        <span aria-hidden="true" data-kart-ambiente="1" className="pointer-events-none absolute inset-0 overflow-hidden">
          <span className="kart-ambiente-linhas absolute inset-0" />
          <span className="kart-ambiente-aurora kart-ambiente-aurora-a absolute -top-40 -left-40" />
          <span className="kart-ambiente-aurora kart-ambiente-aurora-b absolute -bottom-48 -right-32" />
        </span>
        <div className="relative min-h-full flex flex-col items-center justify-center px-4 py-8">
          <button onClick={sair} className="self-start flex items-center gap-2 text-slate-300 hover:text-white mb-3" data-testid="kart-menu-voltar">
            <X className="w-5 h-5" /> {t("kart.sair")}
          </button>
          {/* v96 DESKTOP: cabeçalho em LINHA ≥lg — título à esquerda, progressão à direita
              (a dobra a 1600×900 mostra o cabeçalho + cena + pistas; no telemóvel é a
              coluna centrada de sempre — ZERO mudança visual) */}
          <div className="w-full max-w-6xl lg:flex lg:items-center lg:justify-between lg:gap-10">
            <div className="flex flex-col items-center lg:items-start lg:max-w-xl">
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-center lg:text-left bg-gradient-to-r from-amber-200 via-orange-300 to-rose-300 bg-clip-text text-transparent drop-shadow-[0_8px_24px_rgba(249,115,22,0.35)]">
                {t("kart.titulo")}
              </h1>
              <p className="mt-3 max-w-2xl text-center lg:text-left text-slate-300 text-sm sm:text-base">{t("kart.menu.sub")}</p>
              <p className="mt-1 text-center lg:text-left text-[11px] text-slate-400" data-testid="kart-menu-nota">{t("kart.menu.nota")}</p>
              <p className="mt-1 text-center lg:text-left text-[11px] text-emerald-300/90" data-testid="kart-menu-ia">{t("kart.menu.ia")}</p>

              {/* v67 SOM + v69 GFX: botões honestos — o estado vive no aparelho */}
              <div className="mt-2 flex justify-center lg:justify-start gap-2">
            <button onClick={alternarSom} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/10" data-testid="kart-som">
              {mudo ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-emerald-300" />}
              {t(mudo ? "som.ligar" : "som.desligar")}
            </button>
            <button onClick={alternarGraficos} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/10" data-testid="kart-gfx" title={t("gfx.nota")}>
              <Gauge className={`w-4 h-4 ${qualidade === "alta" ? "text-amber-300" : "text-slate-400"}`} />
              {qualidade === "alta" ? t("gfx.alta") : t("gfx.leve")}
            </button>
          </div>
            </div>{/* v96: fecha a coluna do TÍTULO */}

            {/* v96: coluna da PROGRESSÃO (no ≥lg vive à direita do título) */}
            <div className="w-full max-w-xl mt-4 lg:mt-0 lg:w-[420px] lg:shrink-0 flex flex-col gap-2">
            {/* progressão */}
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-200 rounded-2xl border border-white/10 bg-white/5 px-5 py-3" data-testid="kart-save-info">
            <span className="inline-flex items-center gap-1"><ChevronUp className="w-3.5 h-3.5 text-amber-300" /> {t("kart.nivel")} <b className="text-amber-200">{nivel}</b></span>
            <span className="inline-flex items-center gap-1"><Coins className="w-3.5 h-3.5 text-yellow-300" /> <b className="text-yellow-200">{save.moedas}</b> {t("kart.moedas")}</span>
            <span className="inline-flex items-center gap-1"><Trophy className="w-3.5 h-3.5 text-rose-300" /> {save.vitorias} {t("kart.vitorias")}</span>
            <span className="inline-flex items-center gap-1"><Flag className="w-3.5 h-3.5 text-sky-300" /> {save.corridas} {t("kart.corridas")}</span>
            {save.recordes[pistaSel] && (
              <span className="inline-flex items-center gap-1"><Timer className="w-3.5 h-3.5 text-emerald-300" /> {t("kart.recorde")} {Math.floor(save.recordes[pistaSel] / 60)}:{String(Math.floor(save.recordes[pistaSel] % 60)).padStart(2, "0")}</span>
            )}
          </div>

          {/* v94: XP REAL até ao próximo nível (dados do save — nada inventado) */}
          <div className="w-full" data-testid="kart-xp-barra">
            <div className="h-2 rounded-full bg-slate-800 overflow-hidden border border-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-red-500 transition-all"
                style={{ width: `${nivel >= NIVEL_TETO ? 100 : Math.min(100, Math.max(3, Math.round(((save.xp - xpTotalAteNivel(nivel)) / xpDoNivel(nivel)) * 100)))}%` }}
              />
            </div>
            <p className="mt-1 text-[10px] text-center text-slate-400">
              {nivel >= NIVEL_TETO
                ? t("kart.xp.max")
                : t("kart.xp.falta", { n: String(xpDoNivel(nivel) - (save.xp - xpTotalAteNivel(nivel))), y: String(nivel + 1) })}
            </p>
          </div>
            </div>
          </div>

          {/* v95: CENA DA CORRIDA — a pista selecionada com o TEU kart em cima (dados REAIS da seleção:
              nome do registo PISTAS, voltas escolhidas, dificuldade da forma de jogar) · v96: no ≥lg
              a cena fica MAIOR (h-40, kart maior) — o trailer da corrida no ecrã grande */}
          <div className="mt-5 w-full max-w-4xl lg:max-w-6xl rounded-[1.75rem] border border-amber-300/25 overflow-hidden relative shadow-[0_20px_60px_rgba(0,0,0,0.35)]" data-testid="kart-cena">
            <span className="block"><ArtePista pistaId={pistaSel} className="block w-full h-36 lg:h-52" /></span>
            <span className="absolute bottom-2 right-4 w-32 h-16 lg:w-52 lg:h-28 drop-shadow-lg" data-testid="kart-cena-kart">
              <ArteKart kartId={kartSel} className="w-full h-full" />
            </span>
            <span className="absolute top-2 left-3 flex flex-wrap gap-1.5 items-center">
              <span className="rounded-lg bg-slate-950/75 border border-white/15 px-2 py-0.5 text-[11px] font-black text-white" data-testid="kart-cena-pista">{PISTAS.find((p) => p.id === pistaSel)?.nome ?? pistaSel}</span>
              <span className="rounded-lg bg-slate-950/75 border border-white/15 px-2 py-0.5 text-[11px] font-bold text-orange-200">{voltasSel} {t("kart.voltas")}</span>
              <span className="rounded-lg bg-slate-950/75 border border-white/15 px-2 py-0.5 text-[11px] font-bold text-emerald-200">{t(`kart.dif.${dificuldade}`)}</span>
            </span>
            <span className="absolute top-2 right-3 rounded-lg bg-slate-950/75 border border-white/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-amber-300" data-testid="kart-cena-titulo">{t("kart.cena.titulo")}</span>
          </div>

          {/* v74 DESKTOP: menu em DUAS colunas ≥lg — à esquerda pistas+garagem+arrancar,
              à direita online+desafios; no telemóvel é a coluna única de sempre */}
          <div className="mt-7 w-full max-w-6xl lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-6 lg:items-start">
          <div className="flex flex-col items-center">

          {/* pistas */}
          <h2 className="mt-0 text-lg font-bold text-orange-200">{t("kart.pistas")}</h2>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-4xl">
            {PISTAS.map((p) => {
              const bloqueada = nivel < p.nivelNecessario;
              const sel = pistaSel === p.id;
              return (
                <button
                  key={p.id}
                  disabled={bloqueada}
                  onClick={() => { setPistaSel(p.id); setVoltasSel(p.voltasSugeridas); }}
                  className={`text-left rounded-2xl border-2 p-4 transition-all ${sel ? "border-orange-400 bg-orange-400/10 scale-[1.02]" : "border-white/10 bg-white/5"} ${bloqueada ? "opacity-45 cursor-not-allowed" : "hover:border-white/30"}`}
                  data-testid={`kart-pista-${p.id}`}
                >
                  {/* v94/v97: ARTE REAL da pista (cores do registo PISTAS — a mesma fonte do motor) · v97: arte MAIOR ≥lg */}
                  <span className="block mb-2.5 rounded-xl overflow-hidden border border-white/10">
                    <ArtePista pistaId={p.id} className="block w-full h-20 lg:h-28" />
                  </span>
                  <div className="flex items-center justify-between">
                    <div className="font-black text-white">{p.nome}</div>
                    {bloqueada ? <Lock className="w-4 h-4 text-slate-400" /> : sel ? <Check className="w-4 h-4 text-orange-300" /> : null}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-300">{t(`kart.pista.desc.${p.id}`)}</div>
                  {/* v97: RECORDE REAL da pista (save.recordes — o mesmo registo que o HUD grava) no cartão */}
                  <div className="mt-2 flex items-center justify-between gap-2 min-w-0">
                    <span className="text-[10px] text-slate-400">
                      {bloqueada ? t("kart.pista.bloqueada", { n: String(p.nivelNecessario) }) : `${p.voltasSugeridas} ${t("kart.voltas.suger")}`}
                    </span>
                    {save.recordes[p.id] !== undefined && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 border border-emerald-300/30 px-1.5 py-0.5 text-[10px] font-black text-emerald-300 shrink-0" data-testid={`kart-pista-recorde-${p.id}`}>
                        <Timer className="w-3 h-3" /> {Math.floor(save.recordes[p.id] / 60)}:{String(Math.floor(save.recordes[p.id] % 60)).padStart(2, "0")}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* voltas */}
          <div className="mt-5 flex items-center gap-2">
            <span className="text-xs text-slate-300">{t("kart.voltas")}:</span>
            {[3, 4, 5].map((v) => (
              <button
                key={v}
                onClick={() => setVoltasSel(v)}
                className={`w-12 py-2 rounded-xl font-bold text-sm ${voltasSel === v ? "bg-orange-500 text-white" : "bg-white/10 text-slate-200 hover:bg-white/20"}`}
                data-testid={`kart-volta-${v}`}
              >
                {v}
              </button>
            ))}
          </div>

          {/* v86 FORMA DE JOGAR: dificuldade + assistências (persistidas no aparelho) */}
          <div className="mt-5 w-full max-w-xl rounded-2xl border border-white/10 bg-white/5 p-3" data-testid="kart-forma">
            <div className="text-[11px] font-black uppercase tracking-wide text-orange-200">{t("kart.forma.titulo")}</div>
            <div className="mt-2 flex items-center gap-1.5">
              {(["facil", "normal", "dificil"] as DificuldadeKart[]).map((d) => (
                <button
                  key={d}
                  onClick={() => { setDificuldade(d); try { localStorage.setItem("bateu_kart_dif", d); } catch { /* honesto */ } somGlobal().tocar("ui"); }}
                  className={`flex-1 py-2 rounded-xl font-bold text-xs ${dificuldade === d ? "bg-orange-500 text-white" : "bg-white/10 text-slate-200 hover:bg-white/20"}`}
                  data-testid={`kart-dif-${d}`}
                >
                  {t(`kart.dif.${d}`)}
                </button>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              <button
                onClick={() => { setAssistencia((v) => { const n = !v; guardarBool("bateu_kart_assist", n); return n; }); somGlobal().tocar("ui"); }}
                className={`flex-1 py-2 rounded-xl font-bold text-xs border ${assistencia ? "bg-emerald-600/80 border-emerald-300/60 text-white" : "bg-white/10 border-white/10 text-slate-200 hover:bg-white/20"}`}
                data-testid="kart-assist"
              >
                {assistencia ? "✓ " : ""}{t("kart.assist")}
              </button>
              <button
                onClick={() => { setAutoAcelerar((v) => { const n = !v; guardarBool("bateu_kart_auto", n); return n; }); somGlobal().tocar("ui"); }}
                className={`flex-1 py-2 rounded-xl font-bold text-xs border ${autoAcelerar ? "bg-emerald-600/80 border-emerald-300/60 text-white" : "bg-white/10 border-white/10 text-slate-200 hover:bg-white/20"}`}
                data-testid="kart-auto"
              >
                {autoAcelerar ? "✓ " : ""}{t("kart.auto")}
              </button>
            </div>
            <p className="mt-1.5 text-[10px] text-slate-400">{t("kart.forma.nota")}</p>
          </div>

          {/* carro atual + garagem */}
          <button
            onClick={() => setGaragemAberta(true)}
            className="mt-6 w-full max-w-xl rounded-2xl border-2 border-amber-500/60 bg-amber-500/10 p-4 hover:bg-amber-500/20 transition-colors"
            data-testid="kart-garagem"
          >
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl grid place-items-center" style={{ background: KARTS[kartSel].cor }}>
                <CarFront className="w-5 h-5 text-white" />
              </span>
              <div className="text-left flex-1">
                <div className="font-black text-white flex items-center gap-2"><Wrench className="w-4 h-4 text-amber-300" /> {t("kart.garagem")}: {KARTS[kartSel].nome}</div>
                <div className="text-[11px] text-slate-300">{t("kart.stats.vel")} {Math.round(stats.velMax * 4)} km/h · {t("kart.stats.turbo")} ×{stats.turboMult.toFixed(2)} · {t("kart.stats.pneus")} {stats.virada.toFixed(2)} · {t("kart.stats.blind")} −{Math.round(stats.stunReducao * 100)}% · {t("kart.stats.armas")} +{Math.round(stats.poderArma * 100)}%</div>
              </div>
            </div>
          </button>

          {/* correr — v68: CORRIDA clássica OU BATALHA de balões */}
          <button
            onClick={() => { modoJogoRef.current = "corrida"; setModoJogo("corrida"); setCorridaKey((k) => k + 1); setFase("corrida"); }}
            className="mt-6 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-red-600 px-12 py-4 font-black text-xl text-white shadow-[0_12px_32px_rgba(249,115,22,0.45)] hover:brightness-110 active:scale-95"
            data-testid="kart-entrar"
          >
            <span className="inline-flex items-center gap-2"><Play className="w-6 h-6" /> {t("kart.correr")}</span>
          </button>
          <button
            onClick={() => { modoJogoRef.current = "batalha"; setModoJogo("batalha"); setCorridaKey((k) => k + 1); setFase("corrida"); }}
            className="mt-3 rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-700 px-8 py-3.5 font-black text-base text-white hover:brightness-110 active:scale-95"
            data-testid="kart-batalha"
          >
            <span className="inline-flex items-center gap-2"><span className="text-xl">🎈</span> {t("batalha.menu.botao")}</span>
          </button>
          <p className="mt-2 text-[11px] text-fuchsia-300/90 text-center max-w-md" data-testid="kart-batalha-sub">{t("batalha.menu.sub")}</p>
          <p className="mt-1 text-[11px] text-slate-500">{t("kart.controles")}</p>
          </div>

          <div className="w-full flex flex-col items-center">

          {/* ── v66: SALA ONLINE (honesto: sem servidor, nada finge) ── */}
          <div className="mt-6 lg:mt-0 w-full max-w-xl rounded-2xl border-2 border-sky-500/40 bg-sky-500/5 p-4" data-testid="kart-online-painel">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl grid place-items-center bg-sky-600"><Wifi className="w-5 h-5 text-white" /></span>
              <div className="flex-1 min-w-0">
                <div className="font-black text-white">{t("kart.mp.titulo")}</div>
                <div className="text-[11px] text-slate-300">{t("kart.mp.sub")}</div>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              <button
                onClick={entrarRede}
                disabled={redeEstado?.estado === "a_ligar"}
                className="rounded-xl bg-sky-600 px-4 py-2.5 font-black text-sm text-white hover:brightness-110 disabled:opacity-60"
                data-testid="kart-entrar-online"
              >
                {redeEstado?.estado === "a_ligar" ? t("kart.mp.ligando") : t("kart.mp.titulo")}
              </button>
              {redeEstado && (redeEstado.estado === "lobby" || redeEstado.estado === "corrida") && (
                <button onClick={sairRede} className="rounded-xl bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700" data-testid="kart-sair-online">
                  {t("kart.mp.sair")}
                </button>
              )}
              {redeEstado?.estado === "lobby" && (
                <span className="text-xs font-bold text-sky-200" data-testid="kart-online-lobby">
                  {t("kart.mp.lobby", { s: String(lobbyInfo?.espera ?? 0), n: String(lobbyInfo?.presentes ?? 1) })}
                </span>
              )}
              {redeEstado?.estado === "corrida" && !modoRede && (
                <span className="text-xs font-bold text-emerald-300">{t("kart.mp.ligado")}</span>
              )}
            </div>
            {avisoRede && <div className="mt-2 text-[11px] text-amber-300" data-testid="kart-online-aviso">{avisoRede}</div>}
          </div>

          {/* ── v70: DESAFIOS DE EMPRESAS (prémios patrocinados — o mecanismo vive no aparelho) ── */}
          <div className="mt-6 w-full max-w-xl rounded-2xl border-2 border-amber-500/40 bg-amber-500/5 p-4" data-testid="kart-desafios-painel">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl grid place-items-center bg-amber-600"><Trophy className="w-5 h-5 text-white" /></span>
              <div className="flex-1 min-w-0">
                <div className="font-black text-white">{t("desafios.titulo")}</div>
                <div className="text-[11px] text-slate-300">{t("desafios.sub")}</div>
              </div>
            </div>
            <div className="mt-3 flex flex-col gap-2" data-testid="kart-desafios-lista" key={desafioTick}>
              {listarDesafios(nivel).map((d) => {
                const alvo = metaAlvo(d);
                const prog = progDe(d.id);
                const clamarAgora = podeClamar(d.id);
                const st = lerEstado().porId[d.id];
                return (
                  <div key={d.id} className="rounded-xl border border-white/10 bg-slate-900/70 p-3" data-testid={`kart-desafio-${d.id}`}>
                    <div className="flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-lg grid place-items-center text-[11px] font-black text-white shrink-0" style={{ background: d.empresa.cor }}>{d.empresa.iniciais}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-black text-white truncate">{d.titulo}</div>
                        <div className="text-[10px] text-slate-400 truncate">{d.empresa.nome} · <span className="text-yellow-300 font-bold">+{d.premioMoedas} 🪙</span></div>
                      </div>
                      {clamarAgora ? (
                        <button
                          onClick={() => {
                            const premio = clamar(d.id);
                            if (premio) {
                              setSave((atual) => {
                                const s = validarSaveKart(atual);
                                const novo: SaveKart = { ...s, moedas: s.moedas + premio.moedas, xp: s.xp + premio.xp, ts: Date.now() };
                                guardarSave(novo);
                                return novo;
                              });
                              somGlobal().tocar("podio");
                              pushToast(`🎉 ${d.empresa.nome}: +${premio.moedas} 🪙`, "item");
                              setDesafioTick((k) => k + 1);
                            }
                          }}
                          className="shrink-0 rounded-lg bg-gradient-to-r from-emerald-500 to-lime-500 px-3 py-2 text-[11px] font-black text-white hover:brightness-110"
                          data-testid={`kart-desafio-clamar-${d.id}`}
                        >{t("desafios.clamar")}</button>
                      ) : st?.reclamado ? (
                        <span className="shrink-0 rounded-lg bg-slate-800 px-2.5 py-2 text-[10px] font-bold text-emerald-300">{t("desafios.reclamado")}</span>
                      ) : (
                        <span className="shrink-0 text-[10px] font-bold text-slate-300">{Math.min(prog, alvo)}/{alvo}</span>
                      )}
                    </div>
                    {!st?.reclamado && (
                      <div className="mt-2 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all" style={{ width: `${Math.min(100, (prog / alvo) * 100)}%` }} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="mt-2 text-[10px] text-slate-500" data-testid="kart-desafios-nota">{t("desafios.nota")}</p>
          </div>
          </div>
          </div>
        </div>

        {/* ── GARAGEM ── */}
        {garagemAberta && (
          <div className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-sm overflow-y-auto" data-testid="kart-garagem-modal">
            <div className="min-h-full flex flex-col items-center px-4 py-8">
              <div className="w-full max-w-4xl rounded-3xl border border-white/15 bg-slate-900/90 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-black text-amber-200 flex items-center gap-2"><Wrench className="w-5 h-5" /> {t("kart.garagem.titulo")}</h2>
                  <button onClick={() => setGaragemAberta(false)} data-testid="kart-garagem-fechar" className="p-2 rounded-lg hover:bg-white/10"><X className="w-5 h-5 text-slate-300" /></button>
                </div>
                {/* v94/v97: prévia GRANDE do kart selecionado (cor + silhueta reais) + BARRAS DE STATS
                    REAIS (statsDe — a mesma fonte do motor; teto honesto declarado em TETO_STATS) */}
                <div className="mt-3 flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-2xl border border-amber-400/30 bg-gradient-to-r from-amber-500/10 to-transparent px-4 py-3" data-testid="kart-garagem-previa">
                  <span className="w-full h-24 sm:w-32 sm:h-20 lg:w-56 lg:h-28 rounded-xl grid place-items-center shrink-0 overflow-hidden border border-white/10" style={{ background: "linear-gradient(180deg, #27303f 0%, #171c26 100%)" }} data-testid="kart-garagem-previa-arte">
                    <ArteKart kartId={kartSel} className="w-full h-full" />
                  </span>
                  <div className="min-w-0 flex-1 w-full">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="font-black text-white text-sm">{KARTS[kartSel].nome}</div>
                      <div className="text-[10px] font-black uppercase tracking-wide text-amber-300">{t("kart.garagem.stats")}</div>
                    </div>
                    <div className="text-[11px] text-slate-300">{KARTS[kartSel].descricao}</div>
                    <BarrasStats stats={stats} t={t} />
                  </div>
                </div>
                <div className="mt-1 text-xs text-yellow-200 flex items-center gap-1"><Coins className="w-3.5 h-3.5" /> {save.moedas} {t("kart.moedas")}</div>

                {/* v97 DESKTOP: garagem em DUAS colunas ≥lg — carros à esquerda, melhorias à
                    direita (tudo à vista sem rolagem desnecessária); no telemóvel mantém-se
                    a pilha de sempre — ZERO mudança visual no ecrã pequeno */}
                <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-6 lg:items-start">
                <div>
                {/* karts */}
                <h3 className="mt-4 text-sm font-bold text-slate-200">{t("kart.garagem.karts")}</h3>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                  {IDS_KARTS.map((id) => {
                    const k = KARTS[id];
                    const est = kartDesbloqueado(id, save.possuidos, nivel, save.moedas);
                    const sel = kartSel === id;
                    const meu = save.possuidos.includes(id);
                    return (
                      <button
                        key={id}
                        onClick={() => escolherKart(id)}
                        className={`text-left rounded-2xl border-2 p-3 transition-all ${sel ? "border-amber-400 bg-amber-400/10" : "border-white/10 bg-white/5 hover:border-white/30"} ${!est.sim ? "opacity-55" : ""}`}
                        data-testid={`kart-kart-${id}`}
                      >
                        <div className="flex items-center gap-2">
                          {/* v94: ARTE REAL do kart (cor + silhueta do registo KARTS) em vez do quadrado de cor */}
                          <span className="w-14 h-10 rounded-lg grid place-items-center shrink-0 overflow-hidden" style={{ background: "linear-gradient(180deg, #27303f 0%, #171c26 100%)" }}>
                            <ArteKart kartId={id} className="w-full h-full" />
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="font-bold text-white text-sm flex items-center gap-1.5">
                              {k.nome}
                              {meu && sel && <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400 text-black font-black">{t("kart.garagem.selecionado")}</span>}
                              {!meu && est.sim && <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500 text-black font-black">{t("kart.garagem.comprar")} {k.custoMoedas}</span>}
                              {!est.sim && <span className="text-[10px] inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-700 text-slate-200 font-bold"><Lock className="w-3 h-3" /> {est.motivo === "nivel" ? t("kart.garagem.nivel", { n: String(k.nivelNecessario) }) : `${k.custoMoedas} 🪙`}</span>}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 min-w-0">
                              {/* v97: velocidade REAL do registo KARTS (×4 = a mesma conta do HUD) */}
                              <span className="text-[10px] font-black text-sky-300 shrink-0" data-testid={`kart-kart-vel-${id}`}>{Math.round(k.velMax * 4)} km/h</span>
                              <span className="text-[11px] text-slate-400 truncate">{k.descricao}</span>
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
                </div>{/* v97: fecha a coluna dos KARTS */}

                <div>
                {/* melhorias do kart selecionado */}
                <h3 className="mt-5 lg:mt-4 text-sm font-bold text-slate-200">{t("kart.garagem.melhorias")} — {KARTS[kartSel].nome}</h3>
                <div className="mt-2 space-y-2">
                  {IDS_MELHORIAS.map((mel) => {
                    const nv = save.melhorias[`${kartSel}.${mel}`] ?? 0;
                    const custo = custoMelhoria(nv);
                    const teto = custo === 0;
                    const pode = !teto && save.moedas >= custo;
                    return (
                      <div key={mel} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5" data-testid={`kart-melhoria-${mel}`}>
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-white text-sm">{t(`kart.mel.${mel}.nome`)}</div>
                          <div className="text-[11px] text-slate-400">{t(`kart.mel.${mel}.desc`)}</div>
                        </div>
                        <div className="flex gap-1">
                          {Array.from({ length: 5 }, (_, i) => (
                            <span key={i} className={`w-3 h-3 rounded-full ${i < nv ? "bg-amber-400" : "bg-slate-700"}`} />
                          ))}
                        </div>
                        {teto ? (
                          <span className="text-[11px] font-bold text-emerald-300 px-2">{t("kart.mel.teto")}</span>
                        ) : (
                          <button
                            onClick={() => comprarMelhoria(mel)}
                            disabled={!pode}
                            className={`px-3 py-1.5 rounded-lg text-xs font-black ${pode ? "bg-amber-500 text-black hover:brightness-110" : "bg-slate-800 text-slate-500 cursor-not-allowed"}`}
                            data-testid={`kart-comprar-${mel}`}
                          >
                            {custo} 🪙
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
                </div>{/* v97: fecha a coluna das MELHORIAS */}
                </div>{/* v97: fecha o grid de 2 colunas da garagem */}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ═══════════════════════ CORRIDA ═══════════════════════
  const contagemTxt = hud?.fase === "contagem" ? hud.contagem : hud?.fase === "corrida" && hud.tempo < 1.0 ? 0 : null;
  const humanosNaCorrida = modoRede && inicioRedeRef.current ? inicioRedeRef.current.corredores.filter((c) => c.eJogador).length : 0;
  return (
    <div className="fixed inset-0 z-[80] bg-slate-950 select-none" data-testid="kart-jogo">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full touch-none" data-testid="kart-canvas" />

      {/* ── v96: FLASH DE CHEGADA — transição REAL corrida→fim (decorativo, sem texto) ── */}
      {flashChegada && (
        <div className="absolute inset-0 z-40 pointer-events-none kart-chegada-flash" data-testid="kart-flash-chegada" data-ativa="1" aria-hidden="true" />
      )}

      {/* v66: badge ONLINE (abaixo do botão de pausa para não colidir) */}
      {modoRede && humanosNaCorrida > 0 && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 rounded-xl bg-sky-600/90 border border-sky-300/50 px-3 py-1 text-[11px] font-black text-white" data-testid="kart-online-badge">
          {t("kart.mp.badge", { n: String(humanosNaCorrida) })}
        </div>
      )}

      {/* ── HUD topo-esquerda: posição/volta/tempo/moedas ── */}
      {hud && (
        <div className="absolute top-2 left-2 flex flex-col gap-1.5" data-testid="kart-hud">
          <div className="rounded-2xl bg-slate-950/75 border border-amber-300/30 px-4 py-2 text-white flex items-baseline gap-2 shadow-lg backdrop-blur-sm">
            <span className="text-3xl lg:text-4xl font-black text-amber-300" data-testid="kart-pos">{ORDEM(hud.posicao)}</span>
            <span className="text-xs text-slate-400">/ {hud.total}</span>
          </div>
          <div className="rounded-xl bg-slate-950/75 border border-white/15 px-3 py-1.5 lg:px-4 lg:py-2 text-xs lg:text-sm text-white flex items-center gap-3 shadow-lg backdrop-blur-sm">
            {hud.batalha ? (
              <>
                <span data-testid="kart-batalha-baloes" className="inline-flex items-center gap-1">
                  <b className="text-fuchsia-300">{"🎈".repeat(Math.min(hud.batalha.baloes, 5))}</b>
                  <span className="text-slate-300">×{hud.batalha.baloes}</span>
                </span>
                <span data-testid="kart-batalha-vivos" className="text-emerald-300">{t("batalha.hud.vivos", { n: String(hud.batalha.vivos) })}</span>
                <span data-testid="kart-batalha-tempo" className="text-slate-300">
                  {Math.floor(hud.batalha.tempoRestante / 60)}:{String(Math.floor(hud.batalha.tempoRestante % 60)).padStart(2, "0")}
                </span>
              </>
            ) : (
              <span data-testid="kart-volta">{t("kart.hud.volta")} <b className="text-orange-300">{hud.volta}</b>/{hud.voltas}</span>
            )}
            <span data-testid="kart-tempo" className="text-slate-300">{Math.floor(hud.tempo / 60)}:{String(Math.floor(hud.tempo % 60)).padStart(2, "0")}</span>
            <span data-testid="kart-moedas" className="inline-flex items-center gap-1 text-yellow-300"><Coins className="w-3.5 h-3.5" /> {hud.moedas}</span>
          </div>
        </div>
      )}

      {/* ── minimapa (v95: 176 no ≥lg — o desenho escala com mini.width) ── */}
      <div className="absolute top-2 right-2 rounded-2xl bg-slate-950/70 border border-white/20 p-1.5 lg:p-2.5 shadow-lg backdrop-blur-sm max-sm:top-14 max-sm:scale-90 max-sm:origin-top-right">
        <canvas ref={miniRef} width={miniLado} height={miniLado} className="block" data-testid="kart-minimapa" data-lado={miniLado} />
      </div>

      {/* ── velocímetro (v94: ARCO SVG com agulha — mantém o número km/h real) ── */}
      {hud && (() => {
        const frac = Math.min(1, Math.max(0, hud.velMax > 0 ? hud.vel / hud.velMax : 0));
        const polar = (r: number, deg: number): [number, number] => {
          const rad = (deg * Math.PI) / 180;
          return [60 + r * Math.cos(rad), 62 - r * Math.sin(rad)];
        };
        const A0 = 200, VARREDURA = 220;
        const arco = (f: number): string => {
          const fSeg = Math.min(1, Math.max(0.0001, f));
          const [x0, y0] = polar(44, A0);
          const [x1, y1] = polar(44, A0 - VARREDURA * fSeg);
          return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A 44 44 0 ${VARREDURA * fSeg > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
        };
        const corZona = frac < 0.55 ? "#34d399" : frac < 0.85 ? "#fbbf24" : "#f87171";
        const [ax, ay] = polar(34, A0 - VARREDURA * frac);
        return (
          <div className={`absolute rounded-2xl bg-slate-950/80 border border-white/20 px-3 py-2 shadow-lg backdrop-blur-sm ${ehToque ? "top-48 right-2 scale-75 origin-top-right" : "bottom-3 right-3"}`} data-testid="kart-vel">
            <svg viewBox="0 0 120 78" width="132" height="86" className="lg:w-[164px] lg:h-auto" data-testid="kart-vel-arco" aria-hidden="true">
              <path d={arco(1)} fill="none" stroke="#334155" strokeWidth="9" strokeLinecap="round" />
              {/* zonas de referência (arcos de fundo) */}
              <path d={arco(0.55)} fill="none" stroke="#34d399" strokeWidth="2.5" opacity={0.35} />
              <path d={arco(0.85)} fill="none" stroke="#fbbf24" strokeWidth="2.5" opacity={0.3} strokeDasharray="4 3" transform="rotate(0)" />
              <path d={arco(frac)} fill="none" stroke={corZona} strokeWidth="9" strokeLinecap="round" />
              {/* agulha */}
              <line x1="60" y1="62" x2={ax.toFixed(1)} y2={ay.toFixed(1)} stroke="#f8fafc" strokeWidth="2.6" strokeLinecap="round" />
              <circle cx="60" cy="62" r="4" fill="#f8fafc" />
              <text x="60" y="74" textAnchor="middle" className="fill-slate-300" style={{ fontSize: 9, fontWeight: 700 }}>km/h</text>
            </svg>
            <div className="text-2xl lg:text-3xl font-black text-white leading-none text-center" style={{ marginTop: -14 }}>
              <span data-testid="kart-vel-num">{Math.round(hud.vel * 4)}</span>
            </div>
            {(hud.boost || hud.escudo) && (
              <div className="mt-1 flex gap-1 justify-center">
                {hud.boost && <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-500 text-black font-black">TURBO</span>}
                {hud.escudo && <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500 text-black font-black">🛡️</span>}
              </div>
            )}
          </div>
        );
      })()}

      {/* ── v94: medidor de deriva (mini-turbo) — dados REAIS do HUD (derrapando/derivaFase) ── */}
      {hud && (hud.derrapando || hud.derivaFase > 0) && (
        <div
          className={`absolute w-28 rounded-xl bg-slate-900/80 border border-white/15 px-2.5 py-1.5 ${ehToque ? "top-48 left-2" : "bottom-3 right-44"}`}
          data-testid="kart-deriva"
          data-fase={hud.derivaFase}
        >
          <div className="text-[9px] font-black uppercase tracking-wide text-slate-300">{t("kart.hud.deriva")}</div>
          <div className="mt-0.5 h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${hud.derivaFase === 2 ? "bg-gradient-to-r from-amber-400 to-orange-500" : "bg-gradient-to-r from-sky-400 to-cyan-400"}`}
              style={{ width: hud.derivaFase === 2 ? "100%" : "55%" }}
            />
          </div>
        </div>
      )}

      {/* ── item ── */}
      {hud && (
        <div className="absolute bottom-16 sm:bottom-3 left-1/2 -translate-x-1/2">
          <button
            onClick={() => motorRef.current?.pulsarItem()}
            className={`w-[4.5rem] h-[4.5rem] rounded-2xl border-2 grid place-items-center text-3xl font-black shadow-lg ${hud.item ? "bg-slate-950/90 border-amber-300 hover:bg-slate-800" : "bg-slate-950/70 border-white/20"} ${roletaRodando ? "ring-2 ring-amber-300/70" : ""}`}
            data-testid="kart-item"
          >
            {hud.item
              ? roletaRodando
                ? <span data-testid="kart-item-roleta" data-rodando="1" className="kart-roleta-rodando">{roletaIcon}</span>
                : <span className="kart-roleta-pop">{ICONES_ITEM[hud.item] ?? "?"}</span>
              : ""}
          </button>
        </div>
      )}

      {/* ── contagem / JÁ! (v94: pop cinematográfico por dígito) ── */}
      {contagemTxt !== null && (
        <div className="absolute inset-0 grid place-items-center pointer-events-none">
          <div key={contagemTxt} className="kart-contagem-anim text-8xl font-black text-white drop-shadow-lg" data-testid="kart-contagem" data-contagem={contagemTxt}>
            {contagemTxt === 0 ? <span className="text-emerald-300">{t("kart.ja")}</span> : contagemTxt}
          </div>
        </div>
      )}

      {/* ── v96: BANNER «ÚLTIMA VOLTA» — gatilho REAL (aviso voltaNova === total de voltas) ── */}
      {bannerUltima && (
        <div className="absolute top-[16%] left-1/2 -translate-x-1/2 z-30 pointer-events-none" data-testid="kart-ultima-volta" data-ativa="1">
          <div className="kart-ultima-anim rounded-2xl border-2 border-orange-300/90 bg-gradient-to-r from-orange-600/95 via-red-600/95 to-orange-600/95 px-6 lg:px-10 py-2.5 lg:py-4 shadow-2xl">
            <span className="text-3xl lg:text-5xl font-black tracking-wide text-white drop-shadow-lg whitespace-nowrap">{t("kart.ultima")}</span>
          </div>
        </div>
      )}

      {/* ── sentido contrário ── */}
      {hud?.contrario && (
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 rounded-xl bg-red-600/90 px-5 py-2 font-black text-white animate-pulse" data-testid="kart-contrario">
          {t("kart.contrario")}
        </div>
      )}

      {/* ── flash de golpe ── */}
      {hud?.stun && <div className="absolute inset-0 pointer-events-none" style={{ boxShadow: "inset 0 0 120px 30px rgba(230,70,60,0.5)", animation: "arena-fade 0.6s forwards" }} />}

      {/* ── toasts ── */}
      <div className="absolute top-24 left-1/2 -translate-x-1/2 flex flex-col gap-1.5 items-center pointer-events-none">
        {toasts.map((to) => (
          <div key={to.id} className={`px-3 py-1.5 rounded-xl text-xs font-bold text-white border ${to.tipo === "golpe" ? "bg-red-900/85 border-red-500/60" : to.tipo === "item" ? "bg-amber-900/85 border-amber-500/60" : to.tipo === "turbo" ? "bg-orange-900/85 border-orange-500/60" : "bg-slate-900/85 border-white/20"}`}>
            {to.texto}
          </div>
        ))}
      </div>

      {/* ── pausa ── */}
      <button onClick={() => setPausa(true)} className="absolute top-2 left-1/2 -translate-x-1/2 rounded-xl bg-slate-900/80 border border-white/15 p-2.5 hover:bg-slate-800" data-testid="kart-pausa">
        <Pause className="w-5 h-5 text-white" />
      </button>
      {pausa && !hud?.payout && (
        <div className="absolute inset-0 z-[85] bg-black/70 grid place-items-center" data-testid="kart-pausa-modal">
          <div className="rounded-3xl border border-white/15 bg-slate-900/95 p-6 w-72 text-center">
            <h2 className="text-xl font-black text-white mb-4">{t("kart.pausa.titulo")}</h2>
            <button onClick={() => setPausa(false)} className="w-full rounded-xl bg-emerald-600 px-4 py-3 font-bold text-white mb-2 hover:brightness-110" data-testid="kart-retomar">{t("kart.pausa.retomar")}</button>
            <button onClick={alternarSom} className="w-full rounded-xl bg-slate-800 border border-white/10 px-4 py-3 font-bold text-slate-100 mb-2 hover:brightness-110" data-testid="kart-som-pausa">
              {mudo ? <span className="inline-flex items-center gap-2 justify-center"><VolumeX className="w-4 h-4" /> {t("som.ligar")}</span> : <span className="inline-flex items-center gap-2 justify-center"><Volume2 className="w-4 h-4" /> {t("som.desligar")}</span>}
            </button>
            <button onClick={() => { motorRef.current?.pausar(false); sair(); }} className="w-full rounded-xl bg-slate-700 px-4 py-3 font-bold text-white hover:brightness-110" data-testid="kart-sair-pausa">{t("kart.pausa.sair")}</button>
          </div>
        </div>
      )}

      {/* ── móvel: botões ── */}
      {ehToque && (
        <>
          <div className="absolute bottom-6 left-4 flex gap-3">
            <button
              className="w-16 h-16 rounded-full bg-slate-950/80 border-2 border-white/30 grid place-items-center active:bg-slate-700 shadow-lg"
              onPointerDown={() => motorRef.current?.setEntrada({ virar: -1 })}
              onPointerUp={() => motorRef.current?.setEntrada({ virar: 0 })}
              onPointerLeave={() => motorRef.current?.setEntrada({ virar: 0 })}
            ><ArrowLeft className="w-7 h-7 text-white" /></button>
            <button
              className="w-16 h-16 rounded-full bg-slate-950/80 border-2 border-white/30 grid place-items-center active:bg-slate-700 shadow-lg"
              onPointerDown={() => motorRef.current?.setEntrada({ virar: 1 })}
              onPointerUp={() => motorRef.current?.setEntrada({ virar: 0 })}
              onPointerLeave={() => motorRef.current?.setEntrada({ virar: 0 })}
            ><ArrowRight className="w-7 h-7 text-white" /></button>
          </div>
          <div className="absolute bottom-40 right-4 flex flex-col gap-2">
            <button
              className="w-14 h-14 rounded-full bg-emerald-600/95 border-2 border-emerald-300/70 grid place-items-center active:bg-emerald-500 shadow-lg"
              onPointerDown={() => motorRef.current?.setEntrada({ derrapar: true })}
              onPointerUp={() => motorRef.current?.setEntrada({ derrapar: false })}
            ><Gauge className="w-6 h-6 text-white" /></button>
          </div>
          <div className="absolute bottom-6 right-4">
            <button
              className="w-20 h-20 rounded-full bg-orange-500/95 border-2 border-amber-200/80 grid place-items-center active:bg-orange-400 shadow-[0_8px_24px_rgba(249,115,22,0.45)]"
              onPointerDown={() => motorRef.current?.setEntrada({ acelerar: true })}
              onPointerUp={() => motorRef.current?.setEntrada({ acelerar: false })}
              onPointerLeave={() => motorRef.current?.setEntrada({ acelerar: false })}
            ><Zap className="w-8 h-8 text-white" /></button>
          </div>
        </>
      )}

      {/* ── resultados ── */}
      {hud?.payout && (
        <div className="absolute inset-0 z-[86] bg-black/75 grid place-items-center overflow-y-auto" data-testid="kart-resultados">
          {/* v95: CONFETE no pódio — gatilho REAL (posição ≤3 do core); prefers-reduced-motion desliga */}
          {!hud.batalha && hud.posicao <= 3 && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden" data-testid="kart-confete" aria-hidden="true">
              {Array.from({ length: 26 }, (_, i) => (
                <span
                  key={i}
                  className="kart-confete"
                  style={{
                    left: `${(i * 23 + 7) % 97}%`,
                    background: CORES_CONFETE[i % CORES_CONFETE.length],
                    width: i % 3 === 0 ? 6 : 8,
                    height: i % 2 === 0 ? 12 : 15,
                    animationDelay: `${((i * 7) % 20) * 0.1}s`,
                  }}
                />
              ))}
            </div>
          )}
          <div className="my-auto rounded-3xl border border-white/15 bg-slate-900/95 p-6 lg:p-8 w-[min(92vw,480px)] lg:w-[min(92vw,560px)]">
            <h2 className="text-center text-2xl lg:text-3xl font-black text-amber-300 flex items-center justify-center gap-2">
              <Trophy className="w-6 h-6" /> {t(hud.batalha ? "batalha.resultado.titulo" : "kart.resultado.titulo", { pos: ORDEM(hud.posicao) })}
            </h2>
            {hud.batalha && (
              <div className="mt-1 text-center text-xs text-fuchsia-200" data-testid="batalha-resumo">
                {t("batalha.resultado.resumo", { b: String(hud.batalha.baloes), g: String(hud.batalha.golpes) })}
              </div>
            )}
            {/* v94: PÓDIO top-3 com as posições REAIS da corrida (só corridas — a batalha tem a sua classificação) */}
            {!hud.batalha && hud.resultados.length >= 3 && (
              <div className="mt-4 flex items-end justify-center gap-2 lg:gap-3" data-testid="kart-podio">
                {[1, 0, 2].map((idx) => {
                  const r = hud.resultados[idx];
                  if (!r) return null;
                  // estilo pela POSIÇÃO (idx 0 = campeão): ouro > prata > bronze
                  const cfg = [
                    { alt: "h-16", cor: "from-amber-300 to-amber-500", rot: "text-amber-800" },
                    { alt: "h-11", cor: "from-slate-300 to-slate-500", rot: "text-slate-700" },
                    { alt: "h-8", cor: "from-orange-400 to-orange-700", rot: "text-orange-950" },
                  ][idx];
                  const nomeCurto = r.id === motorIdRef.current ? r.nome : r.nome.length > 12 ? `${r.nome.slice(0, 11)}…` : r.nome;
                  return (
                    <div key={r.id} className="flex flex-col items-center w-28 lg:w-36 min-w-0">
                      <div className="text-[11px] font-black text-white truncate max-w-full">{nomeCurto}</div>
                      <div className={`mt-1 w-full ${cfg.alt} rounded-t-xl bg-gradient-to-b ${cfg.cor} grid place-items-center shadow-lg`}>
                        <span className={`text-lg font-black ${cfg.rot}`}>{r.posicao}º</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="mt-3 flex justify-center gap-4 text-sm lg:text-base">
              <span className="inline-flex items-center gap-1 text-yellow-200" data-testid="kart-payout"><Coins className="w-4 h-4" /> <ContagemPayout valor={hud.payout.moedas} testeId="kart-payout-num" prefixo="+" /> {t("kart.moedas")}</span>
              <span className="inline-flex items-center gap-1 text-sky-200"><ChevronUp className="w-4 h-4" /> +{hud.payout.xp} XP</span>
            </div>
            {hud.payout.recorde && (
              <div className="mt-2 flex justify-center" data-testid="kart-recorde">
                <span className="kart-recorde-brilho inline-flex items-center rounded-full bg-emerald-400/15 border border-emerald-300/40 px-3 py-1 text-xs font-black text-emerald-300">{t("kart.resultado.recorde")}</span>
              </div>
            )}
            <div className="mt-4 max-h-64 overflow-y-auto rounded-xl border border-white/10">
              <table className="w-full text-xs">
                <tbody>
                  {hud.resultados.map((r) => {
                    const bal = hud.batalha?.classificacao.find((x) => x.id === r.id);
                    return (
                      <tr key={r.id} className={`${r.id === motorIdRef.current ? "bg-amber-400/15 text-amber-200 font-bold" : "text-slate-300"} border-b border-white/5`}>
                        <td className="px-3 py-1.5 w-10">{ORDEM(r.posicao)}</td>
                        <td className="px-2 py-1.5">{r.nome}</td>
                        <td className="px-3 py-1.5 text-right text-slate-400" data-testid={"batalha-tabela-baloes"}>
                          {hud.batalha && bal ? `${"🎈".repeat(Math.min(bal.baloes, 5))} ${bal.baloes}` : r.tempo > 0 ? `${Math.floor(r.tempo / 60)}:${String(Math.floor(r.tempo % 60)).padStart(2, "0")}` : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <button onClick={correrOutraVez} className="w-full rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-4 py-3 font-black text-white hover:brightness-110" data-testid="kart-de-novo">{t("kart.resultado.denovo")}</button>
              <button onClick={sair} className="w-full rounded-xl bg-slate-700 px-4 py-2.5 font-bold text-white hover:brightness-110" data-testid="kart-resultados-sair">{t("kart.pausa.sair")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
