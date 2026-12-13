/** Recognises YouTube and Vimeo links and turns them into privacy-friendly embed URLs. */

export type Video = { provider: "youtube" | "vimeo" | "instagram"; id: string; embed: string; thumb: string | null; vertical?: boolean };

export function parseVideo(url: string): Video | null {
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  let yt: string | null = null;
  if (host === "youtu.be") yt = u.pathname.slice(1);
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    yt = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1] ?? null;
  }
  if (yt && /^[\w-]{11}$/.test(yt)) {
    return {
      provider: "youtube",
      vertical: u.pathname.startsWith("/shorts/"),
      id: yt,
      embed: `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`,
      thumb: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`,
    };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = u.pathname.match(/(\d{6,12})/)?.[1];
    if (id) return { provider: "vimeo", id, embed: `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1`, thumb: null };
  }
  if (host === "instagram.com") {
    // Posts and reels; embedded with Instagram's own player page, loaded only after a click.
    const m = u.pathname.match(/^\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([\w-]{5,40})/);
    if (m) {
      const kind = m[1] === "p" ? "p" : "reel";
      return { provider: "instagram", id: m[2], embed: `https://www.instagram.com/${kind}/${m[2]}/embed/`, thumb: null, vertical: true };
    }
  }
  return null;
}
