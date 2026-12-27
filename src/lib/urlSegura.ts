const BASE_INTERNA = "https://bateu.invalid";

const temCaracterDeControlo = (texto: string): boolean =>
  Array.from(texto).some((c) => {
    const codigo = c.charCodeAt(0);
    return codigo < 0x20 || codigo === 0x7f;
  });

/**
 * Caminho da própria app para redireccionar depois do login (?next=…).
 * Recusa "//host", "/\host", esquemas e caracteres de controlo — os browsers
 * tratam "\" como "/", por isso "/\evil.com" abria outro domínio.
 */
export function caminhoInternoSeguro(valor: unknown): string | null {
  if (typeof valor !== "string" || valor.length === 0 || valor.length > 2048) return null;
  if (!valor.startsWith("/") || valor.includes("\\") || temCaracterDeControlo(valor)) return null;
  try {
    const url = new URL(valor, BASE_INTERNA);
    if (url.origin !== BASE_INTERNA) return null;
    const caminho = url.pathname + url.search + url.hash;
    // "/.//evil.com" normaliza para "//evil.com", que o browser trata como outro host.
    if (caminho.startsWith("//") || new URL(caminho, BASE_INTERNA).origin !== BASE_INTERNA) return null;
    return caminho;
  } catch {
    return null;
  }
}

/**
 * URL externa escrita por utilizadores (redes sociais, links de stories,
 * vídeos…) antes de ir para href/src/window.open. Só http(s): "javascript:",
 * "data:" e afins executam código na origem da app. Sem esquema, assume https.
 */
export function urlExternaSegura(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const texto = valor.trim();
  if (!texto || temCaracterDeControlo(texto)) return null;
  const comEsquema = /^[a-z][a-z0-9+.-]*:/i.test(texto) ? texto : `https://${texto.replace(/^\/+/, "")}`;
  try {
    const url = new URL(comEsquema);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname) return null;
    return url.href;
  } catch {
    return null;
  }
}

const HOSTS_EMBED = [
  "youtube.com",
  "youtube-nocookie.com",
  "player.vimeo.com",
  "player.twitch.tv",
  "facebook.com",
  "player.kick.com",
];

/** URL de transmissão para <iframe>: só https e só players de vídeo conhecidos. */
export function urlEmbedSegura(valor: unknown): string | null {
  const url = urlExternaSegura(valor);
  if (!url) return null;
  const { protocol, hostname } = new URL(url);
  if (protocol !== "https:") return null;
  const host = hostname.toLowerCase();
  return HOSTS_EMBED.some((h) => host === h || host.endsWith(`.${h}`)) ? url : null;
}

/** Abre uma URL externa num separador novo sem dar acesso a window.opener. */
export function abrirUrlExterna(valor: unknown): boolean {
  const url = urlExternaSegura(valor);
  if (!url) return false;
  window.open(url, "_blank", "noopener,noreferrer");
  return true;
}
