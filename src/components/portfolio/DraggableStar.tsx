import { motion } from "framer-motion";
import type { RefObject } from "react";

type DraggableStarProps = {
  src: string;
  /** Position + z-index classes for the absolute wrapper. */
  className?: string;
  /** Size classes for the image itself. */
  imgClassName?: string;
  /** Spin animation variant (defaults to a slow clockwise spin). */
  spin?: "normal" | "reverse" | "none";
  /** The hero section the element can be dragged inside. */
  constraintsRef: RefObject<HTMLElement | null>;
};

const SPIN_CLASS: Record<NonNullable<DraggableStarProps["spin"]>, string> = {
  normal: "animate-spin-slow",
  reverse: "animate-spin-slow-reverse",
  none: "",
};

/**
 * Decorative floating element (white star or the girl's head) over the hero.
 * It can be grabbed with the mouse (or touch) and dragged to any corner of the
 * section; on release it glides to a stop thanks to framer-motion's drag
 * momentum (inertia/deceleration). It also spins very slowly, pausing while
 * the user hovers it. The rotation lives on the inner <img> and the drag on the
 * wrapper, so the two transforms never fight.
 */
export const DraggableStar = ({
  src,
  className = "",
  imgClassName = "",
  spin = "normal",
  constraintsRef,
}: DraggableStarProps) => (
  <motion.div
    drag
    dragMomentum
    dragConstraints={constraintsRef}
    dragElastic={0.15}
    dragTransition={{ power: 0.25, timeConstant: 500 }}
    whileHover={{ scale: 1.15 }}
    whileTap={{ scale: 0.9 }}
    className={`group absolute z-10 touch-none select-none cursor-grab active:cursor-grabbing ${className}`}
  >
    <img
      src={src}
      alt=""
      aria-hidden="true"
      className={`pointer-events-none object-contain group-hover:[animation-play-state:paused] ${SPIN_CLASS[spin]} ${imgClassName}`}
    />
  </motion.div>
);
