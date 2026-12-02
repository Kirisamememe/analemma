import { languageDataProp } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import type { Tree } from "@lezer/common";
import { expect, test } from "bun:test";

import { markdownLanguage, wholeSyntaxTree } from "../markdown-language";

const open = (doc: string): EditorState =>
  EditorState.create({ doc, extensions: [markdownLanguage.extension] });

const outline = (tree: Tree): string[] => {
  const names: string[] = [];
  tree.iterate({
    enter: ({ name }) => {
      names.push(name);
    },
  });

  return names;
};

test("BOM を足しても消しても、先頭のタブの桁と変更していないブロックを保つこと", () => {
  const source = `  -\t~~~\n    q\n    ~~~\n\n${"段落".repeat(160)}\n\n## 末尾\n\n後`;
  const before = open(source);
  const beforeTree = wholeSyntaxTree(before);
  const suffix = beforeTree.topNode.getChild("ATXHeading2")?.tree;

  expect(suffix).toBeDefined();
  expect(suffix).not.toBeNull();

  const inserted = before.update({
    changes: { from: 0, insert: "\uFEFF" },
  }).state;

  const marked = wholeSyntaxTree(inserted);
  expect(outline(marked)).toEqual(outline(beforeTree));
  expect(marked.topNode.getChild("BulletList")?.to).toBe(
    source.indexOf("\n\n") + 1,
  );
  expect(marked.topNode.getChild("ATXHeading2")?.tree).toBe(suffix);
  expect(marked.type.prop(languageDataProp)).toBe(markdownLanguage.data);

  const appended = inserted.update({
    changes: { from: inserted.doc.length, insert: "尾" },
  }).state;

  const list = wholeSyntaxTree(appended).topNode.getChild("BulletList");
  expect(list?.tree).toBe(marked.topNode.getChild("BulletList")?.tree);
  expect(list?.from).toBe(1);

  const removed = inserted.update({ changes: { from: 0, to: 1 } }).state;
  const after = wholeSyntaxTree(removed);
  expect(outline(after)).toEqual(outline(beforeTree));
  expect(after.topNode.getChild("BulletList")?.to).toBe(source.indexOf("\n\n"));
  expect(after.topNode.getChild("ATXHeading2")?.tree).toBe(suffix);
});
