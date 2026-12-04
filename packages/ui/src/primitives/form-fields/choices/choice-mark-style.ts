import { tv } from "@analemma/ui/tv";

/** チェックボックスの箱。 */
export const checkboxBox = tv({
  base: [
    "flex size-icon items-center justify-center",
    "rounded-xs border border-line-strong bg-surface shadow-control transition",
    "group-is-hovered:state-hover group-is-focus-shown:focus-ring group-is-pressed:state-pressed",
    "group-is-selected:border-primary group-is-selected:bg-primary group-is-selected:text-on-primary",
    "group-is-invalid:border-danger not-forced-colors:group-is-invalid:outline-danger",
  ],
});

/** ラジオボタンの円。 */
export const radioCircle = tv({ extend: checkboxBox, base: "rounded-full" });
