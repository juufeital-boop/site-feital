import { useTranslation } from "react-i18next";
export const ClientsSection = () => {
  const {
    t
  } = useTranslation();
  return <section id="clients" className="scroll-mt-14 bg-yellow px-5 py-16 text-ink md:px-20 md:py-20 lg:px-24 xl:px-28">
      <p className="text-[11px] font-bold uppercase tracking-[1.2px]">
        {t("clients.kicker")}
      </p>

      <img
        src="https://cdn.enter.pro/visual_resources/100547415/9b29b520af8845deb8d89e06c2c48286/9109341e.png"
        alt={t("clients.kicker")}
        loading="lazy"
        className="mt-14 w-full h-auto md:px-[90px]"
      />
    </section>;
};