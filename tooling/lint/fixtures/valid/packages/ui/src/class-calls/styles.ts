import { tv } from "@analemma/ui/tv";

/** 枠の class を組む関数。 */
export const panel = tv({ base: "rounded-surface bg-surface" });

/** 入れ子の線の slots。 */
export const nest = tv({ slots: { marker: "size-7", columnGap: "gap-1" } })();

export { nest as nestLine };
