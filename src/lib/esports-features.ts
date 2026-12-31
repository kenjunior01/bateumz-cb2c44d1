// =============================================================
// ESPORTS AVANÇADO — BATEU
// Motor de features de nível profissional para o hub de esports:
//  · Power Rankings (rating composto, forma, streaks)
//  · Fantasy Esports (draft com orçamento, pontuação ao vivo, liga)
//  · Head-to-Head (histórico de confrontos diretos)
//  · Previsões da Comunidade (polls com odds vivas)
//  · Transmissões & Watch Parties
//  · Prize Pool com crowdfunding (embaixadores aumentam o prémio)
// Funcionalidades sem fonte de dados real não publicam conteúdo fictício.
// =============================================================

import { supabase } from "@/integrations/supabase/client";
const sb: any = supabase;

// ------------------------------------------------------------
// TIPOS
// ------------------------------------------------------------

export interface PowerRankTeam {
  id: string;
  nome: string;
  tag: string;
  logo_emoji: string;
  rating: number;          // 0-100 composto
  rating_delta: number;    // subida/descida vs. semana anterior
  forma: ("W" | "L" | "D")[]; // últimos 5
  vitorias: number;
  derrotas: number;
  streak: number;          // positivo = wins, negativo = losses
  kills: number;
  deaths: number;
  kd: number;
  torque: number;          // soma de prémios ganhos (MZN)
  ranking: number;
}

export interface FantasyJogador {
  id: string;
  nome: string;
  tag: string;
  equipa: string;
  papel: "entry" | "sniper" | "support" | "capitao" | "igl";
  emoji: string;
  preco: number;           // MZN fantasy
  media_pontos: number;
  pontos_ultima: number;
  pick_rate: number;       // 0-1
  forma: number[];         // últimos 5 jogos (pontos)
}

export interface FantasySlot {
  jogador: FantasyJogador | null;
}

export interface FantasyLigaUser {
  id: string;
  nome: string;
  pontos: number;
  pontos_ronda: number;
  emblema: string;
  e_eu?: boolean;
}

export interface PollOpcao {
  id: string;
  label: string;
  votos: number;
  pct: number;
  odds: string;
}

export interface Poll {
  id: string;
  pergunta: string;
  contexto: string;
  opcoes: PollOpcao[];
  total_votos: number;
  termina_em: number;
  meu_voto: string | null;
}

export interface StreamAoVivo {
  id: string;
  titulo: string;
  canal: string;
  jogo: string;
  emoji: string;
  viewers: number;
  is_watch_party: boolean;
  destaque: boolean;
}

export interface PrizePoolInfo {
  base: number;
  crowdfunding: number;
  meta: number;
  contribuidores: number;
  distribuicao: { lugar: number; pct: number; valor: number }[];
}

export interface H2H {
  equipaA: { nome: string; vitorias: number; emoji: string };
  equipaB: { nome: string; vitorias: number; emoji: string };
  empates: number;
  ultimos: { data: string; resultado: string; placar: string }[];
}

// ------------------------------------------------------------
// Não há equipas de demonstração.
// ------------------------------------------------------------

const EQUIPAS_BASE: { id: string; nome: string; tag: string; emoji: string; base: number; v: number; d: number; kills: number; deaths: number; torque: number; }[] = [];

const FORMAS: ("W" | "L" | "D")[][] = [
  ["W", "W", "W", "L", "W"],
  ["W", "W", "L", "W", "W"],
  ["L", "W", "W", "W", "L"],
  ["W", "L", "W", "L", "W"],
  ["L", "L", "W", "W", "L"],
  ["W", "L", "L", "W", "L"],
  ["L", "W", "L", "L", "W"],
  ["L", "L", "L", "W", "L"],
];

const DELTAS = [2, 1, -1, 3, -2, 1, -3, 2];

// ------------------------------------------------------------
// POWER RANKINGS
// ------------------------------------------------------------

export function getPowerRankings(): PowerRankTeam[] { return []; }

// ------------------------------------------------------------
// FANTASY ESPORTS
// ------------------------------------------------------------

const JOGADORES_BASE: Omit<FantasyJogador, "pontos_ultima" | "forma">[] = [];

const FORMAS_PONTOS = [
  [82, 74, 91, 66, 79], [70, 66, 78, 71, 69],
  [85, 72, 64, 80, 72], [55, 61, 48, 66, 62],
  [68, 60, 72, 65, 70], [61, 55, 66, 58, 63],
  [72, 68, 61, 70, 66], [50, 58, 47, 62, 55],
  [62, 55, 66, 60, 58], [75, 70, 78, 66, 72],
  [66, 58, 61, 70, 62], [54, 60, 52, 58, 56],
  [52, 48, 55, 50, 54], [45, 52, 48, 55, 49],
  [58, 62, 55, 60, 57], [42, 50, 46, 55, 48],
];

export const FANTASY_ORCAMENTO = 100; // MZN fantasy
export const FANTASY_SLOTS = 5;

