import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { usePublishedProjects } from "@/hooks/useProjects";
import { sortProjectsForSection } from "@/types/project";
import { ProjectCard } from "./ProjectCard";
import { Reveal } from "./Reveal";

export const IllustrationSection = () => {
  const { t } = useTranslation();
  const { data: projects, isLoading } = usePublishedProjects();

  const illustrationProjects = useMemo(
    () => sortProjectsForSection(projects ?? [], "illustration"),
    [projects],
  );

  return (
    <section
      id="illustration"
      className="scroll-mt-14 bg-blue px-4 pb-16 pt-14 text-cream md:px-10 md:pb-20 md:pt-16 xl:px-14"
    >
      <p className="text-[11px] font-bold uppercase tracking-[1.2px]">
        {t("illustration.kicker")}
      </p>
      <h2 className="mt-6 font-display text-[11vw] font-extrabold uppercase leading-[0.95] tracking-[-0.02em] md:text-[96px] lg:text-[120px]">
        {t("illustration.titleSans")}{" "}
        <span className="whitespace-pre-line font-serif font-normal">
          {t("illustration.titleSerif")}
        </span>
      </h2>

      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 md:mt-14 lg:grid-cols-3">
        {isLoading
          ? Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[5/4] animate-pulse rounded-2xl border-2 border-cream/20 bg-cream/10"
              />
            ))
          : illustrationProjects.map((project, index) => (
              <Reveal key={project.slug} delay={(index % 3) * 90}>
                <ProjectCard project={project} index={index} />
              </Reveal>
            ))}
      </div>
    </section>
  );
};
