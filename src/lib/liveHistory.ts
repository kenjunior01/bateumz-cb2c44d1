import type { LeaderEntry } from "@/components/livegames/LiveLeaderboard";
import { escapeHtml } from "@/lib/html";

export type LiveSession = {
  code: string;
  startedAt: number;
  endedAt: number;
  durationSec: number;
  activeGame?: string;
  winners: { name: string; meta?: string; at: number }[];
  leaderboard: LeaderEntry[];
};

const KEY = "liveHistory";

export const readHistory = (): LiveSession[] => {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
};

export const writeHistory = (list: LiveSession[]) => {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 200))); } catch { /* noop */ }
};

export const appendHistory = (s: LiveSession) => {
  const all = readHistory();
  writeHistory([s, ...all]);
};

export const clearHistory = () => {
  try { localStorage.removeItem(KEY); } catch { /* noop */ }
};

/* ---------- Per-game aggregations ---------- */

export type GameAggregate = {
  game: string;
  plays: number;
  totalScore: number;
  uniquePlayers: number;
  topPlayers: { name: string; score: number; plays: number }[]; // sorted desc
  livesCount: number;
};

export const aggregateByGame = (sessions: LiveSession[]): GameAggregate[] => {
  const byGame = new Map<string, { plays: number; total: number; lives: Set<string>; players: Map<string, { score: number; plays: number }> }>();
  sessions.forEach((s) => {
    s.leaderboard.forEach((e) => {
      const g = e.game || "—";
      if (!byGame.has(g)) byGame.set(g, { plays: 0, total: 0, lives: new Set(), players: new Map() });
      const bucket = byGame.get(g)!;
      bucket.plays += 1;
      bucket.total += e.score;
      bucket.lives.add(s.code);
      const p = bucket.players.get(e.name) || { score: 0, plays: 0 };
      p.score += e.score; p.plays += 1;
      bucket.players.set(e.name, p);
    });
  });
  return Array.from(byGame.entries()).map(([game, b]) => ({
    game,
    plays: b.plays,
    totalScore: b.total,
    uniquePlayers: b.players.size,
    livesCount: b.lives.size,
    topPlayers: Array.from(b.players.entries())
      .map(([name, v]) => ({ name, score: v.score, plays: v.plays }))
      .sort((a, b) => b.score - a.score),
  })).sort((a, b) => b.plays - a.plays);
};

export const exportGameAggregateCSV = (aggregates: GameAggregate[]): string => {
  const header = "game,player,total_score,plays\n";
  const rows: string[] = [];
  aggregates.forEach((g) => {
    g.topPlayers.forEach((p) => {
      rows.push([
        `"${g.game.replace(/"/g, '""')}"`,
        `"${p.name.replace(/"/g, '""')}"`,
        p.score,
        p.plays,
      ].join(","));
    });
  });
  return header + rows.join("\n");
};

export const printGameAggregatePDF = (aggregates: GameAggregate[]) => {
  const w = window.open("", "_blank", "width=900,height=1100");
  if (!w) return;
  const html = `<!doctype html><html><head><meta charset="utf-8"/>
<title>Ranking por Jogo — Bateu</title>
<style>
  body{font-family:-apple-system,Segoe UI,Roboto,Inter,sans-serif;color:#0f172a;margin:32px;}
  h1{font-size:22px;margin:0 0 4px;}
  h2{font-size:15px;margin:24px 0 6px;border-bottom:1px solid #e2e8f0;padding-bottom:4px;}
  .meta{font-size:11px;color:#64748b;margin-bottom:12px;}
  table{width:100%;border-collapse:collapse;font-size:11px;margin-bottom:8px;}
  th,td{border:1px solid #e2e8f0;padding:6px 8px;text-align:left;}
  th{background:#f1f5f9;}
  .badge{display:inline-block;padding:2px 8px;border-radius:9999px;background:#10b98120;color:#059669;font-size:10px;font-weight:600;}
  .winner{background:#fef9c3;}
  @media print{ button{display:none;} }
</style></head><body>
<h1>Ranking agregado por Jogo — Bateu</h1>
<div class="meta">Gerado em ${new Date().toLocaleString("pt-PT")} · ${aggregates.length} jogo(s)</div>
<button onclick="window.print()" style="padding:8px 14px;border-radius:9999px;border:none;background:#10b981;color:white;font-weight:600;cursor:pointer;margin-bottom:16px;">Imprimir / Guardar como PDF</button>
${aggregates.map((g) => `
  <h2>${escapeHtml(g.game)} <span class="badge">${escapeHtml(g.plays)} jogadas · ${escapeHtml(g.uniquePlayers)} jogador(es) · ${escapeHtml(g.livesCount)} live(s)</span></h2>
  <table><thead><tr><th>#</th><th>Jogador</th><th>Pontuação total</th><th>Jogadas</th></tr></thead>
  <tbody>${g.topPlayers.map((p, i) => `
    <tr class="${i===0?"winner":""}"><td>${i+1}</td><td>${escapeHtml(p.name)}</td><td>${escapeHtml(p.score)}</td><td>${escapeHtml(p.plays)}</td></tr>`).join("")}
  ${g.topPlayers.length===0?'<tr><td colspan="4" style="text-align:center;color:#94a3b8;">Sem jogadores</td></tr>':''}</tbody></table>
`).join("")}
</body></html>`;
  w.document.write(html); w.document.close();
};

