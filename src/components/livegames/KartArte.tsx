// ============================================================
// KART ARTE (v94 — «KART DE VITRINE»)
// ────────────────────────────────────────────────────────────
// Arte vetorial (SVG puro, zero JS pesado) para o menu do BATEU KART:
//  · ArtePista — cena mini por pista, com as cores REAIS do registo
//    PISTAS do core (corCeu, corChao, corEstrada, corBordaA/B) — a
//    arte deriva da mesma FONTE que o motor 3D usa, nada inventado.
//  · ArteKart — kart de perfil com a cor REAL do registo KARTS e
//    silhueta distinta por modelo (Vira-Lata, Foguetinho, Tanque,
//    Cupim de Corrida).
// HONESTO: é arte DECLARATIVA de menu (não é screenshot do motor —
// nada finge render 3D). aria-hidden em tudo: é decoração.
// ============================================================
import { memo, type ReactElement } from "react";
import { KARTS, PISTAS, type KartId } from "@/game/kart/core.ts";

type PistaId = (typeof PISTAS)[number]["id"];

/** 0xb89b6d → "#b89b6d" */
const hex = (n: number): string => `#${n.toString(16).padStart(6, "0")}`;

/** Mistura uma cor com preto (fator 0..1) para sombras do mesmo tom. */
const escurecer = (n: number, f: number): string => {
  const r = Math.round(((n >> 16) & 255) * (1 - f));
  const g = Math.round(((n >> 8) & 255) * (1 - f));
  const b = Math.round((n & 255) * (1 - f));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};

/** Mistura uma cor com branco (fator 0..1) para luzes do mesmo tom. */
const clarear = (n: number, f: number): string => {
  const r = Math.round(((n >> 16) & 255) * (1 - f) + 255 * f);
  const g = Math.round(((n >> 8) & 255) * (1 - f) + 255 * f);
  const b = Math.round((n & 255) * (1 - f) + 255 * f);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};

const pistaPorIdA = (id: string) => PISTAS.find((p) => p.id === id) ?? PISTAS[0];

// ── Faixa de estrada partilhada pelas três cenas (o motivo comum do jogo) ──
const EstradaFaixa = ({ ceu, estrada, bordaA, bordaB }: { ceu: string; estrada: string; bordaA: string; bordaB: string }) => (
  <g>
    {/* asfalto */}
    <path d="M0 78 L320 66 L320 104 L0 110 Z" fill={estrada} />
    {/* bordas alternadas A/B (o padrão do motor) */}
    <g>
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={`a${i}`} x={i * 32} y={i % 2 ? 66 : 67} width={16} height={4} fill={bordaA} opacity={0.9} />
      ))}
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={`b${i}`} x={i * 32} y={i % 2 ? 104 : 103} width={16} height={4} fill={bordaB} opacity={0.9} />
      ))}
    </g>
    {/* tracejado central amarelo */}
    <g opacity={0.85}>
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={`c${i}`} x={6 + i * 46} y={i % 2 ? 86 : 85} width={22} height={3.4} rx={1.6} fill="#f5c542" />
      ))}
    </g>
    {/* faixa de horizonte */}
    <rect x={0} y={62} width={320} height={5} fill={ceu} opacity={0.5} />
  </g>
);

