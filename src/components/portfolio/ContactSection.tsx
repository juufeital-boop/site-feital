import { ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
const CONTACTS = [{
  key: "email",
  href: "mailto:juufeital@gmail.com",
  labelKey: "contact.emailLabel",
  valueKey: "contact.emailValue",
  external: false
}, {
  key: "behance",
  href: "https://behance.net/jfeital",
  labelKey: "contact.behanceLabel",
  valueKey: "contact.behanceValue",
  external: true
}, {
  key: "instagram",
  href: "https://instagram.com/juufeital",
  labelKey: "contact.instagramLabel",
  valueKey: "contact.instagramValue",
  external: true
}] as const;
export const ContactSection = () => {
  const {
    t
  } = useTranslation();
  return <section id="contact" className="scroll-mt-14 px-4 pb-12 pt-14 text-ink md:px-10 md:pb-16 md:pt-16 xl:px-14 bg-[#0C9B6DFF]">
      <h2 className="font-display text-[15vw] font-extrabold uppercase leading-[0.95] tracking-[-0.035em] text-cream sm:text-[90px] md:text-[110px] lg:text-[155px] xl:text-[172px]">
        {t("contact.titleLine1")}
        <span className="block font-serif font-normal tracking-[-0.02em] text-ink">
          {t("contact.titleLine2")}
        </span>
      </h2>

      <p className="mt-8 max-w-xl text-lg font-medium text-ink/90 md:mt-10 md:text-xl">
        {t("contact.note")}
      </p>

      <div className="mt-10 grid grid-cols-1 gap-6 md:mt-14 md:grid-cols-3">
        {CONTACTS.map(contact => <a key={contact.key} href={contact.href} target={contact.external ? "_blank" : undefined} rel={contact.external ? "noreferrer" : undefined} aria-label={contact.external ? t("contact.newTab") : undefined} className="group block px-4 py-5 transition-transform hover:-translate-y-1 border-[1px]">
            <span className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.5px]">
              {t(contact.labelKey)}
              <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
            <span className="mt-2 block text-base font-semibold md:text-[18px]">
              {t(contact.valueKey)}
            </span>
          </a>)}
      </div>
    </section>;
};