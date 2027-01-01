import type { ReactNode } from "react";

import type { ClassName } from "@analemma/ui/merge";
import { Icon, type IconName, Spinner } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

import { LeadingIcon } from "./leading-icon";
import { Pressable, type PressableProps } from "./pressable";

const button = tv({
  slots: {
    base: [
      "inline-grid min-h-min place-items-center",
      "border transition",
      "is-hovered:state-hover is-pressed:state-pressed is-pending:cursor-wait is-disabled:state-disabled",
    ],
    face: "col-start-1 row-start-1 flex items-center gap-2 py-1",
    leading: "",
    progress: "col-start-1 row-start-1",
  },
  variants: {
    tone: {
      primary: "border-transparent bg-primary text-on-primary shadow-control",
      secondary: "bg-surface text-fg shadow-control",
      quiet: "border-transparent text-fg",
      muted: "border-transparent bg-surface-muted text-fg",
      danger:
        "border-transparent bg-danger-strong text-on-danger-strong shadow-control",
      accent: "border-accent/80 bg-accent/5 text-accent",
    },
    size: {
      md: "h-control px-4",
      sm: "h-control-sm px-3",
    },
    iconOnly: {
      true: "aspect-square px-0",
      false: {},
    },
    rounded: {
      control: "rounded-control",
      xs: "rounded-xs",
      full: {
        base: "relative max-w-full min-w-0 rounded-full pointer-coarse:after:absolute pointer-coarse:after:-inset-1.5 pointer-coarse:after:rounded-full",
        face: "max-w-full min-w-0",
      },
    },
    leadingIcon: {
      true: {},
    },
    pending: {
      cover: { face: "opacity-0" },
      leading: {},
      pulse: { face: "animate-pulse", progress: "opacity-0" },
    },
    shrink: {
      true: { base: "max-w-full min-w-0", face: "max-w-full min-w-0" },
    },
  },
  compoundVariants: [
    {
      size: "md",
      leadingIcon: true,
      class: { face: "gap-1.5", leading: "-ms-1" },
    },
    {
      size: "sm",
      leadingIcon: true,
      class: { face: "gap-1.5", leading: "-ms-0.5" },
    },
  ],
});

/** 送信中の見せ方。 */
type PendingLook = "cover" | "leading" | "pulse";

/** 送信中の見せ方を決めるための、ボタンの形。 */
type Shape = {
  /** 見た目の用途。 */
  tone: Props["tone"];
  /** アイコンだけか。 */
  iconOnly: boolean;
  /** 先頭アイコンがあるか。 */
  leadingIcon: boolean;
};

/** 送信中の見せ方を、ボタンの形から選ぶ。 */
const pendingLookOf = ({ tone, iconOnly, leadingIcon }: Shape): PendingLook => {
  if (tone !== "quiet" || iconOnly) return "cover"; // 背景が無いと、文言を消したとき spinner だけが浮く

  return leadingIcon ? "leading" : "pulse";
};

/** ボタンの中身(文言か、アクセシブルな名前を付けたアイコン)。 */
type ButtonContent =
  | {
      /** ボタンの文言。 */
      children: ReactNode;
      /** 文言の前に添えるアイコン。 */
      icon?: IconName | undefined;
      /** アクセシブルな名前。 */
      "aria-label"?: string | undefined;
    }
  | {
      /** ボタンの文言(アイコンだけのボタンでは使わない)。 */
      children?: undefined;
      /** 文言の代わりに出すアイコン。 */
      icon: IconName;
      /** アクセシブルな名前(アイコンだけでは名前にならないので必ず付ける)。 */
      "aria-label": string;
    };

/** 送信中の状態と、それを伝える名前。 */
export type PendingState =
  | {
      /** 送信中か。 */
      isPending?: undefined;
      /** 送信中であることを伝える、アクセシブルな名前。 */
      pendingLabel?: undefined;
    }
  | {
      /** 送信中か(押せなくし、待っていることを示す)。 */
      isPending: boolean;
      /** 送信中であることを伝える、アクセシブルな名前。 */
      pendingLabel: string;
    };

/** ボタンに渡す値。 */
type Props = ButtonContent &
  PendingState &
  Pick<
    PressableProps,
    | "form"
    | "type"
    | "isDisabled"
    | "onPress"
    | "ref"
    | "aria-pressed"
    | "aria-controls"
    | "aria-expanded"
    | "aria-describedby"
  > & {
    /** 見た目の用途。 */
    tone?: "primary" | "secondary" | "quiet" | "danger" | "muted" | "accent";
    /** 高さ。 */
    size?: "md" | "sm";
    /** `icon` で指定したアイコンの線の太さ。 */
    iconWeight?: "regular" | "bold";
    /** 角の丸み。 */
    rounded?: "control" | "xs" | "full";
    /** 親の幅に合わせて縮められるようにするか。 */
    shrink?: boolean;
    /** 呼び出し元が足す class。 */
    className?: ClassName | undefined;
  };

/** 操作のボタン。 */
export const Button = ({
  tone = "secondary",
  size = "md",
  type = "button",
  form,
  isPending = false,
  pendingLabel,
  isDisabled,
  onPress,
  ref,
  icon,
  iconWeight = "regular",
  rounded = "control",
  shrink = false,
  "aria-label": ariaLabel,
  "aria-pressed": pressed,
  "aria-controls": controls,
  "aria-expanded": expanded,
  "aria-describedby": describedBy,
  className,
  children,
}: Props): ReactNode => {
  const iconOnly = icon !== undefined && children === undefined;
  const leadingIcon = icon !== undefined && children !== undefined;
  const leadingIconSize = size === "sm" ? "sm" : "md";

  const pending = isPending
    ? pendingLookOf({ tone, iconOnly, leadingIcon })
    : undefined;

  const leadingPendingLabel = pending === "leading" ? pendingLabel : undefined;

  const facePendingLabel =
    isPending && pending !== "leading" ? pendingLabel : undefined;

  const style = button({
    tone,
    size,
    iconOnly,
    leadingIcon,
    pending,
    rounded,
    shrink,
  });

  return (
    <Pressable
      aria-controls={controls}
      aria-describedby={describedBy}
      aria-expanded={expanded}
      aria-label={ariaLabel}
      aria-pressed={pressed}
      className={style.base({
        className: [typography({ role: "label" }), className],
      })}
      form={form}
      isDisabled={isDisabled}
      isPending={isPending}
      onPress={onPress}
      ref={ref}
      type={type}
    >
      {facePendingLabel !== undefined && (
        <Spinner className={style.progress()} label={facePendingLabel} />
      )}
      <span className={style.face()}>
        {iconOnly && <Icon name={icon} weight={iconWeight} />}
        {leadingIcon && (
          <LeadingIcon
            className={style.leading()}
            name={icon}
            pendingLabel={leadingPendingLabel}
            size={leadingIconSize}
            weight={iconWeight}
          />
        )}
        {children}
      </span>
    </Pressable>
  );
};
