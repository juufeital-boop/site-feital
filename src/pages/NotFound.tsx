import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

const NotFound = () => {
  const location = useLocation();
  const { t } = useTranslation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-cream px-4 text-center text-ink">
      <h1 className="font-display text-[20vw] font-extrabold uppercase leading-none tracking-[-0.03em] md:text-[180px]">
        404
      </h1>
      <p className="text-lg md:text-xl">{t("notFound.title")}</p>
      <Link
        to="/"
        className="mt-4 rounded-full bg-blue px-6 py-2.5 text-[11px] font-bold uppercase tracking-[0.7px] text-white transition-transform hover:scale-[1.03]"
      >
        {t("notFound.actions.backHome")}
      </Link>
    </div>
  );
};

export default NotFound;
