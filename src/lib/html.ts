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

/** Drop blog iframes whose src is not a known video embed host. */
export const restringirIframes = (html: string): string =>
  html.replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>|<iframe\b[^>]*\/?>/gi, (tag) => {
    const src = tag.match(/\ssrc\s*=\s*["']([^"']+)["']/i)?.[1] ?? "";
    return IFRAME_SRC_OK.test(src) ? tag : "";
  });
