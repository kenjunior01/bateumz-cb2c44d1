import { describe, expect, it } from "vitest";
import { DESTINOS_RAIL, GRUPOS_NAV, entradasDoRole, notificacoesDoRole, painelDoRole, rotaAtiva, semNavGlobal } from "@/lib/navegacao";

describe("navegação partilhada", () => {
  it("leva cada tipo de conta ao painel que o ProtectedRoute aceita", () => {
    expect(painelDoRole("admin")).toBe("/admin");
    expect(painelDoRole("superadmin")).toBe("/admin");
    expect(painelDoRole("business")).toBe("/dashboard");
    expect(painelDoRole("regional_manager")).toBe("/regional-panel");
    expect(painelDoRole("user")).toBe("/profile");
    expect(painelDoRole(null)).toBe("/profile");
  });

  it("só a empresa tem centro de notificações no painel", () => {
    expect(notificacoesDoRole("business")).toBe("/dashboard/notifications");
    expect(notificacoesDoRole("regional_manager")).toBe("/regional-panel");
    expect(notificacoesDoRole("admin")).toBe("/admin");
  });

  it("criar sorteio aparece só para empresas", () => {
    const hrefs = (role: string) => entradasDoRole(role).map((e) => e.href);
    expect(hrefs("business")).toContain("/dashboard/raffles/create");
    for (const role of ["user", "admin", "superadmin", "regional_manager"]) {
      expect(hrefs(role)).not.toContain("/dashboard/raffles/create");
    }
    const publicos = GRUPOS_NAV.flatMap((g) => g.items.map((i) => i.href));
    expect(publicos).not.toContain("/dashboard/raffles/create");
  });

  it("todas as áreas do produto têm entrada no catálogo", () => {
    const hrefs = GRUPOS_NAV.flatMap((g) => g.items.map((i) => i.href));
    for (const area of ["/marketplace", "/leiloes", "/prestacoes", "/alienacao", "/concursos", "/instant-win", "/jogos", "/lives", "/tournaments", "/esports", "/ligas", "/desporto", "/wallet", "/suporte"]) {
      expect(hrefs).toContain(area);
    }
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(DESTINOS_RAIL.length).toBeLessThanOrEqual(7);
  });

  it("acende o destino certo sem confundir prefixos", () => {
    const mercado = DESTINOS_RAIL.find((d) => d.href === "/marketplace")!;
    expect(rotaAtiva("/raffle/abc", mercado)).toBe(true);
    expect(rotaAtiva("/prestacoes/catalogo", mercado)).toBe(true);
    expect(rotaAtiva("/", DESTINOS_RAIL[0])).toBe(true);
    expect(rotaAtiva("/jogos", DESTINOS_RAIL[0])).toBe(false);
    expect(rotaAtiva("/lives-agora", { href: "/lives" })).toBe(false);
  });

  it("esconde as barras globais só onde há navegação própria", () => {
    for (const p of ["/dashboard", "/dashboard/raffles", "/admin/users", "/login", "/palco/1", "/overlay/live/1", "/lives/overlay", "/empresa/42"]) {
      expect(semNavGlobal(p)).toBe(true);
    }
    for (const p of ["/", "/empresas", "/jogos", "/leiloes", "/lives", "/wallet", "/administracao-publica"]) {
      expect(semNavGlobal(p)).toBe(false);
    }
  });
});
