const padded = "p-4";
const active = padded.length > 0;

/** その場の条件に、検査できない値と決まりの外の class を書く。 */
export const InvalidConditionalClassName = () => (
  <>
    <span className={active ? "p-5" : "unknown-class-probe"} />
    <span className={active ? padded : "p-4"} />
    <span className={`p-4 ${padded}`} />
    <span className={padded || "p-4"} />
    <span className={() => (active ? "p-4" : "px-4")} />
  </>
);
