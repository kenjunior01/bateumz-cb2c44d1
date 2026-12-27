import { describe, expect, it } from "vitest";
import { restringirIframes } from "@/lib/html";
import { caminhoInternoSeguro, urlEmbedSegura, urlExternaSegura } from "@/lib/urlSegura";
import { getEmbedInfo } from "@/components/SocialVideoEmbed";

describe("caminhoInternoSeguro (?next= depois do login)", () => {
  it.each(["/", "/profile", "/raffle/abc?tab=2#top", "/dashboard/raffles"])("aceita %j", (valor) => {
    expect(caminhoInternoSeguro(valor)).toBe(valor);
  });

  it.each([
    "//evil.com",
    "/\\evil.com",
    "/%5Cevil.com".replace("%5C", "\\"),
    "\\\\evil.com",
    "https://evil.com",
    "javascript:alert(1)",
    "evil.com",
    "/\tevil",
    "",
    null,
    undefined,
    42,
  ])("recusa %j", (valor) => {
    expect(caminhoInternoSeguro(valor)).toBeNull();
  });

  it("nunca devolve um caminho que o browser resolva para outra origem", () => {
    for (const valor of ["/%2F%2Fevil.com", "/.//evil.com", "/..//evil.com"]) {
      const resultado = caminhoInternoSeguro(valor);
      if (resultado !== null) {
        expect(new URL(resultado, "https://bateu.online").origin).toBe("https://bateu.online");
      }
    }
  });
});

describe("urlExternaSegura (links escritos por utilizadores)", () => {
  it.each([
    ["https://instagram.com/bateu", "https://instagram.com/bateu"],
    ["http://example.com/a?b=1", "http://example.com/a?b=1"],
    ["  https://discord.gg/abc  ", "https://discord.gg/abc"],
    ["www.facebook.com/bateu", "https://www.facebook.com/bateu"],
  ])("aceita %j", (valor, esperado) => {
    expect(urlExternaSegura(valor)).toBe(esperado);
  });

  it.each([
    "javascript:alert(document.cookie)",
    "JavaScript:alert(1)",
    " javascript:alert(1)",
    "java\tscript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "javascript://tiktok.com/%0aalert(1)",
    "",
    null,
    {},
  ])("recusa %j", (valor) => {
    expect(urlExternaSegura(valor)).toBeNull();
  });
});

describe("urlEmbedSegura (iframe de transmissão)", () => {
  it("aceita players conhecidos em https", () => {
    expect(urlEmbedSegura("https://www.youtube.com/embed/abc")).toBe("https://www.youtube.com/embed/abc");
    expect(urlEmbedSegura("https://player.twitch.tv/?channel=x&parent=bateu.online")).not.toBeNull();
  });

  it.each([
    "javascript:alert(1)",
    "http://www.youtube.com/embed/abc",
    "https://youtube.com.evil.test/embed",
    "https://evil.test/?u=https://www.youtube.com/embed/abc",
  ])("recusa %j", (valor) => {
    expect(urlEmbedSegura(valor)).toBeNull();
  });
});

describe("getEmbedInfo (vídeos dos concursos)", () => {
  it("nunca enquadra um URL javascript: disfarçado de TikTok", () => {
    expect(getEmbedInfo("javascript://tiktok.com/%0aalert(1)")).toBeNull();
  });

  it("não aceita domínios que só contêm o nome da rede", () => {
    const info = getEmbedInfo("https://tiktok.com.evil.test/video/123");
    expect(info?.type).toBe("link");
  });

  it("converte links reconhecidos em embeds do próprio serviço", () => {
    expect(getEmbedInfo("https://www.youtube.com/watch?v=dQw4w9WgXcQ")?.embedUrl).toBe(
      "https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1",
    );
    expect(getEmbedInfo("https://www.tiktok.com/@x/video/1234567")?.embedUrl).toBe(
      "https://www.tiktok.com/embed/v2/1234567",
    );
  });
});

describe("restringirIframes (blog)", () => {
  it("não confunde um src escondido noutro atributo com o src real", () => {
    const html = `<iframe title="a src='https://www.youtube.com/embed/x'" src="https://evil.test/phish"></iframe>`;
    expect(restringirIframes(html)).toBe("");
  });

  it("recusa iframes com dois src ou com srcdoc", () => {
    expect(
      restringirIframes(`<iframe src="https://www.youtube.com/embed/x" src="https://evil.test"></iframe>`),
    ).toBe("");
    expect(
      restringirIframes(`<iframe src="https://www.youtube.com/embed/x" srcdoc="<script>alert(1)</script>"></iframe>`),
    ).toBe("");
  });

  it("mantém embeds legítimos com atributos comuns", () => {
    const html = `<iframe width="560" height="315" src="https://www.youtube-nocookie.com/embed/abc" allowfullscreen></iframe>`;
    expect(restringirIframes(html)).toBe(html);
  });
});
