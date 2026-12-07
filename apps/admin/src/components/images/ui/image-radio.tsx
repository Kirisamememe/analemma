import type { ComponentProps, ReactNode } from "react";

import { Overlay } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Icon } from "@analemma/ui/primitives/graphics";
import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";

/** 画像の上に選択状態を表示する radio。 */
export const ImageRadio = ({
  checked = false,
  disabled,
  name,
  id,
  ref,
  onChange,
}: Pick<
  ComponentProps<"input">,
  "checked" | "disabled" | "id" | "name" | "ref" | "onChange"
>): ReactNode => (
  <>
    <VisuallyHidden>
      <input
        checked={checked}
        disabled={disabled}
        id={id}
        name={name}
        ref={ref}
        type="radio"
        onChange={onChange}
      />
    </VisuallyHidden>
    <Overlay
      align="center"
      aria-hidden
      as="span"
      className={merge(
        "size-6 rounded-full bg-surface text-fg shadow-control",
        "opacity-0 transition-opacity group-hover:opacity-100 group-has-focus-visible:opacity-100 pointer-coarse:opacity-100",
        "forced-colors:outline",
        checked &&
          "border-2 border-current bg-success text-on-media opacity-100",
      )}
      placement="top-end"
    >
      {checked && (
        <span className="text-on-success">
          <Icon name="check" size="sm" weight="bold" />
        </span>
      )}
    </Overlay>
  </>
);
