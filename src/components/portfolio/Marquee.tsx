import { ArrowDownRight } from "lucide-react";

type MarqueeProps = {
  items: string[];
  className?: string;
};

/**
 * Editorial infinite marquee ("letreiro").
 *
 * Two pixel-identical groups (each group = 2 copies of the item list) slide
 * continuously to the left via a pure-CSS `translateX(0 -> -50%)` linear
 * animation. Because the track moves by exactly half its own width and both
 * halves are identical, the moment one cycle ends the next begins at the exact
 * same visual position — no jump, gap or reset. No JS, no interaction needed.
 */
export const Marquee = ({ items, className = "" }: MarqueeProps) => {
  const group = [...items, ...items];

  const renderGroup = (keyPrefix: string) => (
    <div key={keyPrefix} className="flex shrink-0 items-center">
      {group.map((item, index) => (
        <span
          key={`${keyPrefix}-${index}`}
          className="flex items-center font-display text-2xl font-extrabold uppercase tracking-[-0.02em] md:text-4xl"
        >
          <span className="px-6 md:px-10">{item}</span>
          <ArrowDownRight className="size-5 rotate-90 text-yellow md:size-7" />
        </span>
      ))}
    </div>
  );

  return (
    <div
      className={`relative overflow-hidden whitespace-nowrap border-y-2 border-ink bg-blue py-4 text-cream ${className}`}
      aria-hidden="true"
    >
      <div className="flex w-max animate-marquee items-center will-change-transform">
        {renderGroup("a")}
        {renderGroup("b")}
      </div>
    </div>
  );
};
