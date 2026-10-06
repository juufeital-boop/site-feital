import { useEffect } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

type LightboxProps = {
  src: string;
  alt?: string;
  onClose: () => void;
};

/**
 * Fullscreen viewer for a single gallery image. Click anywhere (or press Esc)
 * to dismiss; clicking the image itself keeps it open.
 */
export const Lightbox = ({ src, alt = "", onClose }: LightboxProps) => {
  const { t } = useTranslation();

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt || t("detail.gallery")}
      onClick={onClose}
      className="fixed inset-0 z-[100] flex animate-fade-in-up items-center justify-center bg-ink/95 p-4 md:p-12"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={t("detail.closeImage")}
        className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-full border-2 border-cream bg-ink text-cream transition-transform hover:scale-110 md:right-8 md:top-8"
      >
        <X className="size-5" />
      </button>

      <img
        src={src}
        alt={alt}
        onClick={(event) => event.stopPropagation()}
        className="max-h-full max-w-full rounded-lg object-contain"
      />
    </div>
  );
};
