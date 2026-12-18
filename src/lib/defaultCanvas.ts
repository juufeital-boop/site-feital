import { designProjects, illustrationProjects, type Project } from "@/data/projects";
import { behanceContent, type BehanceModule } from "@/data/behance";
import enLocale from "../../public/locales/en.json";
import ptBrLocale from "../../public/locales/pt-BR.json";
import type {
  CanvasConfig,
  CanvasItem,
  LocalizedText,
  ProjectDoc,
  ProjectSection,
} from "@/types/project";

type LocaleMap = Record<string, string>;
const enMap = enLocale as LocaleMap;
const ptMap = ptBrLocale as LocaleMap;

export function localizedFromKey(key?: string): LocalizedText | undefined {
  if (!key) return undefined;
  return {
    "pt-BR": ptMap[key] ?? "",
    en: enMap[key] ?? "",
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export type CanvasBuilderOptions = {
  tight?: boolean;
  /** Optional map of image/poster URL -> natural aspect ratio (width / height) */
  aspectRatios?: Record<string, number>;
  /** Optional map of original URL -> { url, storagePath } for migrated assets */
  urlMap?: Record<string, { url: string; storagePath: string }>;
};

const DEFAULT_ASPECT_RATIO = 1.45;

export function buildCanvasFromBehance(
  modules: BehanceModule[],
  options: CanvasBuilderOptions = {},
): CanvasConfig {
  const { tight = false, aspectRatios = {}, urlMap = {} } = options;
  const gap = tight ? 0 : 2.5;
  const items: CanvasItem[] = [];
  let cursorY = 0;
  let zCounter = 1;
  let idCounter = 1;

  const nextId = () => `item-${idCounter++}`;
  const resolveAsset = (src?: string) => {
    if (!src) return { url: undefined, storagePath: undefined, ratio: DEFAULT_ASPECT_RATIO };
    const mapped = urlMap[src];
    const ratio = aspectRatios[src] ?? (mapped ? aspectRatios[mapped.url] : undefined) ?? DEFAULT_ASPECT_RATIO;
    return {
      url: mapped?.url ?? src,
      storagePath: mapped?.storagePath,
      ratio,
    };
  };

  let masonryRun: BehanceModule[] = [];

  const flushMasonry = () => {
    if (masonryRun.length === 0) return;
    const cols = masonryRun.length === 1 ? 1 : masonryRun.length === 2 ? 2 : 3;
    const colW = (100 - gap * (cols - 1)) / cols;
    const colHeights = new Array<number>(cols).fill(cursorY);

    for (const mod of masonryRun) {
      if (mod.type !== "image" && mod.type !== "video") continue;
      // Pick shortest column
      let targetCol = 0;
      for (let c = 1; c < cols; c++) {
        if (colHeights[c] < colHeights[targetCol]) targetCol = c;
      }
      const x = targetCol * (colW + gap);
      const y = colHeights[targetCol];

      if (mod.type === "video") {
        const posterAsset = resolveAsset(mod.poster);
        const videoAsset = mod.src ? resolveAsset(mod.src) : undefined;
        const itemH = colW / posterAsset.ratio;
        items.push({
          id: nextId(),
          type: "video",
          x: round2(x),
          y: round2(y),
          w: round2(colW),
          naturalAspectRatio: round2(posterAsset.ratio),
          zIndex: zCounter++,
          poster: posterAsset.url,
          posterStoragePath: posterAsset.storagePath,
          src: videoAsset?.url,
          storagePath: videoAsset?.storagePath,
          href: mod.href,
          caption: localizedFromKey(mod.captionKey),
        });
        colHeights[targetCol] = y + itemH + gap;
      } else {
        const imgAsset = resolveAsset(mod.src);
        const itemH = colW / imgAsset.ratio;
        items.push({
          id: nextId(),
          type: "image",
          x: round2(x),
          y: round2(y),
          w: round2(colW),
          naturalAspectRatio: round2(imgAsset.ratio),
          zIndex: zCounter++,
          src: imgAsset.url,
          storagePath: imgAsset.storagePath,
          caption: localizedFromKey(mod.captionKey),
        });
        colHeights[targetCol] = y + itemH + gap;
      }
    }

    cursorY = Math.max(...colHeights);
    masonryRun = [];
  };

  for (const mod of modules) {
    if (mod.type === "text") {
      flushMasonry();
      const body = localizedFromKey(mod.textKey) ?? { "pt-BR": "", en: "" };
      const textW = 66.67;
      const estH = Math.max(
        10,
        Math.ceil(Math.max(body["pt-BR"].length, body.en.length) / 65) * 2.6 + 2,
      );
      items.push({
        id: nextId(),
        type: "text",
        x: 0,
        y: round2(cursorY),
        w: textW,
        zIndex: zCounter++,
        body,
        align: "left",
      });
      cursorY += estH + gap;
    } else if (mod.type === "grid") {
      flushMasonry();
      const cols = mod.columns;
      const containerW = mod.narrow ? 66.67 : 100;
      const offsetX = mod.narrow ? 16.67 : 0;
      const colW = (containerW - gap * (cols - 1)) / cols;

      for (let i = 0; i < mod.items.length; i += cols) {
        const row = mod.items.slice(i, i + cols);
        let rowMaxH = 0;
        row.forEach((child, colIdx) => {
          if (child.type !== "image" && child.type !== "video") return;
          const x = offsetX + colIdx * (colW + gap);
          if (child.type === "video") {
            const posterAsset = resolveAsset(child.poster);
            const videoAsset = child.src ? resolveAsset(child.src) : undefined;
            const h = colW / posterAsset.ratio;
            rowMaxH = Math.max(rowMaxH, h);
            items.push({
              id: nextId(),
              type: "video",
              x: round2(x),
              y: round2(cursorY),
              w: round2(colW),
              naturalAspectRatio: round2(posterAsset.ratio),
              zIndex: zCounter++,
              poster: posterAsset.url,
              posterStoragePath: posterAsset.storagePath,
              src: videoAsset?.url,
              storagePath: videoAsset?.storagePath,
              href: child.href,
              caption: localizedFromKey(child.captionKey),
              highlight: mod.highlight,
            });
          } else {
            const imgAsset = resolveAsset(child.src);
            const h = colW / imgAsset.ratio;
            rowMaxH = Math.max(rowMaxH, h);
            items.push({
              id: nextId(),
              type: "image",
              x: round2(x),
              y: round2(cursorY),
              w: round2(colW),
              naturalAspectRatio: round2(imgAsset.ratio),
              zIndex: zCounter++,
              src: imgAsset.url,
              storagePath: imgAsset.storagePath,
              caption: localizedFromKey(child.captionKey),
              highlight: mod.highlight,
            });
          }
        });
        cursorY += rowMaxH + gap;
      }
    } else if (mod.featured || (mod.type === "image" && mod.narrow)) {
      flushMasonry();
      const isNarrow = mod.type === "image" && mod.narrow;
      const isFull = mod.type === "image" && mod.full;
      const w = isNarrow ? 66.67 : isFull ? 100 : 83.33;
      const x = isNarrow ? 16.67 : isFull ? 0 : 8.33;

      if (mod.type === "video") {
        const posterAsset = resolveAsset(mod.poster);
        const videoAsset = mod.src ? resolveAsset(mod.src) : undefined;
        const h = w / posterAsset.ratio;
        items.push({
          id: nextId(),
          type: "video",
          x: round2(x),
          y: round2(cursorY),
          w: round2(w),
          naturalAspectRatio: round2(posterAsset.ratio),
          zIndex: zCounter++,
          poster: posterAsset.url,
          posterStoragePath: posterAsset.storagePath,
          src: videoAsset?.url,
          storagePath: videoAsset?.storagePath,
          href: mod.href,
          caption: localizedFromKey(mod.captionKey),
        });
        cursorY += h + gap;
      } else {
        const imgAsset = resolveAsset(mod.src);
        const h = w / imgAsset.ratio;
        items.push({
          id: nextId(),
          type: "image",
          x: round2(x),
          y: round2(cursorY),
          w: round2(w),
          naturalAspectRatio: round2(imgAsset.ratio),
          zIndex: zCounter++,
          src: imgAsset.url,
          storagePath: imgAsset.storagePath,
          caption: localizedFromKey(mod.captionKey),
        });
        cursorY += h + gap;
      }
    } else {
      masonryRun.push(mod);
    }
  }

  flushMasonry();

  return {
    gridColumns: 24,
    snapStepY: round2(100 / 24),
    height: Math.max(40, Math.ceil(cursorY + 4)),
    items,
  };
}

export function buildSeedProjects(
  optionsBySlug: Record<string, CanvasBuilderOptions> = {},
): ProjectDoc[] {
  const bySlug = new Map<
    string,
    {
      raw: Project;
      sections: ProjectSection[];
      sectionOrder: Partial<Record<ProjectSection, number>>;
    }
  >();

  designProjects.forEach((p, idx) => {
    const existing = bySlug.get(p.slug);
    if (existing) {
      if (!existing.sections.includes("design")) existing.sections.push("design");
      existing.sectionOrder.design = idx;
    } else {
      bySlug.set(p.slug, {
        raw: p,
        sections: ["design"],
        sectionOrder: { design: idx },
      });
    }
  });

  illustrationProjects.forEach((p, idx) => {
    const existing = bySlug.get(p.slug);
    if (existing) {
      if (!existing.sections.includes("illustration")) {
        existing.sections.push("illustration");
      }
      existing.sectionOrder.illustration = idx;
    } else {
      bySlug.set(p.slug, {
        raw: p,
        sections: ["illustration"],
        sectionOrder: { illustration: idx },
      });
    }
  });

  const now = new Date().toISOString();
  const docs: ProjectDoc[] = [];

  for (const [slug, entry] of bySlug.entries()) {
    const { raw, sections, sectionOrder } = entry;
    const content = behanceContent[slug];
    const opts = optionsBySlug[slug] ?? {};
    const urlMap = opts.urlMap ?? {};
    const coverMapped = urlMap[raw.image];
    const heroMapped = content?.hero ? urlMap[content.hero] : undefined;

    docs.push({
      slug,
      sections,
      sectionOrder,
      published: true,
      title: localizedFromKey(raw.titleKey) ?? { "pt-BR": slug, en: slug },
      category: localizedFromKey(raw.categoryKey) ?? { "pt-BR": "", en: "" },
      year: raw.year,
      gradientClass: raw.gradientClass,
      image: coverMapped?.url ?? raw.image,
      imageStoragePath: coverMapped?.storagePath,
      hero: heroMapped?.url ?? content?.hero,
      heroStoragePath: heroMapped?.storagePath,
      behanceUrl: raw.behanceUrl,
      overview: raw.overviewKeys.map(
        (k) => localizedFromKey(k) ?? { "pt-BR": "", en: "" },
      ),
      role: localizedFromKey(raw.roleKey) ?? { "pt-BR": "", en: "" },
      scope: raw.scopeKeys.map(
        (k) => localizedFromKey(k) ?? { "pt-BR": "", en: "" },
      ),
      layoutOptions: {
        frameless: content?.frameless ?? false,
      },
      canvas: buildCanvasFromBehance(content?.modules ?? [], {
        ...opts,
        tight: content?.tight ?? false,
      }),
      createdAt: now,
      updatedAt: now,
    });
  }

  return docs;
}
