import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { usePublishedProjects } from "@/hooks/useProjects";
import { useSections } from "@/hooks/useSections";
import {
  isDarkHex,
  resolveLocalizedText,
  sortProjectsForSection,
  type SectionTheme,
} from "@/types/project";
import { ProjectCard } from "./ProjectCard";
import { Reveal } from "./Reveal";

const THEME_CLASSES: Record<SectionTheme, string> = {
  cream: "border-b border-ink/20 bg-cream text-ink",
  blue: "bg-blue text-cream",
  pink: "border-b border-ink/20 bg-pink text-ink",
  ink: "bg-ink text-cream",
};

const SKELETON_CLASSES: Record<SectionTheme, string> = {
  cream: "border-ink/20 bg-ink/5",
  blue: "border-cream/20 bg-cream/10",
  pink: "border-ink/20 bg-ink/10",
  ink: "border-cream/20 bg-cream/10",
};

export const PortfolioSections = () => {
  const { i18n } = useTranslation();
  const { data: sections = [] } = useSections();
  const { data: projects, isLoading } = usePublishedProjects();

  return (
    <>
      {sections.map((section) => {
        const sectionProjects = sortProjectsForSection(
          projects ?? [],
          section.id,
        );

        // Hide empty custom sections on the public homepage until they have published projects
        if (!isLoading && !section.isDefault && sectionProjects.length === 0) {
          return null;
        }

        const kicker = resolveLocalizedText(section.kicker, i18n.language);
        const titleSans = resolveLocalizedText(
          section.titleSans,
          i18n.language,
        );
        const titleSerif = resolveLocalizedText(
          section.titleSerif,
          i18n.language,
        );

        const hasCustomBg = Boolean(section.backgroundColor);
        const customDark = hasCustomBg && isDarkHex(section.backgroundColor);

        return (
          <section
            key={section.id}
            id={section.anchorId}
            style={
              hasCustomBg
                ? { backgroundColor: section.backgroundColor }
                : undefined
            }
            className={cn(
              "scroll-mt-14 px-4 pb-16 pt-14 md:px-10 md:pb-20 md:pt-16 xl:px-14",
              hasCustomBg
                ? customDark
                  ? "text-cream"
                  : "border-b border-ink/20 text-ink"
                : (THEME_CLASSES[section.theme] ?? THEME_CLASSES.cream),
            )}
          >
            <p className="text-[11px] font-bold uppercase tracking-[1.2px]">
              {kicker}
            </p>
            <h2 className="mt-6 font-display text-[11vw] font-extrabold uppercase leading-[0.95] tracking-[-0.02em] md:text-[96px] lg:text-[120px]">
              {titleSans}
              {titleSerif && (
                <>
                  {" "}
                  <span className="whitespace-pre-line font-serif font-normal">
                    {titleSerif}
                  </span>
                </>
              )}
            </h2>

            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 md:mt-14 lg:grid-cols-3">
              {isLoading
                ? Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        "aspect-[5/4] animate-pulse rounded-2xl border-2",
                        SKELETON_CLASSES[section.theme] ??
                          SKELETON_CLASSES.cream,
                      )}
                    />
                  ))
                : sectionProjects.map((project, index) => (
                    <Reveal key={project.slug} delay={(index % 3) * 90}>
                      <ProjectCard project={project} index={index} />
                    </Reveal>
                  ))}
            </div>
          </section>
        );
      })}
    </>
  );
};
