import Link from "next/link";
import { Fragment } from "react";
import { parseRich, type Inline } from "@/lib/post-format";

/**
 * News text: paragraphs, ## subheadings, lists, > quotes, **bold** and [links](…).
 * Rendered as React elements (never as HTML), so typed text cannot inject markup.
 * Used on the site and in the editor preview, so both look the same.
 */
export function RichText({ text, className = "" }: { text: string; className?: string }) {
  const blocks = parseRich(text);
  return (
    <div className={`space-y-5 text-lg leading-8 text-white/75 ${className}`}>
      {blocks.map((b, i) => {
        switch (b.t) {
          case "h":
            return (
              <h2 key={i} className="display pt-4 text-3xl text-white sm:text-4xl">
                {b.text}
              </h2>
            );
          case "ul":
          case "ol": {
            const List = b.t;
            return (
              <List key={i} className={`space-y-2 pl-6 ${b.t === "ul" ? "list-disc marker:text-brand-500" : "list-decimal marker:font-bold marker:text-brand-500"}`}>
                {b.items.map((item, j) => (
                  <li key={j}>
                    <Inlines items={item} />
                  </li>
                ))}
              </List>
            );
          }
          case "quote":
            return (
              <blockquote key={i} className="border-l-4 border-brand-600 bg-white/[0.04] py-3 pr-4 pl-5 text-xl text-white/85 italic">
                <Lines lines={b.lines} />
              </blockquote>
            );
          default:
            return (
              <p key={i}>
                <Lines lines={b.lines} />
              </p>
            );
        }
      })}
    </div>
  );
}

function Lines({ lines }: { lines: Inline[][] }) {
  return lines.map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      <Inlines items={line} />
    </Fragment>
  ));
}

function Inlines({ items }: { items: Inline[] }) {
  return items.map((x, i) => {
    if (x.t === "bold")
      return (
        <strong key={i} className="font-semibold text-white">
          {x.text}
        </strong>
      );
    if (x.t === "link")
      return x.href.startsWith("/") ? (
        <Link key={i} href={x.href} className="font-medium text-brand-500 underline underline-offset-4 hover:text-white">
          {x.text}
        </Link>
      ) : (
        <a key={i} href={x.href} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-brand-500 underline underline-offset-4 hover:text-white">
          {x.text}
        </a>
      );
    return <Fragment key={i}>{x.text}</Fragment>;
  });
}
