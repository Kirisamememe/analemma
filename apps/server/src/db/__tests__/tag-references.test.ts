import { expect, test } from "bun:test";
import { getTableName } from "drizzle-orm";

import { TAG_ASSIGNMENTS } from "@/features/tags/queries/tag-order.query";
import { createTestDatabase } from "@/platform/test-database/create-test-database";

test("タグを指す外部キーを持つ表が、使用件数を数える素材の表とすべて一致すること", async () => {
  await using database = await createTestDatabase({
    logger: { write: () => undefined },
  });

  const rows = await database.db.execute<{ name: string }>(
    `select conrelid::regclass::text as name from pg_constraint
     where contype = 'f' and confrelid = 'tag'::regclass order by name`,
  );

  expect(rows.map(({ name }) => name)).toEqual(
    Object.values(TAG_ASSIGNMENTS)
      .map((table) => getTableName(table))
      .toSorted(),
  );
});
