import { tv } from "@analemma/ui/tv";

export const navItem = tv({
  base: [
    "relative block h-control w-full rounded-control px-3",
    "text-left text-fg/60 transition",
    "is-hovered:bg-fg/5 is-hovered:text-fg is-focus-shown:focus-ring-current",
  ],
  variants: {
    current: {
      true: [
        "bg-fg/10 text-fg is-hovered:bg-fg/10",
        "after:pointer-events-none after:absolute after:inset-px after:rounded-control",
        "after:outline after:outline-fg/10 forced-colors:after:outline-line",
      ],
    },
    opensList: {
      true: [
        "is-expanded:bg-fg/5 is-expanded:text-fg",
        "group-hover/nav-select:bg-fg/5 group-hover/nav-select:text-fg",
      ],
      false: "is-pressed:state-pressed",
    },
  },
  defaultVariants: { opensList: false },
});
