import { describe, expect, it } from "vitest";
import { DESTINOS_RAIL, GRUPOS_NAV, MUNDOS, destinoAtual, destinoDe, entradasDoRole, grupoDaRota, notificacoesDoRole, painelDoRole, rotaAtiva, semNavGlobal } from "@/lib/navegacao";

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
    const destinos = GRUPOS_NAV.flatMap((g) => g.items.map(destinoDe));
    expect(destinos).toContain("/marketplace?tab=raffles");
    expect(new Set(destinos).size).toBe(destinos.length);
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

  it("sorteios e mercado partilham a rota sem acenderem os dois", () => {
    const todos = GRUPOS_NAV.flatMap((g) => g.items);
    const sorteios = todos.find((i) => i.query === "tab=raffles")!;
    const mercado = todos.find((i) => i.href === "/marketplace" && !i.query)!;
    expect(rotaAtiva("/marketplace", sorteios, "?tab=raffles")).toBe(true);
    expect(rotaAtiva("/marketplace", mercado, "?tab=raffles")).toBe(false);
    expect(rotaAtiva("/marketplace", sorteios, "")).toBe(false);
    expect(rotaAtiva("/marketplace", mercado, "")).toBe(true);
    const activos = (search: string) => todos.filter((i) => rotaAtiva("/marketplace", i, search)).length;
    expect(activos("")).toBe(1);
    expect(activos("?tab=raffles")).toBe(1);
    expect(rotaAtiva("/marketplace", sorteios, "?filter=cheap")).toBe(true);
    expect(rotaAtiva("/marketplace", mercado, "?filter=cheap")).toBe(false);
    expect(rotaAtiva("/marketplace", sorteios, "?xtab=raffles")).toBe(false);
    expect(activos("?filter=cheap")).toBe(1);
    expect(destinoAtual("/marketplace", "?filter=cheap")).toBe("/marketplace?tab=raffles");
    expect(destinoAtual("/marketplace", "?filter=new")).toBe("/marketplace");
    expect(destinoAtual("/leiloes", "")).toBe("/leiloes");
  });

  it("abre o mundo da página actual", () => {
    expect(grupoDaRota("/esports/brackets")).toBe("jogar");
    expect(grupoDaRota("/marketplace", "?tab=raffles")).toBe("ganhar");
    expect(grupoDaRota("/leiloes/x")).toBe("comprar");
    expect(grupoDaRota("/wallet")).toBe("conta");
    expect(grupoDaRota("/")).toBeNull();
    expect(MUNDOS.map((m) => m.id)).toEqual(["jogar", "ganhar", "comprar"]);
  });

  it("cada destino dos mundos e da conta tem descrição curta", () => {
    for (const g of GRUPOS_NAV.filter((g) => g.id !== "ajuda")) {
      for (const i of g.items) expect(i.descKey, i.href).toMatch(/^navd\./);
    }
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