export const exportSessionsCSV = (sessions: LiveSession[]): string => {
  const header = "live_code,started_at,ended_at,duration_sec,active_game,player,score,game,played_at\n";
  const rows: string[] = [];
  sessions.forEach((s) => {
    if (s.leaderboard.length === 0) {
      rows.push([
        s.code, new Date(s.startedAt).toISOString(), new Date(s.endedAt).toISOString(),
        s.durationSec, s.activeGame || "", "", "", "", "",
      ].join(","));
    } else {
      s.leaderboard.forEach((e) => {
        rows.push([
          s.code,
          new Date(s.startedAt).toISOString(),
          new Date(s.endedAt).toISOString(),
          s.durationSec,
          s.activeGame || "",
          `"${(e.name || "").replace(/"/g, '""')}"`,
          e.score,
          `"${(e.game || "").replace(/"/g, '""')}"`,
          new Date(e.at).toISOString(),
        ].join(","));
      });
    }
  });
  return header + rows.join("\n");
};

export const downloadCSV = (filename: string, csv: string) => {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
};

/** Open a print-optimized window the user can save as PDF. */
export const printSessionsPDF = (sessions: LiveSession[]) => {
  const w = window.open("", "_blank", "width=900,height=1100");
  if (!w) return;
  const fmt = (n: number) => new Date(n).toLocaleString("pt-PT");
  const html = `<!doctype html><html><head><meta charset="utf-8"/>
<title>Histórico de Lives — Bateu</title>
<style>
  body{font-family:-apple-system,Segoe UI,Roboto,Inter,sans-serif;color:#0f172a;margin:32px;}
  h1{font-size:22px;margin:0 0 4px;}
  h2{font-size:15px;margin:24px 0 6px;border-bottom:1px solid #e2e8f0;padding-bottom:4px;}
  .meta{font-size:11px;color:#64748b;margin-bottom:12px;}
  table{width:100%;border-collapse:collapse;font-size:11px;margin-bottom:8px;}
  th,td{border:1px solid #e2e8f0;padding:6px 8px;text-align:left;}
  th{background:#f1f5f9;}
  .badge{display:inline-block;padding:2px 8px;border-radius:9999px;background:#10b98120;color:#059669;font-size:10px;font-weight:600;}
  .winner{background:#fef9c3;}
  @media print{ button{display:none;} }
</style></head><body>
<h1>Histórico de Lives — Bateu</h1>
<div class="meta">Gerado em ${fmt(Date.now())} · ${sessions.length} live(s)</div>
<button onclick="window.print()" style="padding:8px 14px;border-radius:9999px;border:none;background:#10b981;color:white;font-weight:600;cursor:pointer;margin-bottom:16px;">Imprimir / Guardar como PDF</button>
${sessions.map((s) => `
  <h2>Live ${escapeHtml(s.code)} <span class="badge">${escapeHtml(s.activeGame || "—")}</span></h2>
  <div class="meta">Início: ${escapeHtml(fmt(s.startedAt))} · Fim: ${escapeHtml(fmt(s.endedAt))} · Duração: ${escapeHtml(Math.round(s.durationSec/60))} min</div>
  ${s.winners.length ? `<div class="meta"><strong>Vencedores:</strong> ${s.winners.map((w) => `${escapeHtml(w.name)}${w.meta ? ` (${escapeHtml(w.meta)})` : ""}`).join(" · ")}</div>` : ""}
  <table><thead><tr><th>#</th><th>Jogador</th><th>Jogo</th><th>Pontos</th><th>Hora</th></tr></thead>
  <tbody>${[...s.leaderboard].sort((a,b)=>b.score-a.score).map((e,i)=>`
    <tr class="${i===0?"winner":""}"><td>${i+1}</td><td>${escapeHtml(e.name)}</td><td>${escapeHtml(e.game)}</td><td>${escapeHtml(e.score)}</td><td>${escapeHtml(fmt(e.at))}</td></tr>`).join("")}
  ${s.leaderboard.length===0?'<tr><td colspan="5" style="text-align:center;color:#94a3b8;">Sem participantes</td></tr>':''}</tbody></table>
`).join("")}
</body></html>`;
  w.document.write(html);
  w.document.close();
};
