import { describe, expect, it } from "vitest";
import { csvCell } from "@/lib/csv";
import { escapeHtml, restringirIframes, sanitizeCss, serializeJsonLd } from "@/lib/html";

describe("selected report security fixes", () => {
  it.each(["=2+2", "+SUM(A1:A2)", "-2+3", "@cmd", "\t=2+2", "  =2+2", "\uFEFF@cmd"])(
    "neutralizes spreadsheet formula %j",
    (value) => {
      expect(csvCell(value)).toBe(`"'${value.replace(/"/g, '""')}"`);
    },
  );

  it("preserves numeric values and quotes CSV delimiters", () => {
    expect(csvCell(-5)).toBe('"-5"');
    expect(csvCell('Name, "quoted"\nnext')).toBe('"Name, ""quoted""\nnext"');
  });

  it("escapes every HTML text delimiter", () => {
    expect(escapeHtml(`<img src=x onerror="alert('x')"> & more`)).toBe(
      "&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt; &amp; more",
    );
  });

  it("serializes JSON-LD without a literal script-closing tag", () => {
    const serialized = serializeJsonLd({ headline: '</script><img src=x onerror="alert(1)">' });
    expect(serialized).not.toContain("<");
    expect(JSON.parse(serialized).headline).toBe('</script><img src=x onerror="alert(1)">');
  });

  it("strips CSS that would break out of a style tag", () => {
    const cleaned = sanitizeCss('body{color:red}</style><script>alert(1)</script>@import url("https://evil.test/x.css"); background:url(javascript:alert(1));');
    expect(cleaned.toLowerCase()).not.toContain("</style");
    expect(cleaned.toLowerCase()).not.toContain("<script");
    expect(cleaned.toLowerCase()).not.toContain("@import");
    expect(cleaned.toLowerCase()).not.toContain("javascript");
    expect(cleaned).toContain("body{color:red}");
  });

  it("keeps trusted video iframes and drops unknown ones", () => {
    const html = '<p>ok</p><iframe src="https://www.youtube.com/embed/abc"></iframe><iframe src="https://evil.test/x"></iframe>';
    const cleaned = restringirIframes(html);
    expect(cleaned).toContain("youtube.com/embed/abc");
    expect(cleaned).not.toContain("evil.test");
    expect(cleaned).toContain("<p>ok</p>");
  });
});
