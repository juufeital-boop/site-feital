import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Hero } from "@/components/portfolio/Hero";
import { WorkSection } from "@/components/portfolio/WorkSection";
import { IllustrationSection } from "@/components/portfolio/IllustrationSection";
import { AboutSection } from "@/components/portfolio/AboutSection";
import { ClientsSection } from "@/components/portfolio/ClientsSection";
import { ContactSection } from "@/components/portfolio/ContactSection";
import { Marquee } from "@/components/portfolio/Marquee";

const Index = () => {
  const location = useLocation();
  const { t } = useTranslation();

  useEffect(() => {
    const hash = location.hash.slice(1);
    if (hash) {
      requestAnimationFrame(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" });
      });
    }
  }, [location.hash]);

  const marqueeItems = [
    t("marquee.identity"),
    t("marquee.branding"),
    t("marquee.illustration"),
    t("marquee.storytelling"),
    t("marquee.editorial"),
    t("marquee.characterDesign"),
    t("marquee.bookCovers"),
  ];

  return (
    <main className="min-h-screen bg-cream text-ink">
      <Hero />
      <WorkSection />
      <IllustrationSection />
      <ClientsSection />
      <AboutSection />
      <Marquee items={marqueeItems} />
      <ContactSection />
    </main>
  );
};

export default Index;
