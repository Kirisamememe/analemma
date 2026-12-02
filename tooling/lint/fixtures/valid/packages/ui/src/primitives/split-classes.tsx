import { tv } from "@analemma/ui/tv";

const pressable = tv({
  base: [
    "flex size-10 shrink-0 items-center justify-center",
    "rounded-control text-fg outline-hidden transition",
  ],
  variants: { current: { true: "bg-surface" } },
});

/** class を、8個までの文字列に分けて書いた部品。 */
export const SplitClasses = ({ label }: Readonly<Record<"label", string>>) => (
  <button
    aria-label={label}
    data-note="押す と 左 から ナビ が 出て 中 の リンク を 選べる"
    className={pressable({
      className: ["is-hovered:state-hover", "is-focus-shown:focus-ring"],
    })}
    type="button"
  >
    <span className="flex size-10 shrink-0 items-center justify-center rounded-control text-fg outline-hidden" />
  </button>
);