export function getJogadoresFantasy(): FantasyJogador[] { return []; }

export function getPapeisFantasy(): { id: FantasyJogador["papel"]; label: string }[] {
  return [
    { id: "capitao", label: "Capitão (x1.5)" },
    { id: "entry", label: "Entry Fragger" },
    { id: "sniper", label: "Sniper" },
    { id: "igl", label: "IGL / Estratega" },
    { id: "support", label: "Support" },
  ];
}

/** Pontos ao vivo da ronda — evolui por minuto de forma determinística. */
export function getPontosRondaAoVivo(): Record<string, number> { return {}; }

// ------------------------------------------------------------
// LIGA FANTASY (localStorage por dispositivo)
// ------------------------------------------------------------

const FANTASY_KEY = "bateu_fantasy_v1";

export interface MeuTimeFantasy {
  nome: string;
  jogadorIds: string[];
  capitaoId: string | null;
  criado_em: number;
}

export function carregarTimeFantasy(): MeuTimeFantasy | null {
  try {
    const raw = localStorage.getItem(FANTASY_KEY);
    return raw ? (JSON.parse(raw) as MeuTimeFantasy) : null;
  } catch {
    return null;
  }
}

export function guardarTimeFantasy(nome: string, jogadorIds: string[], capitaoId: string | null): MeuTimeFantasy {
  const t: MeuTimeFantasy = { nome, jogadorIds, capitaoId, criado_em: Date.now() };
  try { localStorage.setItem(FANTASY_KEY, JSON.stringify(t)); } catch { /* ignore */ }
  return t;
}

export function apagarTimeFantasy() {
  try { localStorage.removeItem(FANTASY_KEY); } catch { /* ignore */ }
}

export function custoTime(jogadorIds: string[]): number {
  const jogadores = getJogadoresFantasy();
  return jogadorIds.reduce((acc, id) => acc + (jogadores.find((j) => j.id === id)?.preco ?? 0), 0);
}

/** Pontuação do meu time: soma dos jogadores + capitão vale x1.5. */
export function pontuarTime(time: MeuTimeFantasy, pontos?: Record<string, number>): { total: number; detalhe: { id: string; nome: string; pontos: number; capitao: boolean }[] } {
  const aoVivo = pontos ?? getPontosRondaAoVivo();
  const jogadores = getJogadoresFantasy();
  let total = 0;
  const detalhe = time.jogadorIds.map((id) => {
    const j = jogadores.find((x) => x.id === id);
    const base = aoVivo[id] ?? 0;
    const capitao = id === time.capitaoId;
    const p = Math.round(capitao ? base * 1.5 : base);
    total += p;
    return { id, nome: j?.nome ?? id, pontos: p, capitao };
  });
  return { total, detalhe };
}

export function getLigaFantasy(): FantasyLigaUser[] { return []; }

// ------------------------------------------------------------
// PREVISÕES DA COMUNIDADE (polls ao vivo)
// ------------------------------------------------------------

const POLLS_KEY = "bateu_polls_votos_v1";

const POLLS_BASE: Omit<Poll, "meu_voto">[] = [];

function votosMeus(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(POLLS_KEY) || "{}");
  } catch {
    return {};
  }
}

export function getPolls(): Poll[] { return []; }

export function votarPoll(pollId: string, opcaoId: string): Poll[] {
  const meus = votosMeus();
  meus[pollId] = opcaoId;
  try { localStorage.setItem(POLLS_KEY, JSON.stringify(meus)); } catch { /* ignore */ }
  return getPolls();
}

// ------------------------------------------------------------
// TRANSMISSÕES & WATCH PARTIES
// ------------------------------------------------------------

export function getStreamsAoVivo(): StreamAoVivo[] { return []; }

// ------------------------------------------------------------
// PRIZE POOL COM CROWDFUNDING
// ------------------------------------------------------------

export function getPrizePool(): PrizePoolInfo { return { base: 0, crowdfunding: 0, meta: 0, contribuidores: 0, distribuicao: [] }; }

// ------------------------------------------------------------
// HEAD-TO-HEAD
// ------------------------------------------------------------

export function getH2H(idA: string, idB: string): H2H { return { equipaA: { nome: "—", vitorias: 0, emoji: "" }, equipaB: { nome: "—", vitorias: 0, emoji: "" }, empates: 0, ultimos: [] }; }

// ------------------------------------------------------------
// SINCRONIZAÇÃO SUPABASE (opcional, silenciosa)
// ------------------------------------------------------------

export async function guardarTimeFantasySupabase(userId: string, time: MeuTimeFantasy): Promise<boolean> {
  try {
    const { error } = await sb.from("esport_fantasy_teams").upsert({
      user_id: userId,
      nome: time.nome,
      jogador_ids: time.jogadorIds,
      capitao_id: time.capitaoId,
      updated_at: new Date().toISOString(),
    });
    return !error;
  } catch {
    return false;
  }
}
