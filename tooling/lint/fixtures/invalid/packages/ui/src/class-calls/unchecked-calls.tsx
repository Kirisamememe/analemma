import { merge } from "@analemma/ui/tv";

import { join, nest, panel, tinted } from "./styles";

const pickPadding = (wide: boolean) => (wide ? "px-6" : "px-4");
const toneClasses = { neutral: "bg-surface" };
const builtClassName = pickPadding(true);
const tableClassNames = { wide: pickPadding(true) };
const readClassNames = { wide: "unknown-class-probe" };
const paddedOptions = { className: ["px-4"] };
const changedOptions = { className: [nest.marker()] };

changedOptions.className = ["px-4"];

/** `UncheckedCalls` に渡す値。 */
type Props = {
  /** 広く取るか。 */
  readonly wide: boolean;
};

/** class の検査が中身を読めない呼び出しと変数を、className に渡す。 */
export const UncheckedCalls = ({ wide }: Props) => (
  <>
    <span className={pickPadding(wide)} />
    <span className={join("p-4")} />
    <span className={merge("p-4", pickPadding(wide))} />
    <span className={panel({ className: pickPadding(wide) })} />
    <span className={nest.marker({ class: pickPadding(wide) })} />
    <span className={merge("p-4", toneClasses.neutral)} />
    <span className={builtClassName} />
    <span className={tableClassNames.wide} />
    <span className={readClassNames.wide} />
    <span className={panel({ className: "unknown-class-probe" })} />
    <span className={panel(paddedOptions)} />
    <span className={panel(changedOptions)} />
    <span className={tinted.marker()} />
    <span className={nest.marker({ class: "unknown-class-probe" })} />
    <span className={panel({ className: ["unknown-class-probe"] })} />
  </>
);
