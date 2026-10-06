import { useTranslation } from "react-i18next";
import { illustrationProjects } from "@/data/projects";
import { ProjectCard } from "./ProjectCard";
import { Reveal } from "./Reveal";

export const IllustrationSection = () => {
  const { t } = useTranslation();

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
        <span className="font-serif font-normal whitespace-pre-line">{t("illustration.titleSerif")}</span>
      </h2>

      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 md:mt-14 lg:grid-cols-3">
        {illustrationProjects.map((project, index) => (
          <Reveal key={project.slug} delay={(index % 3) * 90}>
            <ProjectCard project={project} index={index} />
          </Reveal>
        ))}
      </div>
    </section>
  );
};
