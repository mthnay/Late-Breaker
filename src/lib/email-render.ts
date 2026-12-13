import { parseRich, type Inline } from "./post-format";

/**
 * Turns panel text (the news format: paragraphs, ## subheadings, lists, > quotes, **bold**, [links](…))
 * into an e-mail: simple inline-styled HTML that mail clients show the same way, plus a plain-text part.
 * No server dependencies, so it is unit tested.
 */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Links inside the site ("/tr/f1") become absolute, since an e-mail has no site to be relative to. */
const absolute = (href: string, siteUrl: string) => (href.startsWith("/") ? `${siteUrl.replace(/\/$/, "")}${href}` : href);

function inlineHtml(parts: Inline[], siteUrl: string) {
  return parts
    .map((p) =>
      p.t === "bold"
        ? `<strong>${esc(p.text)}</strong>`
        : p.t === "link"
          ? `<a href="${esc(absolute(p.href, siteUrl))}" style="color:#e10600">${esc(p.text)}</a>`
          : esc(p.text),
    )
    .join("");
}

function inlineText(parts: Inline[], siteUrl: string) {
  return parts.map((p) => (p.t === "link" ? `${p.text} (${absolute(p.href, siteUrl)})` : p.text)).join("");
}

export function richToEmail(body: string, siteUrl: string): { html: string; text: string } {
  const html: string[] = [];
  const text: string[] = [];
  for (const b of parseRich(body)) {
    if (b.t === "h") {
      html.push(`<h2 style="font-size:18px;margin:28px 0 8px;color:#0f172a">${esc(b.text)}</h2>`);
      text.push(b.text.toUpperCase());
    } else if (b.t === "p") {
      html.push(`<p style="margin:0 0 16px;line-height:1.6">${b.lines.map((l) => inlineHtml(l, siteUrl)).join("<br>")}</p>`);
      text.push(b.lines.map((l) => inlineText(l, siteUrl)).join("\n"));
    } else if (b.t === "quote") {
      html.push(
        `<blockquote style="margin:0 0 16px;padding:4px 0 4px 14px;border-left:3px solid #e10600;color:#475569">${b.lines.map((l) => inlineHtml(l, siteUrl)).join("<br>")}</blockquote>`,
      );
      text.push(b.lines.map((l) => `> ${inlineText(l, siteUrl)}`).join("\n"));
    } else {
      const tag = b.t;
      html.push(`<${tag} style="margin:0 0 16px;padding-left:22px;line-height:1.6">${b.items.map((i) => `<li>${inlineHtml(i, siteUrl)}</li>`).join("")}</${tag}>`);
      text.push(b.items.map((i, n) => `${tag === "ol" ? `${n + 1}.` : "-"} ${inlineText(i, siteUrl)}`).join("\n"));
    }
  }
  return { html: html.join("\n"), text: text.join("\n\n") };
}

export type EmailFrame = { siteName: string; siteUrl: string; optOutUrl: string; optOutLabel: string; reason: string };

/** The whole message: site name on top, the text, then why they get it and the personal opt-out link. */
export function campaignEmail(subject: string, body: string, f: EmailFrame): { html: string; text: string } {
  const inner = richToEmail(body, f.siteUrl);
  const html = `<!doctype html><html><body style="margin:0;background:#f1f5f9">
<div style="max-width:600px;margin:0 auto;padding:24px 16px;font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;color:#0f172a">
  <div style="background:#0b0b0f;color:#fff;padding:18px 24px;font-weight:800;font-style:italic;letter-spacing:.06em;text-transform:uppercase">${esc(f.siteName)}<span style="color:#e10600"> ///</span></div>
  <div style="background:#fff;padding:28px 24px">
    <h1 style="font-size:22px;line-height:1.3;margin:0 0 20px">${esc(subject)}</h1>
    ${inner.html}
  </div>
  <p style="color:#64748b;font-size:12px;line-height:1.6;margin:16px 4px">${esc(f.reason)}<br><a href="${esc(f.optOutUrl)}" style="color:#64748b">${esc(f.optOutLabel)}</a></p>
</div></body></html>`;
  const text = [subject, "", inner.text, "", "—", f.reason, `${f.optOutLabel}: ${f.optOutUrl}`].join("\n");
  return { html, text };
}
