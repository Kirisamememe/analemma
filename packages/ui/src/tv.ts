import {
  createTV,
  createTwMerge,
  type TWMergeConfig,
} from "tailwind-variants/config";

const SCALE = [
  "2xs",
  "xs",
  "sm",
  "base",
  "lg",
  "xl",
  "2xl",
  "3xl",
  "4xl",
  "5xl",
];

const MERGE_CONFIG: TWMergeConfig = {
  extend: {
    theme: {
      blur: ["media"],
      color: [
        "canvas",
        "surface",
        "surface-sunken",
        "surface-muted",
        "surface-inset",
        "surface-raised",
        "surface-nav",
        "fg",
        "fg-muted",
        "line",
        "line-strong",
        "focus",
        "primary",
        "on-primary",
        "danger-strong",
        "on-danger-strong",
        "accent",
        "accent-strong",
        "on-accent-strong",
        "info",
        "success",
        "warning",
        "danger",
        "on-info",
        "on-success",
        "on-warning",
        "on-danger",
        "scrim",
        "on-media",
      ],
      text: SCALE,
      leading: SCALE,
      spacing: ["panel"],
      radius: ["xs", "control", "surface"],
      shadow: ["control", "overlay"],
      container: ["xs", "sm", "md", "lg", "xl", "2xl"],
      ease: ["standard", "exit"],
      animate: ["spin", "pulse"],
    },
    classGroups: {
      h: ["h-control", "h-control-sm", "h-field"],
      top: ["top-toast"],
      size: [
        "size-icon-xs",
        "size-icon-sm",
        "size-icon",
        "size-icon-lg",
        "size-icon-xl",
        "size-control",
      ],
      w: ["w-sheet"],
      "border-w": ["border-icon"],
      z: [{ z: ["sticky", "overlay", "toast"] }],
      delay: ["loading-delay"],
      duration: [{ duration: ["fast", "normal"] }],
      translate: ["state-pressed"],
      "focus-ring": [
        "focus-ring",
        "focus-ring-inset",
        "focus-ring-flush",
        "focus-ring-current",
      ],
      separator: ["separator-t", "separator-b", "separator-s", "separator-e"],
      "color-scheme": [
        "scheme-dark",
        "scheme-light",
        "scheme-page",
        "scheme-inverse",
      ],
    },
  },
};

/** デザインシステムの名前を入れた、class を merge する関数。 */
export const merge = createTwMerge(MERGE_CONFIG);

/** デザインシステムの名前を入れた merge を使う、tailwind-variants の `tv`。 */
export const tv = createTV({ twMergeConfig: MERGE_CONFIG });
