import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useSections } from "@/hooks/useSections";
import { usePublishedProjects } from "@/hooks/useProjects";
import { resolveLocalizedText } from "@/types/project";

const STATIC_TAIL_SECTIONS = [{
  id: "clients",
  key: "nav.clients"
}, {
  id: "about",
  key: "nav.about"
}, {
  id: "contact",
  key: "nav.contact"
}] as const;
const SWITCHER_CLASS = "h-auto min-w-0 border-0 bg-transparent px-0 text-[11px] font-bold uppercase tracking-[1px] shadow-none focus:ring-0 focus:ring-offset-0 [&>svg]:h-3.5 [&>svg]:w-3.5";
export const Header = () => {
  const {
    t,
    i18n
  } = useTranslation();
  const { data: sections = [] } = useSections();
  const { data: publishedProjects = [] } = usePublishedProjects();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = useMemo(() => {
    const dynamicItems = sections
      .filter(
        (sec) =>
          sec.isDefault ||
          publishedProjects.some((p) => p.sections.includes(sec.id)),
      )
      .map((sec) => ({
        id: sec.anchorId,
        label: resolveLocalizedText(sec.name, i18n.language),
      }));
    const tailItems = STATIC_TAIL_SECTIONS.map(({ id, key }) => ({
      id,
      label: t(key),
    }));
    return [...dynamicItems, ...tailItems];
  }, [sections, publishedProjects, i18n.language, t]);
  const goToSection = (id: string) => {
    setMenuOpen(false);
    if (location.pathname === "/") {
      document.getElementById(id)?.scrollIntoView({
        behavior: "smooth"
      });
    } else {
      navigate(`/#${id}`);
    }
  };
  return <header className="fixed inset-x-0 top-0 z-50 border-b border-ink/20 bg-cream text-ink">
      <div className="flex h-[58px] items-center justify-between px-4 md:h-[54px] md:px-10 xl:px-14 bg-[#FF493DFF]">
        <Link to="/" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 text-[15px] font-bold uppercase tracking-[-0.5px] md:text-base">
          <img src="/images/avatar-ju-menu.png" alt="Julia Feital" className="h-7 w-7 object-cover md:h-8 md:w-8" />
          Julia Feital
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
          {navItems.map(({
          id,
          label
        }) => <button key={id} type="button" onClick={() => goToSection(id)} className="text-[11px] font-bold uppercase tracking-[1px] transition-opacity hover:opacity-60">
              {label}
            </button>)}
        </nav>

        <div className="hidden items-center gap-6 lg:flex">
          <LanguageSwitcher className={SWITCHER_CLASS} />
          <span className="text-[11px] font-bold">{t("nav.available")}</span>
        </div>

        <button type="button" aria-label={menuOpen ? t("nav.menuClose") : t("nav.menuOpen")} className="-mr-1 p-1 lg:hidden" onClick={() => setMenuOpen(open => !open)}>
          {menuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>

      {menuOpen && <div className="fixed inset-x-0 bottom-0 top-[58px] flex flex-col bg-cream px-4 pb-8 lg:hidden">
          <nav aria-label="Mobile" className="flex flex-1 flex-col justify-center gap-3 border-b border-ink/20">
            {navItems.map(({
          id,
          label
        }) => <button key={id} type="button" onClick={() => goToSection(id)} className="py-2 text-left font-display text-5xl font-extrabold uppercase leading-none tracking-[-0.02em]">
                {label}
              </button>)}
          </nav>
          <div className="flex items-center justify-between pt-6">
            <span className="text-[11px] font-bold">{t("nav.available")}</span>
            <LanguageSwitcher className={SWITCHER_CLASS} />
          </div>
        </div>}
    </header>;
};