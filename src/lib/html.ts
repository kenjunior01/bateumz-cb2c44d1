/** Escape dynamic text before interpolating it into an HTML report. */
export const escapeHtml = (value: unknown): string =>
  String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]!);

/** Keep JSON-LD valid while preventing an HTML parser from closing its script. */
export const serializeJsonLd = (value: unknown): string =>
  JSON.stringify(value).replace(/</g, "\\u003c");

/**
 * Regional branding CSS is injected into a <style> tag. Strip sequences that
 * would break out of that tag or execute script, while keeping ordinary rules.
 */
export const sanitizeCss = (css: unknown): string =>
  String(css ?? "")
    .replace(/<\/style/gi, "")
    .replace(/<script/gi, "")
    .replace(/expression\s*\(/gi, "")
    .replace(/javascript\s*:/gi, "")
    .replace(/@import/gi, "")
    .replace(/@charset/gi, "")
    .replace(/behavior\s*:/gi, "")
    .replace(/-moz-binding/gi, "")
    .replace(/url\s*\(\s*['"]?\s*javascript/gi, "url(");

const IFRAME_SRC_OK =
  /^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com|player\.vimeo\.com)\//i;

/**
 * Real src of an <iframe ...> opening tag, read attribute by attribute so a
 * "src=" hidden inside another attribute's value is not mistaken for it.
 * Returns null when there is no single src or when srcdoc is present.
 */
const srcDoIframe = (tag: string): string | null => {
  const srcs: string[] = [];
  let i = "<iframe".length;
  while (i < tag.length) {
    while (i < tag.length && /\s/.test(tag[i])) i++;
    if (i >= tag.length || tag[i] === ">" || tag.startsWith("/>", i)) break;
    let nome = "";
    while (i < tag.length && !/[\s=>]/.test(tag[i]) && !tag.startsWith("/>", i)) nome += tag[i++];
    while (i < tag.length && /\s/.test(tag[i])) i++;
    let valor = "";
    if (tag[i] === "=") {
      i++;
      while (i < tag.length && /\s/.test(tag[i])) i++;
      const aspa = tag[i];
      if (aspa === '"' || aspa === "'") {
        const fim = tag.indexOf(aspa, i + 1);
        if (fim < 0) return null;
        valor = tag.slice(i + 1, fim);
        i = fim + 1;
      } else {
        while (i < tag.length && !/[\s>]/.test(tag[i])) valor += tag[i++];
      }
    }
    if (!nome) {
      i++;
      continue;
    }
    const chave = nome.toLowerCase();
    if (chave === "srcdoc") return null;
    if (chave === "src") srcs.push(valor);
  }
  return srcs.length === 1 ? srcs[0] : null;
};

/** Drop blog iframes whose src is not a known video embed host. */
export const restringirIframes = (html: string): string =>
  html.replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>|<iframe\b[^>]*\/?>/gi, (tag) => {
    const src = srcDoIframe(tag);
    return src !== null && IFRAME_SRC_OK.test(src) ? tag : "";
  });
