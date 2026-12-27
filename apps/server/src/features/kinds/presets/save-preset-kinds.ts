import { type KindDefinition, presetKinds } from "@analemma/contract";

import type { AppContext } from "@/context";
import {
  insertNewKinds,
  updateKinds,
} from "@/features/kinds/push/queries/kinds.query";

/** プリセットの種類の定義を、この server が持つ定義にそろえて DB に保存する。 */
export const savePresetKinds = async (
  { clock, db, logger }: Pick<AppContext, "clock" | "db" | "logger">,
  kinds: readonly KindDefinition[] = presetKinds,
): Promise<void> => {
  const now = clock.now();

  const { created, updated } = await db.transaction(async (tx) => ({
    created: await insertNewKinds(tx, { kinds, now }),
    updated: await updateKinds(tx, { kinds, now }),
  }));

  if (created.size + updated.size > 0) {
    logger.write({
      level: "info",
      message: "プリセットの種類を保存した",
      details: { created: [...created], updated: [...updated] },
    });
  }
};
