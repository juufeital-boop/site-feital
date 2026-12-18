import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { usePublishedProjects } from "@/hooks/useProjects";
import { sortProjectsForSection } from "@/types/project";
import { ProjectCard } from "./ProjectCard";
import { Reveal } from "./Reveal";

export const WorkSection = () => {
  const { t } = useTranslation();
  const { data: projects, isLoading } = usePublishedProjects();

  const designProjects = useMemo(
    () => sortProjectsForSection(projects ?? [], "design"),
    [projects],
  );

  return (
    <section
      id="work"
      className="scroll-mt-14 border-b border-ink/20 bg-cream px-4 pb-16 pt-14 text-ink md:px-10 md:pb-20 md:pt-16 xl:px-14"
    >
      <p className="text-[11px] font-bold uppercase tracking-[1.2px]">
        {t("work.kicker")}
      </p>
      <h2 className="mt-6 font-display text-[11vw] font-extrabold uppercase leading-[0.95] tracking-[-0.02em] md:text-[96px] lg:text-[120px]">
        {t("work.titleSans")}{" "}
        <span className="whitespace-pre-line font-serif font-normal">
          {t("work.titleSerif")}
        </span>
      </h2>

      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 md:mt-14 lg:grid-cols-3">
        {isLoading
          ? Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[5/4] animate-pulse rounded-2xl border-2 border-ink/20 bg-ink/5"
              />
            ))
          : designProjects.map((project, index) => (
              <Reveal key={project.slug} delay={(index % 3) * 90}>
                <ProjectCard project={project} index={index} />
              </Reveal>
            ))}
      </div>
    </section>
  );
};
