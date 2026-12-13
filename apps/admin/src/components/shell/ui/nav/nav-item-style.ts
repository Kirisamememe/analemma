import { tv } from "@analemma/ui/tv";

export const navItem = tv({
  base: [
    "relative block h-control w-full rounded-control px-3",
    "text-left text-fg-muted transition",
    "is-hovered:state-hover is-hovered:text-fg is-focus-shown:focus-ring",
  ],
  variants: {
    current: {
      true: [
        "bg-surface text-fg shadow-control",
        "after:pointer-events-none after:absolute after:inset-0 after:rounded-control",
        "after:outline after:outline-fg/10 forced-colors:after:outline-line is-hovered:after:outline-fg/20",
      ],
    },
    opensList: {
      true: [
        "is-expanded:state-hover is-expanded:text-fg",
        "group-hover/nav-select:state-hover group-hover/nav-select:text-fg",
      ],
      false: "is-pressed:state-pressed",
    },
  },
  defaultVariants: { opensList: false },
});
