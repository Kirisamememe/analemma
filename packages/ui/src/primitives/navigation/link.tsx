import type { MouseEvent, ReactNode, Ref } from "react";
import { Link as AriaLink } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";

const link = tv({
  base: "rounded-xs outline-hidden is-focus-shown:focus-ring",
  variants: {
    variant: {
      inline: "text-fg underline underline-offset-2 is-hovered:decoration-2",
      block: "group block rounded-control transition is-pressed:state-pressed",
      stretched: [
        "inline-flex max-w-full min-w-0 text-fg underline-offset-2 is-hovered:underline",
        "after:absolute after:inset-0 after:rounded-control",
      ],
      none: "",
    },
    shrink: {
      true: "max-w-full min-w-0",
    },
  },
});

/** リンクに渡す値。 */
export type LinkProps = {
  /** リンクのアクセシブルな名前。 */
  "aria-label"?: string | undefined;
  /** リンクの説明を持つ要素の ID。 */
  "aria-describedby"?: string | undefined;
  /** 今いる場所を示すリンクか。 */
  "aria-current"?: "page" | boolean | undefined;
  /** 行き先。 */
  href: string;
  /** 押したときに呼ぶ関数。 */
  onPress?: (() => void) | undefined;
  /** 取得を待つ間も focus を保つリンクの移動方法。 */
  navigation?:
    | {
        /** 一時的に移動できないか。 */
        disabled: boolean;
        /** 通常のクリックで同じタブに行き先を開く。 */
        open: () => void;
      }
    | undefined;
  /** リンクの見た目(variant)。 */
  variant?: "inline" | "block" | "stretched" | "none";
  /** 横並びの中で中身より狭く縮められるか。 */
  shrink?: boolean;
  /** リンクの中身(文言か、包む中身)。 */
  children: ReactNode;
  /** リンクの要素(focus を移すときに使う)。 */
  ref?: Ref<HTMLAnchorElement> | undefined;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** アプリの中を移るリンク。 */
export const Link = ({
  href,
  navigation,
  onPress,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  "aria-current": ariaCurrent,
  variant = "inline",
  shrink = false,
  children,
  ref,
  className,
}: LinkProps): ReactNode => {
  if (navigation !== undefined) {
    const open = (event: MouseEvent<HTMLAnchorElement>): void => {
      if (
        navigation.disabled ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey
      ) {
        return;
      }

      event.preventDefault();
      onPress?.();
      navigation.open();
    };

    return (
      <a
        aria-current={ariaCurrent}
        aria-describedby={describedBy}
        aria-disabled={navigation.disabled || undefined}
        aria-label={ariaLabel}
        className={link({
          variant,
          shrink,
          className: [
            navigation.disabled
              ? "focus-visible:focus-ring"
              : "focus-visible:focus-ring active:state-pressed",
            className,
          ],
        })}
        href={navigation.disabled ? undefined : href}
        ref={ref}
        role={navigation.disabled ? "link" : undefined}
        tabIndex={0}
        onClick={open}
      >
        {children}
      </a>
    );
  }

  const aria = {
    ...(ariaLabel === undefined ? {} : { "aria-label": ariaLabel }),
    ...(describedBy === undefined ? {} : { "aria-describedby": describedBy }),
    ...(ariaCurrent === undefined ? {} : { "aria-current": ariaCurrent }),
    ...(onPress === undefined
      ? {}
      : {
          onPress: () => {
            onPress();
          },
        }),
  };

  return (
    <AriaLink
      {...aria}
      className={link({ variant, shrink, className })}
      href={href}
      ref={ref}
    >
      {children}
    </AriaLink>
  );
};
