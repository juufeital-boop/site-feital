export type LocalizedText = {
  "pt-BR": string;
  en: string;
};

export type ProjectSection = string;

export type SectionTheme = "cream" | "blue" | "pink" | "ink";

export type SectionDoc = {
  id: string;
  anchorId: string;
  order: number;
  theme: SectionTheme;
  /** Optional custom hex background color (e.g. "#ffd52a"); overrides theme bg */
  backgroundColor?: string;
  name: LocalizedText;
  kicker: LocalizedText;
  titleSans: LocalizedText;
  titleSerif: LocalizedText;
  isDefault?: boolean;
};

export const SECTION_THEME_OPTIONS: {
  value: SectionTheme;
  label: string;
  hex: string;
  swatchClass: string;
}[] = [
  { value: "cream", label: "Cream", hex: "#f5f0e6", swatchClass: "bg-cream" },
  { value: "blue", label: "Blue", hex: "#2457e6", swatchClass: "bg-blue" },
  { value: "pink", label: "Pink", hex: "#f0a9d8", swatchClass: "bg-pink" },
  { value: "ink", label: "Ink", hex: "#111111", swatchClass: "bg-ink" },
];

export function isDarkHex(hex?: string): boolean {
  if (!hex) return false;
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.55;
}

export type CanvasItemType = "image" | "video" | "text";

export type CanvasItem = {
  id: string;
  type: CanvasItemType;
  /** Horizontal position in % of canvas width (0–100) */
  x: number;
  /** Vertical position in width-relative % units (scales proportionally with container width) */
  y: number;
  /** Width in % of canvas width (5–100) */
  w: number;
  /** Optional explicit height in width-relative % units; images use w / naturalAspectRatio when omitted */
  h?: number;
  /** Natural image/poster aspect ratio (width / height) for aspect-locked scaling */
  naturalAspectRatio?: number;
  /** Stacking layer order */
  zIndex: number;
  /** Image or uploaded video URL */
  src?: string;
  /** Firebase Storage or local IndexedDB path for cleanup */
  storagePath?: string;
  /** Video poster image URL */
  poster?: string;
  posterStoragePath?: string;
  /** External video link (e.g., Behance / Vimeo) */
  href?: string;
  /** Optional caption for image/video */
  caption?: LocalizedText;
  /** Text block heading */
  heading?: LocalizedText;
  /** Text block body */
  body?: LocalizedText;
  /** Text alignment */
  align?: "left" | "center" | "right";
  /** Override page frameless setting for this item */
  frameless?: boolean;
  /** Optional decorative pink highlight band behind this item */
  highlight?: boolean;
};

export type CanvasConfig = {
  /** Square grid column count (e.g., 16, 24, or 32 — each cell is 1:1 square) */
  gridColumns: number;
  /** Vertical snap step in width-relative % units (kept equal to 100 / gridColumns for squares) */
  snapStepY: number;
  /** Minimum canvas height in width-relative % units */
  height: number;
  items: CanvasItem[];
};

export type ProjectDoc = {
  slug: string;
  sections: ProjectSection[];
  /** Independent display order per section */
  sectionOrder: Partial<Record<ProjectSection, number>>;
  published: boolean;
  title: LocalizedText;
  category: LocalizedText;
  year: string;
  gradientClass: string;
  image: string;
  imageStoragePath?: string;
  hero?: string;
  heroStoragePath?: string;
  behanceUrl?: string;
  overview: LocalizedText[];
  role: LocalizedText;
  scope: LocalizedText[];
  layoutOptions: {
    frameless?: boolean;
  };
  canvas: CanvasConfig;
  createdAt?: string;
  updatedAt?: string;
};

export const GRADIENT_OPTIONS = [
  { value: "gradient-g1", label: "Warm Sunset (G1)" },
  { value: "gradient-g2", label: "Gold & Coral (G2)" },
  { value: "gradient-g3", label: "Mint & Blue (G3)" },
  { value: "gradient-g4", label: "Vibrant Pop (G4)" },
  { value: "gradient-g5", label: "Soft Pastel (G5)" },
] as const;

export function emptyLocalizedText(initial = ""): LocalizedText {
  return { "pt-BR": initial, en: initial };
}

export function resolveLocalizedText(
  value: LocalizedText | undefined,
  language: string,
): string {
  if (!value) return "";
  const isPt = language.toLowerCase().startsWith("pt");
  if (isPt) {
    return value["pt-BR"]?.trim() || value.en?.trim() || "";
  }
  return value.en?.trim() || value["pt-BR"]?.trim() || "";
}

export function estimateCanvasItemHeight(item: CanvasItem): number {
  if (typeof item.h === "number" && item.h > 0) {
    return item.h;
  }
  if (item.type === "text") {
    const bodyLen = Math.max(
      item.body?.["pt-BR"]?.length ?? 0,
      item.body?.en?.length ?? 0,
    );
    const lines = Math.max(2, Math.ceil(bodyLen / Math.max(25, item.w * 1.1)));
    return Math.max(8, lines * 2.4 + (item.heading?.en || item.heading?.["pt-BR"] ? 4 : 0));
  }
  const ratio = item.naturalAspectRatio && item.naturalAspectRatio > 0 ? item.naturalAspectRatio : 1.5;
  return item.w / ratio;
}

export function computeCanvasHeight(canvas: CanvasConfig, minPadding = 6): number {
  const maxBottom = canvas.items.reduce((max, item) => {
    const bottom = item.y + estimateCanvasItemHeight(item);
    return Math.max(max, bottom);
  }, 0);
  return Math.max(canvas.height || 40, Math.ceil(maxBottom + minPadding));
}

export function sortCanvasItemsForMobile(items: CanvasItem[]): CanvasItem[] {
  return [...items].sort((a, b) => {
    if (Math.abs(a.y - b.y) > 1.5) return a.y - b.y;
    return a.x - b.x;
  });
}

export function sortProjectsForSection(
  projects: ProjectDoc[],
  section: ProjectSection,
): ProjectDoc[] {
  return projects
    .filter((p) => p.sections.includes(section))
    .sort((a, b) => {
      const orderA = a.sectionOrder?.[section] ?? Number.MAX_SAFE_INTEGER;
      const orderB = b.sectionOrder?.[section] ?? Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;
      return a.slug.localeCompare(b.slug);
    });
}
