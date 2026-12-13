import { merge } from "./fake-merge";

const tv = (base: string) => () => base;
const padded = tv("px-4");

/** `@analemma/ui` のものでない merge と tv の関数を、className に渡す。 */
export const FakeFunctions = () => (
  <>
    <span className={merge("p-4")} />
    <span className={padded()} />
  </>
);
