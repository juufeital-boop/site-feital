import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** Delay in ms before the reveal transition starts. */
  delay?: number;
  as?: "div" | "li" | "article";
};

/**
 * Wraps children and reveals them with a fade-up when scrolled into view.
 * Inspired by the playful scroll animations on spencergabor.work.
 */
export const Reveal = ({ children, className, delay = 0, as = "div" }: RevealProps) => {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            node.classList.add("is-visible");
            observer.unobserve(node);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );

    observer.observe(node);
    const failSafe = window.setTimeout(() => {
      if (!node.classList.contains("is-visible")) node.classList.add("is-visible");
    }, 1200);
    return () => {
      observer.disconnect();
      window.clearTimeout(failSafe);
    };
  }, []);

  const Tag = as;

  return (
    <Tag
      ref={ref}
      className={cn("reveal", className)}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
};
