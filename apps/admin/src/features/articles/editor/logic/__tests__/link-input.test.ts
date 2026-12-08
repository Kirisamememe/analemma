import { describe, expect, test } from "bun:test";

import { checkLinkUrl, linkTextFrom } from "../link-input";

describe("linkTextFrom", () => {
  test("1行の選んでいる文字は、そのまま使う", () => {
    expect(linkTextFrom("冬の朝")).toBe("冬の朝");
    expect(linkTextFrom("")).toBe("");
  });

  test("行や段落をまたいで選んでいれば、改行を空白1つにそろえる", () => {
    expect(linkTextFrom("1行目\n2行目")).toBe("1行目 2行目");
    expect(linkTextFrom("1段落目\n\n2段落目\n")).toBe("1段落目 2段落目");
    expect(linkTextFrom("行末  \r\n  次の行")).toBe("行末 次の行");
  });
});

describe("checkLinkUrl", () => {
  test("URL が空か空白だけなら、入れるよう知らせる", () => {
    expect(checkLinkUrl("")).toBe("articles.editor.link.urlRequired");
    expect(checkLinkUrl("  ")).toBe("articles.editor.link.urlRequired");
  });

  test("URL が入っていれば、知らせない", () => {
    expect(checkLinkUrl("https://example.com/")).toBeUndefined();
  });
});
