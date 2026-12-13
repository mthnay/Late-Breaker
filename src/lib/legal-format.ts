/**
 * Legal pages (privacy notice, cookie policy) as stored in the legal_docs table and edited in /admin/legal.
 * Texts may use {company}, {address} and {email}, filled from the settings. A [[ … ]] part is left out
 * when a value inside it is empty, e.g. "{company}[[ ({address})]]".
 * Body: "## Heading" starts a section, lines starting with "- " are a list, other blocks are paragraphs.
 */

export type LegalKind = "privacy" | "cookies";
export const LEGAL_KINDS: readonly LegalKind[] = ["privacy", "cookies"];

export type LegalDoc = {
  title: string;
  intro: string;
  sections: { heading: string; paragraphs?: string[]; items?: string[] }[];
};

export type LegalContext = { company: string; address: string; email: string };

const TOKEN = /\{(company|address|email)\}/g;

/** Fills the placeholders; optional [[ … ]] parts go away when one of their values is empty. */
export function fillLegal(text: string, ctx: LegalContext): string {
  return text
    .replace(/\[\[([\s\S]*?)\]\]/g, (_, part: string) => {
      const used = [...part.matchAll(TOKEN)].map((m) => m[1] as keyof LegalContext);
      return used.every((k) => ctx[k]) ? part : "";
    })
    .replace(TOKEN, (_, k: keyof LegalContext) => ctx[k]);
}

/** Splits a body into sections. Text before the first heading becomes an untitled first section. */
export function parseLegalBody(body: string): LegalDoc["sections"] {
  const sections: LegalDoc["sections"] = [];
  let current: LegalDoc["sections"][number] | null = null;
  for (const block of body.replace(/\r\n/g, "\n").split(/\n\s*\n/)) {
    const text = block.trim();
    if (!text) continue;
    if (text.startsWith("## ")) {
      const [heading, ...rest] = text.split("\n");
      current = { heading: heading.slice(3).trim() };
      sections.push(current);
      if (rest.length === 0) continue;
      addBlock(current, rest.join("\n").trim());
      continue;
    }
    if (!current) {
      current = { heading: "" };
      sections.push(current);
    }
    addBlock(current, text);
  }
  return sections;
}

function addBlock(section: LegalDoc["sections"][number], text: string) {
  const lines = text.split("\n").map((l) => l.trim());
  if (lines.every((l) => l.startsWith("- "))) {
    section.items = [...(section.items ?? []), ...lines.map((l) => l.slice(2).trim())];
  } else {
    section.paragraphs = [...(section.paragraphs ?? []), lines.join(" ")];
  }
}

export function buildLegalDoc(parts: { title: string; intro: string; body: string }, ctx: LegalContext): LegalDoc {
  return {
    title: fillLegal(parts.title, ctx),
    intro: fillLegal(parts.intro, ctx),
    sections: parseLegalBody(fillLegal(parts.body, ctx)),
  };
}