const cenas = {
  praia: (id: string) => {
    const p = pistaPorIdA(id);
    return (
      <>
        <defs>
          <linearGradient id={`ceu-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={clarear(p.corCeu, 0.25)} />
            <stop offset="1" stopColor={hex(p.corCeu)} />
          </linearGradient>
        </defs>
        <rect width="320" height="110" fill={`url(#ceu-${id})`} />
        {/* sol */}
        <circle cx="262" cy="26" r="13" fill="#fff3c4" opacity="0.95" />
        <circle cx="262" cy="26" r="20" fill="#ffe9a3" opacity="0.25" />
        {/* oceano */}
        <rect x="0" y="46" width="320" height="20" fill={hex(p.corChao)} />
        <g stroke={clarear(p.corChao, 0.45)} strokeWidth="1.4" opacity="0.7">
          <path d="M10 52 h26 M60 55 h22 M110 51 h30 M170 56 h24 M225 52 h28 M280 55 h26" />
        </g>
        {/* espuma na areia */}
        <rect x="0" y="64" width="320" height="4" fill="#f7f3e2" opacity="0.85" />
        {/* palmeira */}
        <g>
          <path d="M52 62 q-3 -18 2 -30" stroke="#8a5a33" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <g fill="#2f9e57">
            <ellipse cx="44" cy="28" rx="13" ry="4.6" transform="rotate(-28 44 28)" />
            <ellipse cx="63" cy="27" rx="13" ry="4.6" transform="rotate(22 63 27)" />
            <ellipse cx="49" cy="21" rx="12" ry="4.2" transform="rotate(-8 49 21)" />
            <ellipse cx="60" cy="33" rx="11" ry="4" transform="rotate(42 60 33)" />
          </g>
          <circle cx="55" cy="31" r="2.2" fill="#b97a3a" />
        </g>
        {/* gaivotas */}
        <g stroke="#ffffff" strokeWidth="1.6" fill="none" opacity="0.85">
          <path d="M120 22 q5 -5 10 0 q5 -5 10 0" />
          <path d="M170 14 q4 -4 8 0 q4 -4 8 0" />
        </g>
        <EstradaFaixa ceu={hex(p.corNevoa)} estrada={hex(p.corEstrada)} bordaA={hex(p.corBordaA)} bordaB={hex(p.corBordaB)} />
        {/* guarda-sol longe */}
        <g transform="translate(295 60)">
          <path d="M-9 4 q9 -12 18 0 z" fill="#e8556d" />
          <rect x="-0.8" y="3" width="1.6" height="7" fill="#b98a5a" />
        </g>
      </>
    );
  },
  deserto: (id: string) => {
    const p = pistaPorIdA(id);
    return (
      <>
        <defs>
          <linearGradient id={`ceu-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={clarear(p.corCeu, 0.2)} />
            <stop offset="1" stopColor={hex(p.corCeu)} />
          </linearGradient>
        </defs>
        <rect width="320" height="110" fill={`url(#ceu-${id})`} />
        {/* sol de deserto */}
        <circle cx="72" cy="24" r="15" fill="#ffdf8f" />
        <circle cx="72" cy="24" r="24" fill="#ffdf8f" opacity="0.2" />
        {/* dunas */}
        <path d="M0 52 q60 -16 130 -4 q90 12 190 -8 L320 66 L0 66 Z" fill={clarear(p.corChao, 0.18)} />
        <path d="M0 58 q80 -10 180 0 q70 7 140 -4 L320 66 L0 66 Z" fill={hex(p.corChao)} />
        {/* cacto */}
        <g transform="translate(238 44)" fill="#3e8f57">
          <rect x="-3.5" y="-20" width="7" height="24" rx="3.5" />
          <rect x="-13" y="-14" width="6" height="10" rx="3" />
          <rect x="-13" y="-14" width="12" height="5" rx="2.5" />
          <rect x="7" y="-10" width="6" height="9" rx="3" />
          <rect x="3" y="-10" width="10" height="5" rx="2.5" />
        </g>
        {/* pedras */}
        <g fill={escurecer(p.corChao, 0.25)}>
          <ellipse cx="36" cy="60" rx="9" ry="4.5" />
          <ellipse cx="150" cy="62" rx="7" ry="3.6" />
        </g>
        <EstradaFaixa ceu={hex(p.corNevoa)} estrada={hex(p.corEstrada)} bordaA={hex(p.corBordaA)} bordaB={hex(p.corBordaB)} />
      </>
    );
  },
  vulcao: (id: string) => {
    const p = pistaPorIdA(id);
    return (
      <>
        <defs>
          <linearGradient id={`ceu-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={escurecer(p.corCeu, 0.15)} />
            <stop offset="1" stopColor={hex(p.corCeu)} />
          </linearGradient>
          <linearGradient id={`lava-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffd23e" />
            <stop offset="1" stopColor={hex(p.corBordaA)} />
          </linearGradient>
        </defs>
        <rect width="320" height="110" fill={`url(#ceu-${id})`} />
        {/* cinzas */}
        <g fill="#c9b6b6" opacity="0.35">
          <circle cx="48" cy="20" r="1.6" />
          <circle cx="120" cy="12" r="1.3" />
          <circle cx="210" cy="24" r="1.5" />
          <circle cx="280" cy="16" r="1.2" />
        </g>
        {/* vulcão com cratera a arder */}
        <path d="M150 64 L200 6 L252 64 Z" fill={escurecer(p.corChao, 0.15)} />
        <path d="M188 18 q12 -6 24 0 l-6 10 h-12 z" fill={`url(#lava-${id})`} />
        {/* veios de lava */}
        <g stroke={hex(p.corBordaA)} strokeWidth="2.6" fill="none" opacity="0.95" strokeLinecap="round">
          <path d="M200 24 q-4 12 -10 20 q-2 6 -6 12" />
          <path d="M212 26 q6 12 10 22" />
        </g>
        <g stroke="#ffd23e" strokeWidth="1.2" fill="none" opacity="0.9">
          <path d="M202 26 q-2 10 -6 18" />
        </g>
        {/* brasas */}
        <g fill="#ff7a3c">
          <circle cx="176" cy="30" r="1.5" opacity="0.9" />
          <circle cx="226" cy="34" r="1.3" opacity="0.8" />
          <circle cx="204" cy="12" r="1.7" opacity="0.95" />
        </g>
        {/* chão de rocha */}
        <rect x="0" y="64" width="320" height="12" fill={hex(p.corChao)} />
        <g fill={clarear(p.corChao, 0.12)} opacity="0.8">
          <ellipse cx="60" cy="68" rx="12" ry="3" />
          <ellipse cx="150" cy="70" rx="10" ry="2.6" />
          <ellipse cx="260" cy="67" rx="13" ry="3.2" />
        </g>
        <EstradaFaixa ceu={hex(p.corNevoa)} estrada={hex(p.corEstrada)} bordaA={hex(p.corBordaA)} bordaB={hex(p.corBordaB)} />
      </>
    );
  },
} as const;

/** Cena mini de uma pista (cores REAIS do registo PISTAS). Decorativa, aria-hidden. */
export const ArtePista = memo(function ArtePista({ pistaId, className = "" }: { pistaId: PistaId; className?: string }) {
  const cena = (cenas as Record<string, (id: string) => ReactElement>)[pistaId] ?? cenas.praia;
  return (
    <svg
      viewBox="0 0 320 110"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      data-kart-arte={`pista:${pistaId}`}
      aria-hidden="true"
    >
      {cena(pistaId)}
    </svg>
  );
});

// ── Kart de perfil (silhueta por modelo, cor REAL do registo KARTS) ──
// palco 120×64; chão em y≈54
const ArteKartCorpo = ({ id }: { id: KartId }) => {
  const k = KARTS[id] ?? KARTS.viralata;
  const cor = hex(k.cor);
  const escuro = escurecer(k.cor, 0.32);
  const claro = clarear(k.cor, 0.35);
  // variações por modelo (silhuetas REAIS do produto — cada kart joga diferente)
  const baixo = id === "cupim";           // perfil aerodinâmico, mais comprido
  const robusto = id === "tanque";        // blindado, corpo largo
  const compacto = id === "foguetinho";   // pequeno, escape a arder
  const corpoY = baixo ? 36 : robusto ? 33 : 34;
  const corpoH = baixo ? 12 : robusto ? 17 : 14;
  return (
    <g>
      {/* sombra */}
      <ellipse cx="60" cy="55" rx="38" ry="4.5" fill="#000000" opacity="0.28" />
      {/* spoiler traseiro (cupim) */}
      {baixo && (
        <g>
          <rect x="16" y="30" width="20" height="3" rx="1.5" fill={escuro} />
          <rect x="24" y="33" width="3" height="7" fill={escuro} />
        </g>
      )}
      {/* barra anti-capotamento */}
      <path d={`M${baixo ? 30 : 33} ${corpoY} v-${robusto ? 13 : 11}`} stroke={escuro} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      {/* corpo */}
      <path
        d={`M22 ${corpoY + corpoH} q-2 -${corpoH} ${robusto ? 12 : 10} -${corpoH} h${baixo ? 62 : robusto ? 56 : 58} q${robusto ? 16 : 13} 0 ${robusto ? 18 : 15} ${corpoH} z`}
        fill={cor}
      />
      {/* topo do corpo + brilho */}
      <rect x={baixo ? 30 : 32} y={corpoY} width={baixo ? 62 : 58} height={robusto ? 6 : 5} rx={2.5} fill={claro} opacity={0.85} />
      {/* nariz + faróis */}
      <path d={`M${baixo ? 92 : 90} ${corpoY + 3} q10 2 14 ${corpoH - 3} l-14 2 z`} fill={claro} />
      <circle cx={baixo ? 100 : 98} cy={corpoY + 7} r="2.1" fill="#fff4c2" />
      <circle cx={baixo ? 96 : 94} cy={corpoY + 9} r="1.5" fill="#ffe08a" />
      {/* blindagem (tanque — placas reais do produto: −golpes) */}
      {robusto && (
        <g fill={escuro} opacity={0.9}>
          <rect x="40" y={corpoY + 7} width="16" height="3.4" rx="1.7" />
          <rect x="60" y={corpoY + 7} width="16" height="3.4" rx="1.7" />
        </g>
      )}
      {/* escape + chama (foguetinho — o rei das largadas) */}
      {compacto && (
        <g>
          <rect x="26" y={corpoY + 8} width="8" height="4" rx="2" fill={escuro} />
          <path d={`M26 ${corpoY + 10} q-7 0 -11 -1 q6 -3 11 -3 z`} fill="#ff9d3c" />
          <path d={`M26 ${corpoY + 10} q-5 1 -9 1 q4 -2.4 9 -2.4 z`} fill="#ffd23e" />
        </g>
      )}
      {/* piloto: tronco + capacete */}
      <g>
        <rect x={baixo ? 40 : 42} y={corpoY - (robusto ? 12 : 10)} width="9" height={robusto ? 13 : 11} rx="4" fill={escuro} />
        <circle cx={baixo ? 44.5 : 46.5} cy={corpoY - (robusto ? 15 : 13)} r={robusto ? 7 : 6.2} fill="#f1f5f9" />
        <path d={`M${baixo ? 48.5 : 50.5} ${corpoY - (robusto ? 15 : 13)} a${robusto ? 7 : 6.2} ${robusto ? 7 : 6.2} 0 0 1 -6 6 l0 -${robusto ? 8 : 7} q3 -1.6 6 1 z`} fill="#334155" />
        <circle cx={baixo ? 47 : 49} cy={corpoY - (robusto ? 15 : 13)} r="1.7" fill={cor} />
      </g>
      {/* rodas */}
      <g>
        <circle cx="34" cy="49" r={robusto ? 9.5 : 8.5} fill="#1c1f26" />
        <circle cx="34" cy="49" r={robusto ? 4.6 : 4} fill="#8a92a3" />
        <circle cx="84" cy="49" r={robusto ? 9.5 : 8.5} fill="#1c1f26" />
        <circle cx="84" cy="49" r={robusto ? 4.6 : 4} fill="#8a92a3" />
      </g>
      {/* para-lamas */}
      <path d={`M26 44 a9 9 0 0 1 16 0`} stroke={escuro} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d={`M76 44 a9 9 0 0 1 16 0`} stroke={escuro} strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  );
};

/** Kart de perfil para a garagem (cor + silhueta REAIS do registo KARTS). Decorativo, aria-hidden. */
export const ArteKart = memo(function ArteKart({ kartId, className = "" }: { kartId: KartId; className?: string }) {
  return (
    <svg
      viewBox="0 0 120 64"
      preserveAspectRatio="xMidYMid meet"
      className={className}
      data-kart-arte={`kart:${kartId}`}
      aria-hidden="true"
    >
      <ArteKartCorpo id={kartId} />
    </svg>
  );
});
