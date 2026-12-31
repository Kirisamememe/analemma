const padded = "p-4";
const active = padded.length > 0;

/** その場の条件に、検査できない値と決まりに合わない class を書く。 */
export const InvalidConditionalClassName = () => (
  <>
    <span className={active ? "p-5" : "unknown-class-probe"} />
    <span className={active ? padded : "p-4"} />
    <span className={`p-4 ${padded}`} />
    <span className={padded || "p-4"} />
    <span className={() => (active ? "p-4" : "px-4")} />
    <span className={`p-4 ${active ? "p-5" : "unknown-class-probe"}`} />
    <span className={active && "p-5"} />
    <span
      className={`p-4 ${active ? "flex size-10 shrink-0 items-center justify-center rounded-control text-fg outline-hidden grow" : ""}`}
    />
    <span className={`${active ? "bg-surface" : "bg-canvas"}/50`} />
    <span className={`p-4${active ? "px-4" : ""}`} />
  </>
);
