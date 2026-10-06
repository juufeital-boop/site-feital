import { useTranslation } from "react-i18next";
export const AboutSection = () => {
  const {
    t
  } = useTranslation();
  return <section id="about" className="scroll-mt-14 border-b border-ink/20 bg-cream px-4 py-16 text-ink md:px-10 md:py-24 xl:px-14">
      <p className="text-[11px] font-bold uppercase tracking-[1.2px]">
        {t("about.kicker")}
      </p>

      <div className="mt-10 grid grid-cols-1 gap-10 md:mt-14 md:grid-cols-12 md:gap-16">
        <div className="relative md:col-span-5">
          <img src="/images/julia-feital.jpg" alt={t("about.photoAlt")} className="aspect-[3/4] w-full border-2 border-ink object-cover md:absolute md:inset-0 md:aspect-auto md:h-full" />
        </div>
        <div className="md:col-span-7">
          <p className="font-display font-extrabold tracking-[-0.01em] text-[75px] pt-[0px] pr-[0px] pb-[0px] pl-[0px] mt-[0px] mr-[20px] mb-[0px] ml-[20px] leading-[1]">
            {t("about.statement.p1")}
          </p>
          <p className="text-xl leading-relaxed md:text-2xl pt-[0px] pr-[0px] pb-[0px] pl-[0px] mt-[24px] mr-[20px] mb-[0px] ml-[20px]">
            {t("about.statement.p2")}
          </p>
          <p className="max-w-md text-sm leading-relaxed md:text-[15px] pt-[0px] pr-[0px] pb-[0px] pl-[0px] mt-[32px] mr-[20px] mb-[0px] ml-[20px]">
            {t("about.sub")}
          </p>
        </div>
      </div>
    </section>;
};