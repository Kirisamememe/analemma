import type { ReactNode } from "react";

import { Cluster } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Link } from "@analemma/ui/primitives/navigation";
import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";

import type { Neighbor } from "./image-viewer";

/** 画像の左右に重ねる、前後の画像へのリンクに渡す値。 */
type SideLinkProps = {
  /** 移る先。 */
  neighbor: Neighbor;
  /** 表示している画像からこの向きに移る。 */
  onMove: () => void;
  /** 向きのアイコン。 */
  icon: "chevron-left" | "chevron-right";
  /** 置く側。 */
  place: "previous" | "next";
  /** タップで矢印を表示しているか。 */
  controlsVisible: boolean;
};

/** 画像の左右に重ねる、前後の画像へのリンク。 */
export const SideLink = ({
  neighbor: { href, label, attach, onKeyboardNavigate, disabled },
  onMove,
  icon,
  place,
  controlsVisible,
}: SideLinkProps): ReactNode => (
  <span
    className={merge(
      "absolute inset-y-0",
      "opacity-0 transition focus-within:opacity-100 pointer-fine:group-hover:opacity-100",
      controlsVisible ? "opacity-100" : "pointer-coarse:pointer-events-none",
      place === "previous" ? "left-0" : "right-0",
    )}
    onClickCapture={(event) => {
      if (
        disabled !== true &&
        event.detail === 0 &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey
      ) {
        onKeyboardNavigate?.();
      }
    }}
  >
    <Cluster as="span" className="h-full px-3" gap={0} wrap={false}>
      <Link
        href={href}
        variant="block"
        ref={attach}
        navigation={{ disabled: disabled ?? false, open: onMove }}
      >
        <Cluster
          as="span"
          className={[
            "size-control rounded-full",
            "bg-scrim/60 text-on-media outline outline-fg/20", // 暗い地の上でも画像の上でも、縁が見える
            "transition group-hover:bg-scrim",
            "group-focus-visible:bg-scrim group-focus-visible:outline-2 group-focus-visible:-outline-offset-2 group-focus-visible:outline-current",
          ]}
          gap={0}
          justify="center"
          wrap={false}
        >
          <Icon name={icon} size="lg" />
          <VisuallyHidden>{label}</VisuallyHidden>
        </Cluster>
      </Link>
    </Cluster>
  </span>
);
