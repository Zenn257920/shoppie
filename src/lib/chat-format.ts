/**
 * Safe lightweight formatting for Shoppie AI chat replies
 * (2026-12-19). Parses a tiny markdown subset — **bold**,
 * "- " / "• " list lines, [label](url) and bare URLs — into
 * plain data the widget renders as React nodes. No HTML is
 * ever produced, so agent/Gemini text cannot inject markup.
 * Links are allowed only for http(s) or same-site paths;
 * anything else (javascript:, data:, …) renders as plain text.
 */

export type ChatInline =
  | { type: "text"; text: string }
  | { type: "bold"; text: string }
  | { type: "link"; text: string; href: string };

export type ChatBlock =
  | { type: "paragraph"; lines: ChatInline[][] }
  | { type: "list"; items: ChatInline[][] };

const SHOP_ORIGIN = "https://shoppie.kaunghtetzanthar.com";

/** Normalise a link target, or null when it is not safe to link. */
export function safeHref(raw: string): string | null {
  const href = raw.trim().replace(/[),.;]+$/, "");
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  if (href.startsWith(SHOP_ORIGIN)) {
    return href.slice(SHOP_ORIGIN.length) || "/";
  }
  if (/^https?:\/\/[^\s]+$/i.test(href)) return href;
  return null;
}

const INLINE_RE =
  /(\*\*[^*]+\*\*)|(\[[^\]]+\]\([^)\s]+\))|(https?:\/\/[^\s]+)/g;

export function parseInline(line: string): ChatInline[] {
  const out: ChatInline[] = [];
  let last = 0;
  for (const match of line.matchAll(INLINE_RE)) {
    const index = match.index ?? 0;
    if (index > last) out.push({ type: "text", text: line.slice(last, index) });
    const token = match[0];
    if (token.startsWith("**")) {
      out.push({ type: "bold", text: token.slice(2, -2) });
    } else if (token.startsWith("[")) {
      const close = token.indexOf("](");
      const label = token.slice(1, close);
      const href = safeHref(token.slice(close + 2, -1));
      out.push(
        href ? { type: "link", text: label, href } : { type: "text", text: label },
      );
    } else {
      const href = safeHref(token);
      // Bare URL: never show the raw address — a short label instead.
      out.push(
        href
          ? { type: "link", text: href.startsWith("/") ? "ကြည့်ရန်" : "Link", href }
          : { type: "text", text: token },
      );
    }
    last = index + token.length;
  }
  if (last < line.length) out.push({ type: "text", text: line.slice(last) });
  return out.filter((t) => t.type !== "text" || t.text.length > 0);
}

export function parseChat(text: string): ChatBlock[] {
  const blocks: ChatBlock[] = [];
  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    const item = line.match(/^(?:[-•*]|\d+[.)])\s+(.*)$/);
    if (item) {
      const last = blocks[blocks.length - 1];
      if (last?.type === "list") last.items.push(parseInline(item[1]));
      else blocks.push({ type: "list", items: [parseInline(item[1])] });
    } else {
      const last = blocks[blocks.length - 1];
      if (last?.type === "paragraph") last.lines.push(parseInline(line));
      else blocks.push({ type: "paragraph", lines: [parseInline(line)] });
    }
  }
  return blocks;
}
