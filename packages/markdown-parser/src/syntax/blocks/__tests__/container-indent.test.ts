import { expect, test } from "bun:test";

import { manuscriptOf } from "../../../parse/context";
import { markdownSyntax } from "../../markdown-syntax";
import { containerIndent, fenceIndent } from "../container-indent";

test("先頭の BOM を、箇条書きのタブの字下げに数えないこと", () => {
  const text = "\uFEFF-\t~~~\n    値\n    ~~~";
  const source = manuscriptOf(text);

  const node = markdownSyntax
    .parse(text)
    .topNode.getChild("BulletList")
    ?.getChild("ListItem")
    ?.getChild("FencedCode");

  const start = text.indexOf("\n") + 1;

  expect(
    node
      ? containerIndent(node, source)({ from: start, text: "    値" })
      : undefined,
  ).toBe(4);
});

test("先頭の BOM を、引用のタブの後ろのコードフェンスの字下げに数えないこと", () => {
  const text = "\uFEFF>\t~~~\n>\t値\n>\t~~~";

  const node = markdownSyntax
    .parse(text)
    .topNode.getChild("QuoteBlock")
    ?.getChild("FencedCode");

  expect(node ? fenceIndent(node, manuscriptOf(text)) : undefined).toBe(2);
});
