import { describe, expect, test } from "bun:test";

import { checkTagName } from "@/features/tags/logic/check-tag-name";

describe("タグ名", () => {
  test("前後の空白を取り除いて既存の名前との重複を確かめる", () => {
    expect(checkTagName(" 山 ", new Set(["山"]))).toBe("tagManager.duplicate");
    expect(checkTagName(" 山 ", new Set())).toBeUndefined();
  });

  test("空白だけの名前、制御文字を含む名前、16文字を超える名前は保存できない", () => {
    for (const name of ["　 ", "山\u0000道", "山".repeat(17)]) {
      expect(checkTagName(name, new Set())).toBe("tagManager.invalidName");
    }

    expect(checkTagName("山".repeat(16), new Set())).toBeUndefined();
    expect(checkTagName(`  ${"山".repeat(16)}  `, new Set())).toBeUndefined();
  });
});
