import { describe, expect, test } from "bun:test";

import { initialOf } from "../article-initial";

describe("initialOf", () => {
  test("タイトルの最初の文字を出す", () => {
    expect(initialOf("冬至の夜に、柚子湯")).toBe("冬");
    expect(initialOf("サイトを作り直しています")).toBe("サ");
    expect(initialOf("3月の雪")).toBe("3");
  });

  test("ラテン文字は大文字にする", () => {
    expect(initialOf("typeScript の型")).toBe("T");
    expect(initialOf("élan")).toBe("É");
  });

  test("括弧・引用符・記号・絵文字・空白を飛ばす", () => {
    expect(initialOf("「好き」の理由")).toBe("好");
    expect(initialOf("“Quiet” mornings")).toBe("Q");
    expect(initialOf("  🎉 新年")).toBe("新");
    expect(initialOf("#100日後")).toBe("1");
  });

  test("合成した文字を1文字として出す", () => {
    expect(initialOf("école")).toBe("É");
    expect(initialOf("がん")).toBe("が");
  });

  test("文字も数字も無いタイトルには出さない", () => {
    expect(initialOf("……!?")).toBeUndefined();
    expect(initialOf("")).toBeUndefined();
  });
});
