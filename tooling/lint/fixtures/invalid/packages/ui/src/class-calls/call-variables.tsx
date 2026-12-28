import { merge } from "@analemma/ui/tv";

import { join, panel } from "./styles";

/** class の検査が中身を読めない呼び出しを入れた変数を、className に渡す。 */
export const CallVariables = () => {
  const joinedClassName = join("p-4");
  const mergedClassName = merge("p-4", join("p-4"));
  const nestedClassName = panel({ className: joinedClassName });
  const boxed = panel();
  const itselfClassName = merge(itselfClassName);
  const firstClassName = merge(secondClassName);
  const secondClassName = merge(firstClassName);
  const probeClassName = panel({ className: "unknown-class-probe" });

  return (
    <>
      <span className={joinedClassName} />
      <span className={mergedClassName} />
      <span className={nestedClassName} />
      <span className={boxed} />
      <span className={itselfClassName} />
      <span className={secondClassName} />
      <span className={probeClassName} />
    </>
  );
};
