import { useCallback, useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { parseVideoEmbed } from "@/lib/videoEmbed";
import {
  estimateCanvasItemHeight,
  resolveLocalizedText,
  sortCanvasItemsForMobile,
  type CanvasConfig,
  type CanvasItem,
} from "@/types/project";
import { Reveal } from "./Reveal";

type CanvasItemViewProps = {
  item: CanvasItem;
  pageFrameless?: boolean;
  onOpen?: (src: string, alt: string) => void;
  language: string;
  /** Set false inside the drag/resize editor so iframes don't steal pointer events */
  interactive?: boolean;
  /** When set (desktop proportional canvas), scales text proportionally so line breaks never wrap differently across screen widths */
  canvasWidth?: number;
};

const VideoItemView = ({
  item,
  frameless,
  caption,
  interactive,
}: {
  item: CanvasItem;
  frameless?: boolean;
  caption: string;
  interactive: boolean;
}) => {
  const { t } = useTranslation();
  const [isPlaying, setIsPlaying] = useState(false);
  const embed = parseVideoEmbed(item.href);

  // 1. Direct uploaded video file
  if (item.src) {
    return (
      <figure
        className={cn(
          "w-full overflow-hidden",
          !frameless && "rounded-2xl border-2 border-ink",
        )}
      >
        <video
          src={item.src}
          poster={item.poster}
          controls={interactive}
          preload="metadata"
          className="block h-auto w-full bg-ink/5"
        />
        {caption && (
          <figcaption
            className={cn(
              "px-4 py-2.5 text-[11px] font-bold uppercase tracking-[1px]",
              !frameless && "border-t-2 border-ink bg-cream",
            )}
          >
            {caption}
          </figcaption>
        )}
      </figure>
    );
  }

  // 2. YouTube / Vimeo inline embed
  if (embed) {
    const posterSrc = item.poster || embed.defaultPoster;
    const showIframe = interactive && (isPlaying || !posterSrc);

    return (
      <figure
        className={cn(
          "w-full overflow-hidden",
          !frameless && "rounded-2xl border-2 border-ink",
        )}
      >
        {showIframe ? (
          <div className="relative aspect-video w-full bg-ink">
            <iframe
              src={isPlaying ? embed.autoplayEmbedUrl : embed.embedUrl}
              title={caption || `${embed.provider} video`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute inset-0 h-full w-full border-0"
            />
          </div>
        ) : (
          <button
            type="button"
            disabled={!interactive}
            onClick={() => interactive && setIsPlaying(true)}
            aria-label={caption || `Play ${embed.provider} video`}
            className="group relative block aspect-video w-full overflow-hidden bg-ink text-left"
          >
            {posterSrc ? (
              <img
                src={posterSrc}
                alt={caption}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-ink/90 text-xs font-bold uppercase tracking-[1px] text-cream/70">
                {embed.provider} video
              </div>
            )}
            <span className="absolute inset-0 flex items-center justify-center bg-ink/30">
              <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-cream bg-blue text-cream transition-transform duration-300 group-hover:scale-110 md:h-20 md:w-20">
                <Play className="ml-1 size-6 fill-current md:size-8" />
              </span>
            </span>
            {!interactive && (
              <span className="absolute left-3 top-3 rounded-full bg-ink/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.8px] text-cream">
                embed {embed.provider}
              </span>
            )}
          </button>
        )}
        {caption && (
          <figcaption
            className={cn(
              "px-4 py-2.5 text-[11px] font-bold uppercase tracking-[1px]",
              !frameless && "border-t-2 border-ink bg-cream",
            )}
          >
            {caption}
          </figcaption>
        )}
      </figure>
    );
  }

  // 3. Fallback external link (e.g. Behance)
  return (
    <a
      href={item.href || "#"}
      target="_blank"
      rel="noreferrer"
      aria-label={t("contact.newTab")}
      className={cn(
        "group relative block w-full overflow-hidden transition-transform duration-300 ease-out hover:-translate-y-1 hover:-rotate-1 hover:shadow-[6px_6px_0_0_theme(colors.ink)]",
        !frameless && "rounded-2xl border-2 border-ink",
      )}
    >
      {item.poster ? (
        <img
          src={item.poster}
          alt={caption}
          loading="lazy"
          className="block h-auto w-full transition-transform duration-500 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex aspect-video w-full items-center justify-center bg-ink/10 text-xs font-bold uppercase tracking-[1px] text-ink/60">
          Cole um link do YouTube, Vimeo ou vídeo externo
        </div>
      )}
      <span className="absolute inset-0 flex items-center justify-center bg-ink/30">
        <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-cream bg-blue text-cream transition-transform duration-300 group-hover:scale-110 md:h-20 md:w-20">
          <Play className="ml-1 size-6 fill-current md:size-8" />
        </span>
      </span>
      {caption && (
        <span className="absolute inset-x-0 bottom-0 bg-ink/70 px-4 py-2 text-[11px] font-bold uppercase tracking-[1px] text-cream">
          {caption}
        </span>
      )}
    </a>
  );
};

export const CanvasItemView = ({
  item,
  pageFrameless,
  onOpen,
  language,
  interactive = true,
  canvasWidth,
}: CanvasItemViewProps) => {
  const { t } = useTranslation();
  const frameless = item.frameless ?? pageFrameless;
  const caption = resolveLocalizedText(item.caption, language);

  let content: React.ReactNode = null;

  if (item.type === "text") {
    const heading = resolveLocalizedText(item.heading, language);
    const body = resolveLocalizedText(item.body, language);
    const alignClass =
      item.align === "center"
        ? "text-center"
        : item.align === "right"
          ? "text-right"
          : "text-left";
    const scale = canvasWidth && canvasWidth > 0 ? canvasWidth / 1200 : null;
    content = (
      <div className={cn("w-full", alignClass)}>
        {heading && (
          <h3
            className={cn(
              "font-display font-extrabold uppercase tracking-[-0.02em]",
              !scale && "mb-2 text-2xl md:text-3xl",
            )}
            style={
              scale
                ? {
                    fontSize: `${30 * scale}px`,
                    lineHeight: 1.15,
                    marginBottom: `${8 * scale}px`,
                  }
                : undefined
            }
          >
            {heading}
          </h3>
        )}
        {body && (
          <p
            className={cn(
              "whitespace-pre-line leading-relaxed",
              !scale && "text-lg md:text-xl",
            )}
            style={
              scale
                ? {
                    fontSize: `${20 * scale}px`,
                    lineHeight: 1.6,
                  }
                : undefined
            }
          >
            {body}
          </p>
        )}
      </div>
    );
  } else if (item.type === "video") {
    content = (
      <VideoItemView
        item={item}
        frameless={frameless}
        caption={caption}
        interactive={interactive}
      />
    );
  } else {
    content = (
      <figure
        className={cn(
          "w-full overflow-hidden",
          !frameless && "rounded-2xl border-2 border-ink",
        )}
      >
        {onOpen && item.src ? (
          <button
            type="button"
            onClick={() => onOpen(item.src!, caption)}
            aria-label={t("detail.openImage")}
            className="group block w-full cursor-zoom-in"
          >
            <img
              src={item.src}
              alt={caption}
              loading="lazy"
              className="block h-auto w-full transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </button>
        ) : (
          item.src && (
            <img
              src={item.src}
              alt={caption}
              loading="lazy"
              className="block h-auto w-full"
            />
          )
        )}
        {caption && (
          <figcaption
            className={cn(
              "px-4 py-2.5 text-[11px] font-bold uppercase tracking-[1px]",
              !frameless && "border-t-2 border-ink bg-cream",
            )}
          >
            {caption}
          </figcaption>
        )}
      </figure>
    );
  }

  if (item.highlight) {
    return (
      <div className="rounded-3xl border-2 border-ink bg-pink/20 p-3 md:p-5">
        {content}
      </div>
    );
  }

  return content;
};

type CanvasRendererProps = {
  canvas: CanvasConfig;
  frameless?: boolean;
  onOpen?: (src: string, alt: string) => void;
  /** Force mobile or desktop rendering (useful in Admin Live Preview) */
  forceViewport?: "desktop" | "mobile";
};

export const CanvasRenderer = ({
  canvas,
  frameless,
  onOpen,
  forceViewport,
}: CanvasRendererProps) => {
  const { i18n } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [measuredHeightPx, setMeasuredHeightPx] = useState<number | null>(null);

  const measureContentHeight = useCallback(() => {
    const el = containerRef.current;
    if (!el || el.clientWidth === 0) return;
    let maxBottom = 0;
    for (const child of Array.from(el.children)) {
      const node = child as HTMLElement;
      const bottom = node.offsetTop + node.offsetHeight;
      if (bottom > maxBottom) maxBottom = bottom;
    }
    if (maxBottom > 0) {
      setMeasuredHeightPx(Math.ceil(maxBottom));
    }
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      setContainerWidth(el.clientWidth);
      requestAnimationFrame(measureContentHeight);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measureContentHeight]);

  useEffect(() => {
    setMeasuredHeightPx(null);
    const id = requestAnimationFrame(measureContentHeight);
    return () => cancelAnimationFrame(id);
  }, [canvas.items, containerWidth, measureContentHeight]);

  if (!canvas.items || canvas.items.length === 0) {
    return null;
  }

  const estimatedBottomUnits = canvas.items.reduce((max, item) => {
    return Math.max(max, item.y + estimateCanvasItemHeight(item));
  }, 0);
  const estimatedHeightPx =
    containerWidth > 0 ? Math.ceil((estimatedBottomUnits / 100) * containerWidth) : 300;
  const desktopHeightPx = measuredHeightPx ?? estimatedHeightPx;
  const mobileItems = sortCanvasItemsForMobile(canvas.items);

  const showMobileClass =
    forceViewport === "mobile"
      ? "block"
      : forceViewport === "desktop"
        ? "hidden"
        : "block md:hidden";
  const showDesktopClass =
    forceViewport === "desktop"
      ? "block"
      : forceViewport === "mobile"
        ? "hidden"
        : "hidden md:block";

  return (
    <div className="mt-8 w-full">
      {/* Mobile stacked flow (auto-sorted top-to-bottom, left-to-right) */}
      <div className={cn(showMobileClass, "space-y-6")}>
        {mobileItems.map((item, idx) => (
          <Reveal key={item.id} delay={(idx % 3) * 70}>
            <CanvasItemView
              item={item}
              pageFrameless={frameless}
              onOpen={onOpen}
              language={i18n.language}
            />
          </Reveal>
        ))}
      </div>

      {/* Desktop proportional free-form canvas */}
      <div
        ref={containerRef}
        onLoadCapture={measureContentHeight}
        className={cn(showDesktopClass, "relative isolate w-full")}
        style={{ height: `${desktopHeightPx}px` }}
      >
        {containerWidth > 0 &&
          canvas.items.map((item) => {
            const topPx = (item.y / 100) * containerWidth;
            return (
              <div
                key={item.id}
                className="absolute"
                style={{
                  left: `${item.x}%`,
                  top: `${topPx}px`,
                  width: `${item.w}%`,
                  zIndex: item.zIndex,
                }}
              >
                <CanvasItemView
                  item={item}
                  pageFrameless={frameless}
                  onOpen={onOpen}
                  language={i18n.language}
                  canvasWidth={containerWidth}
                />
              </div>
            );
          })}
      </div>
    </div>
  );
};
