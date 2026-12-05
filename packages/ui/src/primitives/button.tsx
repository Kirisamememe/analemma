import type { ReactNode, Ref } from "react";
import { Button as AriaButton, ProgressBar } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { Icon, type IconName, Spinner } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const button = tv({
  slots: {
    base: [
      "inline-grid min-h-min place-items-center",
      "border outline-hidden transition",
      "is-hovered:state-hover is-focus-shown:focus-ring is-pressed:state-pressed is-pending:cursor-wait is-disabled:state-disabled",
    ],
    face: "col-start-1 row-start-1 flex items-center gap-2 py-1",
    leading: "flex shrink-0",
    progress: "col-start-1 row-start-1",
  },
  variants: {
    tone: {
      primary: "border-transparent bg-primary text-on-primary shadow-control",
      secondary: "bg-surface text-fg shadow-control",
      quiet: "border-transparent text-fg",
      muted: "border-transparent bg-surface-muted text-fg",
      option: {
        base: "w-full justify-items-stretch border-transparent text-fg",
        face: "min-w-0",
      },
      dashed:
        "w-full justify-items-start border-dashed border-line-strong text-start text-fg",
      danger:
        "border-transparent bg-danger-strong text-on-danger-strong shadow-control",
    },
    size: {
      md: "h-control px-4",
      sm: "h-control-sm px-3",
      "sm-to-md": [
        "relative h-control-sm px-3 whitespace-nowrap md:h-control md:px-4",
        "max-md:after:absolute max-md:after:inset-x-0 max-md:after:-inset-y-2",
      ],
      row: "min-h-11 px-3 md:min-h-10",
      card: "min-h-11 px-3 py-2 md:min-h-16",
      item: {
        base: "px-2 text-start",
        face: "items-start",
      },
    },
    iconOnly: {
      true: "aspect-square px-0",
      false: {
        base: "@max-3xs/nested-form:max-w-full @max-3xs/nested-form:px-1",
        face: "@max-3xs/nested-form:wrap-anywhere",
      },
    },
    rounded: {
      control: "rounded-control",
      xs: "rounded-xs",
      end: "shrink-0 rounded-e-full",
      full: {
        base: "relative max-w-full min-w-0 rounded-full pointer-coarse:after:absolute pointer-coarse:after:-inset-1.5 pointer-coarse:after:rounded-full",
        face: "max-w-full min-w-0",
      },
    },
    leadingIcon: {
      true: {},
    },
    isPending: {
      true: { face: "opacity-0" },
    },
    shrink: {
      true: { base: "max-w-full min-w-0", face: "max-w-full min-w-0" },
    },
  },
  compoundVariants: [
    {
      size: "sm-to-md",
      iconOnly: true,
      class: { base: "max-md:after:-inset-x-2 md:px-0" },
    },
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
type ButtonProps = ButtonContent &
  PendingState & {
    /** 見た目の用途。 */
    tone?:
      | "primary"
      | "secondary"
      | "quiet"
      | "danger"
      | "dashed"
      | "muted"
      | "option";
    /** 高さ(`sm-to-md` は画面の幅で変わる)。 */
    size?: "row" | "card" | "item" | "md" | "sm" | "sm-to-md";
    /** `icon` で指定したアイコンの線の太さ。 */
    iconWeight?: "regular" | "bold";
    /** 角の丸み。 */
    rounded?: "control" | "xs" | "full" | "end";
    /** 親の幅に合わせて縮められるようにするか。 */
    shrink?: boolean;
    /** 送信先のフォームの ID。 */
    form?: string | undefined;
    /** フォームを送るボタンか。 */
    type?: "button" | "submit";
    /** 押せないか。 */
    isDisabled?: boolean;
    /** 押したときに呼ぶ関数。 */
    onPress?: () => void;
    /** ボタンの要素(focus を移すときに使う)。 */
    ref?: Ref<HTMLButtonElement> | undefined;
    /** 切り替えボタンの選択状態。 */
    "aria-pressed"?: boolean | undefined;
    /** 開閉する領域の ID。 */
    "aria-controls"?: string;
    /** 領域が展開されているか。 */
    "aria-expanded"?: boolean;
    /** ボタンを説明する要素の ID。 */
    "aria-describedby"?: string | undefined;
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
  isDisabled = false,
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
}: ButtonProps): ReactNode => {
  const shownPendingLabel = isPending ? pendingLabel : undefined;

  const attributes = {
    ...(pressed === undefined ? {} : { "aria-pressed": pressed }),
    ...(expanded === undefined ? {} : { "aria-expanded": expanded }),
    ...(controls === undefined ? {} : { "aria-controls": controls }),
    ...(ariaLabel === undefined ? {} : { "aria-label": ariaLabel }),
    ...(describedBy === undefined ? {} : { "aria-describedby": describedBy }),
    ...(form === undefined ? {} : { form }),
  };

  const iconOnly = icon !== undefined && children === undefined;
  const leadingIcon = icon !== undefined && children !== undefined;
  const leadingIconSize = size === "sm" ? "sm" : "md";

  const style = button({
    tone,
    size,
    iconOnly,
    leadingIcon,
    isPending,
    rounded,
    shrink,
  });

  const role = size === "item" ? "body" : "label";

  return (
    <AriaButton
      className={style.base({ className: [typography({ role }), className] })}
      isDisabled={isDisabled}
      isPending={isPending}
      onPress={() => onPress?.()}
      ref={ref}
      type={type}
      {...attributes}
    >
      {shownPendingLabel !== undefined && (
        <ProgressBar
          aria-label={shownPendingLabel}
          className={style.progress()}
          isIndeterminate
        >
          <Spinner />
        </ProgressBar>
      )}
      <span className={style.face()}>
        {iconOnly && <Icon name={icon} weight={iconWeight} />}
        {leadingIcon && (
          <span className={style.leading()}>
            <Icon name={icon} size={leadingIconSize} weight={iconWeight} />
          </span>
        )}
        {children}
      </span>
    </AriaButton>
  );
};
