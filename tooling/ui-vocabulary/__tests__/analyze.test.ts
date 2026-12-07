import { describe, expect, test } from "bun:test";
import { join } from "node:path";

import { describeVocabularyChanges } from "../analyze";

const ROOT = join(import.meta.dirname, "../../..");

describe("変更で使う所が狭くなった語彙", () => {
  test("ui の package と管理画面に変更が無ければ、何も返さないこと", async () => {
    expect(
      await describeVocabularyChanges(ROOT, { base: "HEAD", head: "HEAD" }),
    ).toBeUndefined();
  });
});
