const className = "p-4";
const other = { className: "p-4" };
const localVar = "px-4";

/** 配列や転送に見せかけた、検査できない className と誤った class を書く。 */
export const InvalidArrayAndForward = () => (
  <>
    <span className={["unknown-class-probe", "p-5"]} />
    <span
      className={[
        "flex min-w-0 grow items-center justify-between gap-2 rounded-control bg-surface p-4",
      ]}
    />
    <span className={className} />
    <span className={other.className} />
    <span className={["p-4", localVar]} />
  </>
);
