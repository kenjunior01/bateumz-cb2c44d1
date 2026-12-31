export type LeilaoStatus = "agendado" | "ao_vivo" | "terminando" | "terminado" | "cancelado";

export type LeilaoCategoria =
  | "itens_raros"
  | "creditos"
  | "dados"
  | "bens"
  | "exclusivos"
  | "experiencias";

export interface LeilaoLance {
  id: string;
  leilao_id: string;
  bidder: string;
  bidder_avatar?: string | null;
  valor: number;
  is_bot: boolean;
  is_minha?: boolean;
  created_at: string;
}

export interface Leilao {
  id: string;
  slug: string;
  titulo: string;
  descricao: string;
  categoria: LeilaoCategoria;
  imagem_emoji: string;
  imagem_url: string | null;
  estado_item: "novo" | "seminovo" | "usado" | "digital";
  vendedor: string;
  vendedor_verificado: boolean;
  localizacao: string;
  lance_inicial: number;
  lance_atual: number;
  incremento: number;
  comprar_agora: number | null;
  ends_at: number; // epoch ms
  starts_at: number; // epoch ms
  status: LeilaoStatus;
  lances: LeilaoLance[];
  visualizacoes: number;
  favoritos: number;
  destaque: boolean;
  maior_licitador: string | null;
  extensao_snipe: number; // vezes que o anti-snipe estendeu
  tags: string[];
}

export interface MeuLanceEstado {
  lances: LeilaoLance[];
  autobid_max: Record<string, number>; // leilao_id -> valor máximo
  vitorias: string[];
}

// ------------------------------------------------------------
// CONSTANTES
// ------------------------------------------------------------

export const LEILAO_CATEGORIAS: { id: LeilaoCategoria; label: string; emoji: string }[] = [
  { id: "itens_raros", label: "Itens Raros do Mundo", emoji: "⚔️" },
  { id: "creditos", label: "Créditos", emoji: "💰" },
  { id: "dados", label: "Pacotes de Dados", emoji: "📶" },
  { id: "bens", label: "Bens de Empresas", emoji: "🏢" },
  { id: "exclusivos", label: "Exclusivos", emoji: "👑" },
  { id: "experiencias", label: "Experiências", emoji: "🎟️" },
];

export const LEILAO_STATUS_LABEL: Record<LeilaoStatus, string> = {
  agendado: "Agendado",
  ao_vivo: "AO VIVO",
  terminando: "TERMINA JÁ",
  terminado: "Terminado",
  cancelado: "Cancelado",
};

export const ANTI_SNIPE_JANELA_MS = 30_000; // lance nos últimos 30s
export const ANTI_SNIPE_EXTENSAO_MS = 15_000; // estende 15s
export const ANTI_SNIPE_MAX = 10; // no máximo 10 extensões
export const COMISSAO_VENDEDOR = 0.05; // 5% para a plataforma

// Não há catálogos, saldos nem licitações de demonstração.
// O catálogo permanece vazio até existir um serviço de leilões reais.
export function incrementoPara(valor: number): number {
  if (valor < 500) return 25;
  if (valor < 5_000) return 100;
  if (valor < 100_000) return 500;
  if (valor < 1_000_000) return 5_000;
  return 25_000;
}
function agora(): number { return Date.now(); }
export function subscribeLeiloes(_cb: () => void): () => void { return () => {}; }
export function listLeiloes(): Leilao[] { return []; }
export function getLeilao(_idOrSlug: string): Leilao | null { return null; }
export function getMeuSaldo(): number { return 0; }
export function getMeuNome(): string { return ""; }
export function getMeusLances(_leilaoId: string): LeilaoLance[] { return []; }
export function getAutobid(_leilaoId: string): number | null { return null; }
export function getVitorias(): string[] { return []; }
export type LanceResultado =
  | { ok: true; leilao: Leilao; saldo: number; erro?: undefined }
  | { ok: false; erro: string; leilao?: undefined; saldo?: undefined };
export function colocarLance(_id: string, _valor?: number): LanceResultado {
  return { ok: false, erro: "Não há leilões disponíveis." };
}
export function definirAutobid(_id: string, _maximo: number): LanceResultado {
  return { ok: false, erro: "Não há leilões disponíveis." };
}
export function cancelarAutobid(_id: string): void {}
export function comprarAgora(_id: string): LanceResultado {
  return { ok: false, erro: "Não há leilões disponíveis." };
}
export async function sincronizarLanceSupabase(_id: string, _valor: number): Promise<boolean> {
  return false;
}

export function tempoRestante(endsAt: number): string {
  const diff = endsAt - agora();
  if (diff <= 0) return "Terminado";
  const s = Math.floor(diff / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  if (m > 0) return `${m}m ${String(sec).padStart(2, "0")}s`;
  return `${sec}s`;
}

export function tempoRestanteSegundos(endsAt: number): number {
  return Math.max(0, Math.floor((endsAt - agora()) / 1000));
}

export function corStatus(status: LeilaoStatus): string {
  switch (status) {
    case "terminando": return "#ff4655";
    case "ao_vivo": return "#2ea043";
    case "agendado": return "#fbbf24";
    default: return "#71717a";
  }
}

export function categoriaLabel(c: LeilaoCategoria): string {
  return LEILAO_CATEGORIAS.find((x) => x.id === c)?.label ?? c;
}

export function categoriaEmoji(c: LeilaoCategoria): string {
  return LEILAO_CATEGORIAS.find((x) => x.id === c)?.emoji ?? "🏷️";
}

