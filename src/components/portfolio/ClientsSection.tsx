import { useTranslation } from "react-i18next";
export const ClientsSection = () => {
  const {
    t
  } = useTranslation();
  return <section id="clients" className="scroll-mt-14 bg-yellow px-5 py-16 text-ink md:px-20 md:py-20 lg:px-24 xl:px-28">
      <p className="text-[11px] font-bold uppercase tracking-[1.2px]">
        {t("clients.kicker")}
      </p>

      <picture>
        <source srcSet="/images/clients.webp" type="image/webp" />
        <img
          src="/images/clients.png"
          alt={t("clients.kicker")}
          loading="lazy"
          decoding="async"
          width={2560}
          height={397}
          className="mt-14 w-full h-auto md:px-[90px]"
        />
      </picture>
    </section>;
};