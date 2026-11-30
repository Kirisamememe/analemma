import { mediaLayout } from "@analemma/ui/layout/media-layout";
import { tv } from "@analemma/ui/tv";

const viewer = tv({
  slots: {
    root: "@container flex min-h-dvh flex-col bg-canvas scheme-dark md:h-dvh",
    bar: [
      "sticky top-0 z-sticky short-viewport:static",
      "flex min-h-nav-bar shrink-0 flex-wrap items-center justify-between",
      "gap-x-3 gap-y-2 py-2",
      "separator-b bg-surface px-4 @max-xs:px-1.5",
    ],
    actions: [
      "ml-auto flex max-w-full flex-wrap items-center justify-end",
      "gap-x-2 gap-y-4",
    ],
    content: "flex min-h-0 grow flex-col",
    body: mediaLayout.body(),
    stage: [
      mediaLayout.stage(),
      "group",
      "touch-pan-y touch-pinch-zoom", // 横の動きはスワイプに使い、縦の scroll と拡大は残す
    ],
    progress: [
      "absolute top-4 flex items-center gap-2",
      "rounded-surface bg-surface px-4 py-2",
      "pointer-events-none loading-state-animation forced-colors:hidden",
    ],
    missing: [
      "flex aspect-photo w-full flex-col items-center justify-center gap-2",
      "px-12 text-center text-fg-muted md:w-auto md:max-w-md",
    ],
    side: [
      "absolute inset-y-0 flex items-center px-3",
      "opacity-0 transition focus-within:opacity-100 pointer-fine:group-hover:opacity-100",
    ],
    previous: "left-0",
    next: "right-0",
    control: [
      "flex size-control items-center justify-center rounded-full",
      "bg-scrim/60 text-on-media outline outline-fg/20", // 暗い地の上でも写真の上でも、縁が見える
      "transition group-hover:bg-scrim",
      "group-focus-visible:bg-scrim group-focus-visible:outline-2 group-focus-visible:-outline-offset-2 group-focus-visible:outline-current",
    ],
    panel: [mediaLayout.panel(), "focus-visible:focus-ring-inset"],
    message: "flex grow items-center justify-center p-6",
  },
  variants: {
    controlsVisible: {
      true: { side: "opacity-100" },
      false: { side: "pointer-coarse:pointer-events-none" },
    },
  },
});

export const viewerStyle = viewer();
