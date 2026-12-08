import { tv } from "@analemma/ui/tv";

/** 枠の class を組む関数。 */
export const panel = tv({ base: "rounded-surface bg-surface" });

/** 入れ子の線の slots。 */
export const nest = tv({ slots: { marker: "size-7" } })();

export { merge as join } from "@analemma/ui/tv";

/** 作るときに class を足した slots。 */
export const tinted = tv({ slots: { marker: "size-7" } })({ class: "px-4" });
