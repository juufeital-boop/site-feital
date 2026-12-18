export type VideoEmbedInfo = {
  provider: "youtube" | "vimeo";
  id: string;
  embedUrl: string;
  autoplayEmbedUrl: string;
  defaultPoster?: string;
};

const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Parses a YouTube or Vimeo URL into an embeddable player configuration.
 * Returns null for non-embed URLs (e.g. Behance gallery links).
 */
export function parseVideoEmbed(rawUrl?: string): VideoEmbedInfo | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    url = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  const segments = url.pathname.split("/").filter(Boolean);

  // YouTube formats:
  // - youtube.com/watch?v=ID
  // - youtu.be/ID
  // - youtube.com/shorts/ID
  // - youtube.com/embed/ID or youtube-nocookie.com/embed/ID
  if (
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "youtube-nocookie.com" ||
    host === "youtu.be"
  ) {
    let id: string | null = null;
    if (host === "youtu.be") {
      id = segments[0] ?? null;
    } else if (url.pathname === "/watch") {
      id = url.searchParams.get("v");
    } else if (
      segments[0] === "embed" ||
      segments[0] === "shorts" ||
      segments[0] === "live"
    ) {
      id = segments[1] ?? null;
    }

    if (id && YOUTUBE_ID_RE.test(id)) {
      return {
        provider: "youtube",
        id,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
        autoplayEmbedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1`,
        defaultPoster: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      };
    }
  }

  // Vimeo formats:
  // - vimeo.com/123456789
  // - vimeo.com/123456789/privacyHash
  // - vimeo.com/channels/staffpicks/123456789
  // - player.vimeo.com/video/123456789?h=privacyHash
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const numericIdx = segments.findIndex((s) => /^\d+$/.test(s));
    if (numericIdx !== -1) {
      const id = segments[numericIdx];
      const nextSeg = segments[numericIdx + 1];
      const hashParam =
        url.searchParams.get("h") ||
        (nextSeg && /^[a-zA-Z0-9]+$/.test(nextSeg) ? nextSeg : null);
      const baseParams = new URLSearchParams();
      if (hashParam) baseParams.set("h", hashParam);
      baseParams.set("title", "0");
      baseParams.set("byline", "0");
      baseParams.set("portrait", "0");

      const autoplayParams = new URLSearchParams(baseParams);
      autoplayParams.set("autoplay", "1");

      return {
        provider: "vimeo",
        id,
        embedUrl: `https://player.vimeo.com/video/${id}?${baseParams.toString()}`,
        autoplayEmbedUrl: `https://player.vimeo.com/video/${id}?${autoplayParams.toString()}`,
      };
    }
  }

  return null;
}
