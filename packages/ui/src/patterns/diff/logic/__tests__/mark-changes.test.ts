import { describe, expect, test } from "bun:test";

import {
  type DiffPart,
  markChanges,
} from "@analemma/ui/patterns/diff/logic/mark-changes";

const show = (parts: readonly DiffPart[]) =>
  parts.map(({ text, isMarked }) => (isMarked ? `[${text}]` : text)).join("");

const marked = (before: string, after: string) => {
  const pair = markChanges({ before, after });

  return [show(pair.before), show(pair.after)];
};

describe("markChanges", () => {
  test("前後で違う文字だけに色を付ける", () => {
    expect(marked("更新はゆっくりです。", "更新は毎週です。")).toEqual([
      "更新は[ゆっくり]です。",
      "更新は[毎週]です。",
    ]);
    expect(marked("紹介", "紹介!")).toEqual(["紹介", "紹介[!]"]);
  });

  test("変えた所に挟まれた1文字は、続けて色を付ける", () => {
    expect(marked("前半ABCDE後半", "前半XBYDZ後半")).toEqual([
      "前半[ABCDE]後半",
      "前半[XBYDZ]後半",
    ]);
  });

  test("片側だけに文字を足したり消したりした所では、間の1文字に色を付けない", () => {
    const plain = "写真と文章を置いています。";
    const quoted = "「写真」と「文章」を置いています。";

    expect(marked(plain, quoted)).toEqual([
      plain,
      "[「]写真[」と「]文章[」]を置いています。",
    ]);
    expect(marked(quoted, plain)[1]).toBe(plain);
  });

  test("ほとんど書き直した行は、色を付けずに出す", () => {
    expect(marked("まったく違う文", "ABCDEFG")).toEqual([
      "まったく違う文",
      "ABCDEFG",
    ]);
  });

  test("組み合わせた絵文字を途中で分けない", () => {
    expect(marked("家族👨‍👩‍👧です", "家族👨‍👩‍👦です")).toEqual([
      "家族[👨‍👩‍👧]です",
      "家族[👨‍👩‍👦]です",
    ]);
  });
});
