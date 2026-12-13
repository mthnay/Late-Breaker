import { ImageResponse } from "next/og";
import { defaultLocale, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { site } from "@/lib/site";

export const alt = site.name;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Social share image (WhatsApp, LinkedIn, X...) for every page that does not set its own. */
export default async function OpenGraphImage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang = hasLocale(raw) ? raw : defaultLocale;
  const dict = await getDictionary(lang);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#060608",
          color: "white",
          position: "relative",
        }}
      >
        {/* Red diagonal slab */}
        <div
          style={{
            position: "absolute",
            top: 0,
            right: -160,
            width: 560,
            height: 630,
            background: "linear-gradient(180deg, #e10600, #8a0400)",
            transform: "skewX(-16deg)",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ display: "flex", gap: 6 }}>
            <div style={{ width: 22, height: 44, background: "#e10600", transform: "skewX(-20deg)" }} />
            <div style={{ width: 14, height: 44, background: "white", transform: "skewX(-20deg)" }} />
          </div>
          <div style={{ fontSize: 40, fontWeight: 800, fontStyle: "italic", textTransform: "uppercase", letterSpacing: -1 }}>
            {site.name}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Upper case in the page's language (Turkish i → İ), not with CSS, which would use English rules. */}
          <div style={{ fontSize: 26, color: "#ff5b4d", letterSpacing: 6, fontWeight: 700 }}>{dict.hero.eyebrow.toLocaleUpperCase(lang)}</div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 120, fontWeight: 800, fontStyle: "italic", lineHeight: 0.95, letterSpacing: -3 }}>
            <span>{dict.hero.titleTop.toLocaleUpperCase(lang)}</span>
            <span>{dict.hero.titleBottom.toLocaleUpperCase(lang)}</span>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
