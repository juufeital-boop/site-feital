import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { DraggableStar } from "@/components/portfolio/DraggableStar";

export const Hero = () => {
  const { t } = useTranslation();
  const heroRef = useRef<HTMLElement>(null);

  return (
    <section
      ref={heroRef}
      className="relative border-b border-ink/20 px-4 pb-10 pt-[92px] text-ink md:px-10 md:pb-16 md:pt-[110px] xl:px-14 bg-[#FF493DFF] text-[19px]"
    >
      {/* draggable, slowly-spinning stars overlapping the title */}
      <DraggableStar
        src="/images/ativo6.png"
        className="left-[5%] top-[18%] md:left-[9%] md:top-[50%]"
        imgClassName="h-14 w-14 md:h-24 md:w-24"
        constraintsRef={heroRef}
      />
      <DraggableStar
        src="/images/ativo5.png"
        className="left-[40%] top-[24%] md:left-[66%] md:top-[45%]"
        imgClassName="h-16 w-16 md:h-28 md:w-28"
        constraintsRef={heroRef}
      />
      <DraggableStar
        src="/images/ativo6.png"
        className="left-[15%] top-[30%] md:left-[36%] md:top-[74%]"
        imgClassName="h-12 w-12 md:h-20 md:w-20"
        spin="reverse"
        constraintsRef={heroRef}
      />

      {/* the girl's head, above the bio at the bottom-right, still draggable + spinning */}
      <DraggableStar
        src="/images/ativo1-6.png"
        className="bottom-24 right-4 md:bottom-[130px] md:right-[30px]"
        imgClassName="h-28 w-auto md:h-44 xl:h-52"
        spin="reverse"
        constraintsRef={heroRef}
      />

      <div className="flex flex-col gap-6 md:gap-8 md:pr-[30%] xl:pr-[24%]">
        <h1 className="font-display font-extrabold uppercase tracking-[-0.03em] pt-[0px] pr-[0px] pb-[0px] pl-[0px] mt-[0px] mr-[20px] mb-[0px] ml-[20px] text-[clamp(2.5rem,16vw,150px)] whitespace-pre-line leading-[0.8]">
          {t("hero.kicker")}
        </h1>

        <p className="font-serif font-normal tracking-[-0.01em] text-balance text-[clamp(2rem,13vw,150px)] pt-[0px] pr-[0px] pb-[0px] pl-[0px] mt-[0px] mr-[20px] mb-[0px] ml-[20px] whitespace-pre-line leading-[0.85]">
          {t("hero.titleSerif")}
        </p>
      </div>

      {/* intro text, bottom-right, 30px from the page edge */}
      <div className="mt-10 flex items-start md:absolute md:bottom-4 md:right-[30px] md:mt-0 md:justify-end">
        <p className="whitespace-pre-line text-[26px] leading-snug md:max-w-[320px] md:text-right">
          {t("hero.paragraph")}
        </p>
      </div>
    </section>
  );
};
