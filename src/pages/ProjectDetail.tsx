import { useState, type ReactNode } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight, Play } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { designProjects, getNextProject, getProjectBySlug, illustrationProjects } from "@/data/projects";
import { behanceContent, type BehanceModule } from "@/data/behance";
import { ContactSection } from "@/components/portfolio/ContactSection";
import { Lightbox } from "@/components/portfolio/Lightbox";
import { ProjectCard } from "@/components/portfolio/ProjectCard";
import { Reveal } from "@/components/portfolio/Reveal";
type GalleryModuleProps = {
  module: BehanceModule;
  onOpen: (src: string, alt: string) => void;
  /** Render images without the ink border/rounded frame (page-level option) */
  frameless?: boolean;
  /** Cap featured images so the whole artwork fits on screen without scrolling */
  constrained?: boolean;
};
const GalleryModule = ({
  module: item,
  onOpen,
  frameless,
  constrained
}: GalleryModuleProps) => {
  const {
    t
  } = useTranslation();
  const caption = item.captionKey ? t(item.captionKey) : "";
  const fitClass = constrained
    ? "w-full max-w-full h-auto block md:w-auto md:max-h-[70vh] md:max-w-5xl md:object-contain mx-auto"
    : "w-full max-w-full h-auto block";
  if (item.type === "video") {
    if (item.src) {
      return <figure className={cn("overflow-hidden rounded-2xl border-2 border-ink", constrained ? "w-full max-w-full md:w-fit md:mx-auto" : "w-full")}>
          <video src={item.src} poster={item.poster} controls preload="metadata" className={cn(constrained ? "w-full max-w-full h-auto md:w-auto md:max-h-[70vh] md:max-w-5xl" : "w-full h-auto", "bg-ink/5")} />
          {item.captionKey && <figcaption className={cn("px-4 py-2.5 text-[11px] font-bold uppercase tracking-[1px]", !frameless && "border-t-2 border-ink bg-cream")}>
              {caption}
            </figcaption>}
        </figure>;
    }
    return <a href={item.href} target="_blank" rel="noreferrer" aria-label={t("contact.newTab")} className={cn("group relative block overflow-hidden rounded-2xl border-2 border-ink transition-transform duration-300 ease-out hover:-translate-y-1 hover:-rotate-1 hover:shadow-[6px_6px_0_0_theme(colors.ink)]", constrained ? "w-full max-w-full md:w-fit md:mx-auto" : "w-full")}>
        <img src={item.poster} alt={caption} loading="lazy" className={cn(fitClass, "transition-transform duration-500 group-hover:scale-[1.03]")} />
        <span className="absolute inset-0 flex items-center justify-center bg-ink/30">
          <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-cream bg-blue text-cream transition-transform duration-300 group-hover:scale-110 md:h-20 md:w-20">
            <Play className="ml-1 size-6 fill-current md:size-8" />
          </span>
        </span>
        {item.captionKey && <span className="absolute inset-x-0 bottom-0 bg-ink/70 px-4 py-2 text-[11px] font-bold uppercase tracking-[1px] text-cream">
            {caption}
          </span>}
      </a>;
  }
  return <figure className={cn("overflow-hidden", !frameless && "rounded-2xl border-2 border-ink", constrained ? "w-full max-w-full md:w-fit md:mx-auto" : "w-full")}>
      <button type="button" onClick={() => onOpen(item.src, caption)} aria-label={t("detail.openImage")} className="group block w-full max-w-full cursor-zoom-in">
        <img src={item.src} alt={caption} loading="lazy" className={cn(fitClass, "transition-transform duration-500 group-hover:scale-[1.03]")} />
      </button>
      {item.captionKey && <figcaption className={cn("px-4 py-2.5 text-[11px] font-bold uppercase tracking-[1px]", !frameless && "border-t-2 border-ink bg-cream")}>
          {caption}
        </figcaption>}
    </figure>;
};
const ProjectDetail = () => {
  const {
    slug
  } = useParams<{
    slug: string;
  }>();
  const {
    t
  } = useTranslation();
  const [lightbox, setLightbox] = useState<{
    src: string;
    alt: string;
  } | null>(null);
  const project = getProjectBySlug(slug);
  if (!project) {
    return <Navigate to="/" replace />;
  }
  const next = getNextProject(project.slug);
  const section = designProjects.some(p => p.slug === project.slug) ? designProjects : illustrationProjects;
  const otherProjects = section.filter(p => p.slug !== project.slug);
  const heroSrc = behanceContent[project.slug]?.hero ?? project.image;
  const frameless = behanceContent[project.slug]?.frameless;
  const tight = behanceContent[project.slug]?.tight;
  return <main className="min-h-screen overflow-x-hidden bg-cream pt-[58px] text-ink md:pt-[54px]">
      <div className="border-b border-ink/20 px-4 py-5 md:px-10 xl:px-14">
        <Link to="/#work" className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[1px] transition-opacity hover:opacity-60">
          <ArrowLeft className="size-4" />
          {t("detail.back")}
        </Link>
      </div>

      <div className="px-4 py-10 md:px-10 md:py-14 xl:px-14">
        <p className="text-[11px] font-bold uppercase tracking-[1.2px]">{t("work.kicker")}</p>
        <h1 className="mt-6 font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-[-0.02em] md:text-[110px]">
          {t(project.titleKey)}
        </h1>
        <p className="mt-3 text-sm font-bold md:text-base">
          {t(project.categoryKey)} · {project.year}
        </p>
        <a href={project.behanceUrl} target="_blank" rel="noreferrer" aria-label={t("contact.newTab")} className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[1px] text-blue underline underline-offset-4 transition-opacity hover:opacity-70">
          {t("detail.viewProject")}
          <ArrowUpRight className="size-3.5" />
        </a>
      </div>

      <div className={cn("relative aspect-[16/9] w-full overflow-hidden border-y-2 border-ink md:aspect-[21/9]", project.gradientClass)}>
        <img src={heroSrc} alt={t(project.titleKey)} className="absolute inset-0 h-full w-full object-cover" />
      </div>

      <div className="grid grid-cols-1 gap-10 px-4 py-14 md:grid-cols-12 md:px-10 md:py-20 xl:px-14">
        <div className="md:col-span-8 md:col-start-4">
          <p className="text-[11px] font-bold uppercase tracking-[1.2px]">{t("detail.overview")}</p>
          <div className="mt-6 space-y-5 text-lg leading-relaxed md:text-xl">
            {project.overviewKeys.map(key => <p key={key}>{t(key)}</p>)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 border-t border-ink/20 px-4 py-14 md:grid-cols-12 md:px-10 md:py-16 xl:px-14">
        <div className="md:col-span-3">
          <p className="text-[11px] font-bold uppercase tracking-[1.2px]">{t("detail.scope")}</p>
        </div>
        <div className="md:col-span-6">
          <p className="text-[11px] font-bold uppercase tracking-[1.2px] opacity-60">
            {t("detail.role")}
          </p>
          <p className="mt-1 text-lg font-bold md:text-xl">{t(project.roleKey)}</p>
          <ul className="mt-6 space-y-2">
            {project.scopeKeys.map(key => <li key={key} className="flex items-start gap-3 text-base md:text-lg">
                <ArrowRight className="mt-1 size-4 shrink-0 text-blue" />
                <span>{t(key)}</span>
              </li>)}
          </ul>
        </div>
      </div>

      <div className="border-t border-ink/20 px-4 py-14 md:px-10 md:py-16 xl:px-14">
        <p className="text-[11px] font-bold uppercase tracking-[1.2px]">{t("detail.gallery")}</p>

        {(() => {
        const modules = behanceContent[project.slug]?.modules ?? [];
        const open = (src: string, alt: string) => setLightbox({
          src,
          alt
        });
        const renderItem = (item: BehanceModule, opts?: { constrained?: boolean }) => <GalleryModule module={item} onOpen={open} frameless={frameless} constrained={opts?.constrained} />;
        const blocks: ReactNode[] = [];
        let run: BehanceModule[] = [];
        const flush = () => {
          if (run.length === 0) return;
          blocks.push(<div key={`run-${blocks.length}`} className="mt-8 gap-6 sm:columns-2 lg:columns-3">
                {run.map((item, index) => <Reveal key={index} delay={index % 3 * 90} className="mb-6 break-inside-avoid">
                    {renderItem(item)}
                  </Reveal>)}
              </div>);
          run = [];
        };
        modules.forEach((item, index) => {
          if (item.type === "text") {
            flush();
            blocks.push(<Reveal key={`text-${index}`} delay={0} className="mt-8">
                  <p className="max-w-3xl text-lg leading-relaxed md:text-xl">
                    {t(item.textKey)}
                  </p>
                </Reveal>);
          } else if (item.type === "grid") {
            flush();
            const {
              columns,
              items,
              narrow,
              highlight
            } = item;
            const gridClass = columns === 2 ? "grid grid-cols-1 gap-6 sm:grid-cols-2" : columns === 3 ? "grid grid-cols-1 gap-6 sm:grid-cols-3" : columns === 4 ? "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4" : columns === 6 ? "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6" : "space-y-6";
            blocks.push(<div key={`grid-${index}`} className={cn("mt-8", narrow && "mx-auto max-w-3xl", highlight && "rounded-3xl border-2 border-ink bg-pink/20 p-4 md:p-8")}>
                  <div className={gridClass}>
                    {items.map((item, i) => <Reveal key={i} delay={i % Math.max(columns, 1) * 90}>
                        {renderItem(item)}
                      </Reveal>)}
                  </div>
                </div>);
          } else if (item.featured || item.type === "image" && item.narrow) {
            flush();
            blocks.push(<Reveal key={`featured-${index}`} delay={0} className={cn("mt-8", tight && "mt-0")}>
                  <div className={cn(item.type === "image" && item.narrow && "mx-auto max-w-3xl")}>{renderItem(item, { constrained: !(item.type === "image" && (item.narrow || item.full)) })}</div>
                </Reveal>);
          } else {
            run.push(item);
          }
        });
        flush();
        return blocks;
      })()}
      </div>

      <div className="border-t border-ink/20 px-4 py-14 md:px-10 md:py-16 xl:px-14">
        <p className="text-[11px] font-bold uppercase tracking-[1.2px]">
          {t("detail.otherProjects")}
        </p>
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {otherProjects.map((projectItem, index) => <ProjectCard key={projectItem.slug} project={projectItem} index={index} />)}
        </div>
      </div>

      {next && <Link to={`/work/${next.slug}`} className="group flex items-center justify-between border-t-2 border-ink px-4 py-10 md:px-10 md:py-14 xl:px-14">
          <span className="text-[11px] font-bold uppercase tracking-[1.2px]">{t("detail.next")}</span>
          <span className="flex items-center gap-3 font-display text-3xl font-extrabold uppercase leading-none tracking-[-0.02em] md:text-6xl">
            {t(next.titleKey)}
            <ArrowUpRight className="size-6 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 md:size-9" />
          </span>
        </Link>}

      <ContactSection />

      {lightbox && <Lightbox src={lightbox.src} alt={lightbox.alt} onClose={() => setLightbox(null)} />}
    </main>;
};
export default ProjectDetail;