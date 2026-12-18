import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { resolveLocalizedText, type ProjectDoc } from "@/types/project";

type ProjectCardProps = {
  project: ProjectDoc;
  index: number;
  className?: string;
};

export const ProjectCard = ({ project, index, className }: ProjectCardProps) => {
  const { i18n } = useTranslation();
  const title = resolveLocalizedText(project.title, i18n.language);
  const category = resolveLocalizedText(project.category, i18n.language);

  return (
    <Link
      to={`/work/${project.slug}`}
      className={cn(
        "group block h-full overflow-hidden rounded-2xl border-2 border-ink bg-cream text-ink transition-transform duration-300 ease-out hover:-translate-y-1.5 hover:-rotate-1 hover:shadow-[6px_6px_0_0_theme(colors.ink)]",
        className,
      )}
    >
      <div className="flex h-full flex-col">
        <div
          className={cn(
            "relative aspect-[5/4] overflow-hidden",
            project.gradientClass,
          )}
        >
          {project.image && (
            <img
              src={project.image}
              alt={title}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
          )}
          <span className="absolute left-4 top-4 rounded-full bg-cream/90 px-2 py-0.5 text-[11px] font-bold tracking-[0.5px] md:hidden">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="absolute right-4 top-4 flex items-center gap-1 rounded-full bg-cream/90 px-2 py-0.5 text-[11px] font-bold tracking-[0.5px] md:hidden">
            {project.year}
            <ArrowUpRight className="size-3" />
          </span>
          <span className="absolute right-4 top-4 hidden h-9 w-9 items-center justify-center rounded-full bg-cream opacity-0 transition-opacity group-hover:opacity-100 md:flex">
            <ArrowUpRight className="size-4" />
          </span>
        </div>
        <div className="mt-auto flex items-end justify-between border-t-2 border-ink px-4 py-3 md:px-5 md:py-4">
          <div>
            <h3 className="text-lg font-bold tracking-[-0.4px] md:text-[19px]">
              {title}
            </h3>
            <p className="mt-0.5 text-[11px]">{category}</p>
          </div>
          <span className="hidden items-center gap-1.5 text-[11px] font-bold md:flex">
            {project.year}
            <ArrowUpRight className="size-3" />
          </span>
        </div>
      </div>
    </Link>
  );
};
