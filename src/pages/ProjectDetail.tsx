import { useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useProjectBySlug, usePublishedProjects } from "@/hooks/useProjects";
import {
  resolveLocalizedText,
  sortProjectsForSection,
  type ProjectDoc,
} from "@/types/project";
import { CanvasRenderer } from "@/components/portfolio/CanvasRenderer";
import { ContactSection } from "@/components/portfolio/ContactSection";
import { Lightbox } from "@/components/portfolio/Lightbox";
import { ProjectCard } from "@/components/portfolio/ProjectCard";

type ProjectDetailViewProps = {
  project: ProjectDoc;
  allProjects?: ProjectDoc[];
  previewMode?: boolean;
  forceViewport?: "desktop" | "mobile";
};

export const ProjectDetailView = ({
  project,
  allProjects = [],
  previewMode = false,
  forceViewport,
}: ProjectDetailViewProps) => {
  const { t, i18n } = useTranslation();
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(
    null,
  );

  const primarySection = project.sections.includes("design")
    ? "design"
    : "illustration";
  const sectionProjects = useMemo(
    () => sortProjectsForSection(allProjects, primarySection),
    [allProjects, primarySection],
  );
  const currentIdx = sectionProjects.findIndex((p) => p.slug === project.slug);
  const next =
    currentIdx >= 0 && sectionProjects.length > 1
      ? sectionProjects[(currentIdx + 1) % sectionProjects.length]
      : undefined;
  const otherProjects = sectionProjects.filter((p) => p.slug !== project.slug);

  const title = resolveLocalizedText(project.title, i18n.language);
  const category = resolveLocalizedText(project.category, i18n.language);
  const role = resolveLocalizedText(project.role, i18n.language);
  const heroSrc = project.hero || project.image;
  const isMobilePreview = forceViewport === "mobile";

  return (
    <main
      className={cn(
        "min-h-screen overflow-x-hidden bg-cream text-ink",
        !previewMode && "pt-[58px] md:pt-[54px]",
      )}
    >
      {!previewMode && (
        <div className="border-b border-ink/20 px-4 py-5 md:px-10 xl:px-14">
          <Link
            to="/#work"
            className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[1px] transition-opacity hover:opacity-60"
          >
            <ArrowLeft className="size-4" />
            {t("detail.back")}
          </Link>
        </div>
      )}

      <div
        className={cn(
          "px-4 py-8",
          !isMobilePreview && "py-10 md:px-10 md:py-14 xl:px-14",
        )}
      >
        <p className="text-[11px] font-bold uppercase tracking-[1.2px]">
          {t("work.kicker")}
        </p>
        <h1
          className={cn(
            "mt-6 break-words font-display font-extrabold uppercase leading-[0.95] tracking-[-0.02em]",
            isMobilePreview ? "text-4xl" : "text-5xl md:text-[110px]",
          )}
        >
          {title}
        </h1>
        <p
          className={cn(
            "mt-3 text-sm font-bold",
            !isMobilePreview && "md:text-base",
          )}
        >
          {category} · {project.year}
        </p>
        {project.behanceUrl && (
          <a
            href={project.behanceUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={t("contact.newTab")}
            className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[1px] text-blue underline underline-offset-4 transition-opacity hover:opacity-70"
          >
            {t("detail.viewProject")}
            <ArrowUpRight className="size-3.5" />
          </a>
        )}
      </div>

      {heroSrc && (
        <div
          className={cn(
            "relative aspect-[16/9] w-full overflow-hidden border-y-2 border-ink",
            !isMobilePreview && "md:aspect-[21/9]",
            project.gradientClass,
          )}
        >
          <img
            src={heroSrc}
            alt={title}
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
      )}

      {project.overview.length > 0 && (
        <div
          className={cn(
            "grid grid-cols-1 gap-10 px-4 py-10",
            !isMobilePreview && "py-14 md:grid-cols-12 md:px-10 md:py-20 xl:px-14",
          )}
        >
          <div className={cn(!isMobilePreview && "md:col-span-8 md:col-start-4")}>
            <p className="text-[11px] font-bold uppercase tracking-[1.2px]">
              {t("detail.overview")}
            </p>
            <div
              className={cn(
                "mt-6 space-y-5 text-base leading-relaxed",
                !isMobilePreview && "text-lg md:text-xl",
              )}
            >
              {project.overview.map((paragraph, idx) => {
                const text = resolveLocalizedText(paragraph, i18n.language);
                return text ? <p key={idx}>{text}</p> : null;
              })}
            </div>
          </div>
        </div>
      )}

      {(role || project.scope.length > 0) && (
        <div
          className={cn(
            "grid grid-cols-1 gap-6 border-t border-ink/20 px-4 py-10",
            !isMobilePreview && "py-14 md:grid-cols-12 md:px-10 md:py-16 xl:px-14",
          )}
        >
          <div className={cn(!isMobilePreview && "md:col-span-3")}>
            <p className="text-[11px] font-bold uppercase tracking-[1.2px]">
              {t("detail.scope")}
            </p>
          </div>
          <div className={cn(!isMobilePreview && "md:col-span-6")}>
            {role && (
              <>
                <p className="text-[11px] font-bold uppercase tracking-[1.2px] opacity-60">
                  {t("detail.role")}
                </p>
                <p
                  className={cn(
                    "mt-1 text-lg font-bold",
                    !isMobilePreview && "md:text-xl",
                  )}
                >
                  {role}
                </p>
              </>
            )}
            {project.scope.length > 0 && (
              <ul className="mt-6 space-y-2">
                {project.scope.map((item, idx) => {
                  const text = resolveLocalizedText(item, i18n.language);
                  if (!text) return null;
                  return (
                    <li
                      key={idx}
                      className={cn(
                        "flex items-start gap-3 text-base",
                        !isMobilePreview && "md:text-lg",
                      )}
                    >
                      <ArrowRight className="mt-1 size-4 shrink-0 text-blue" />
                      <span>{text}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      <div
        className={cn(
          "border-t border-ink/20 px-4 py-10",
          !isMobilePreview && "py-14 md:px-10 md:py-16 xl:px-14",
        )}
      >
        <p className="text-[11px] font-bold uppercase tracking-[1.2px]">
          {t("detail.gallery")}
        </p>
        <CanvasRenderer
          canvas={project.canvas}
          frameless={project.layoutOptions?.frameless}
          onOpen={(src, alt) => setLightbox({ src, alt })}
          forceViewport={forceViewport}
        />
      </div>

      {!previewMode && otherProjects.length > 0 && (
        <div className="border-t border-ink/20 px-4 py-14 md:px-10 md:py-16 xl:px-14">
          <p className="text-[11px] font-bold uppercase tracking-[1.2px]">
            {t("detail.otherProjects")}
          </p>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {otherProjects.map((projectItem, index) => (
              <ProjectCard
                key={projectItem.slug}
                project={projectItem}
                index={index}
              />
            ))}
          </div>
        </div>
      )}

      {!previewMode && next && (
        <Link
          to={`/work/${next.slug}`}
          className="group flex items-center justify-between border-t-2 border-ink px-4 py-10 md:px-10 md:py-14 xl:px-14"
        >
          <span className="text-[11px] font-bold uppercase tracking-[1.2px]">
            {t("detail.next")}
          </span>
          <span className="flex items-center gap-3 font-display text-3xl font-extrabold uppercase leading-none tracking-[-0.02em] md:text-6xl">
            {resolveLocalizedText(next.title, i18n.language)}
            <ArrowUpRight className="size-6 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 md:size-9" />
          </span>
        </Link>
      )}

      {!previewMode && <ContactSection />}

      {lightbox && (
        <Lightbox
          src={lightbox.src}
          alt={lightbox.alt}
          onClose={() => setLightbox(null)}
        />
      )}
    </main>
  );
};

const ProjectDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: project, isLoading } = useProjectBySlug(slug);
  const { data: allProjects = [] } = usePublishedProjects();

  if (isLoading) {
    return (
      <main className="min-h-screen bg-cream px-4 pt-28 text-ink md:px-10 xl:px-14">
        <div className="h-12 w-2/3 animate-pulse rounded bg-ink/10" />
        <div className="mt-8 aspect-[21/9] w-full animate-pulse rounded-2xl bg-ink/10" />
      </main>
    );
  }

  if (!project) {
    return <Navigate to="/" replace />;
  }

  return <ProjectDetailView project={project} allProjects={allProjects} />;
};

export default ProjectDetail;
