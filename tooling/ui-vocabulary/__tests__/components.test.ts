import { describe, expect, test } from "bun:test";

import { collectComponents } from "../components";
import { indexUiModules } from "../ui-modules";

const FILES = [
  {
    path: "packages/ui/src/primitives/button.tsx",
    text: [
      'import type { Tone } from "../tones";',
      "type Props = {",
      '  size?: "sm" | "md" | undefined;',
      "  tone?: Tone;",
      "  label: string;",
      "  disabled?: boolean;",
      "};",
      'export const Button = ({ size = "md", tone }: Props) => null;',
      "const Hidden = ({ size }: Props) => null;",
      'export const buttonClass = ({ size }: Props) => "";',
    ].join("\n"),
  },
  {
    path: "packages/ui/src/tones/index.ts",
    text: 'export * from "./tone";\n',
  },
  {
    path: "packages/ui/src/tones/tone.ts",
    text: 'export type Tone = "neutral" | Danger;\ntype Danger = "danger";\n',
  },
  {
    path: "packages/ui/src/layout/v-stack.tsx",
    text: [
      "type Element =",
      '  | { as?: "div" | undefined }',
      '  | { as: "section" }',
      '  | { as: "ul" };',
      'type Props = Element & { gap: "sm" | "lg" };',
      "export const VStack = (props: Props) => null;",
    ].join("\n"),
  },
  {
    path: "packages/ui/src/layout/spacer.tsx",
    text: "export const Spacer = ({ grow }: { grow: boolean }) => null;\n",
  },
];

const components = collectComponents(FILES, indexUiModules(FILES));

const describeProps = (name: string) => {
  const component = components.find((entry) => entry.name === name);

  return {
    props: Object.fromEntries(component?.props ?? []),
    defaults: Object.fromEntries(component?.defaults ?? []),
  };
};

describe("ui の部品の props を集めること", () => {
  test("文字列の union の props を、別のファイルの型の別名も re-export を通してたどって集めること", () => {
    expect(describeProps("Button").props).toEqual({
      size: ["sm", "md"],
      tone: ["neutral", "danger"],
    });
  });

  test("分割代入で書いた省いたときの値を集めること", () => {
    expect(describeProps("Button").defaults).toEqual({ size: "md" });
  });

  test("判別共用体のうち、省ける側の唯一の値を、省いたときの値とすること", () => {
    expect(describeProps("VStack")).toEqual({
      props: { as: ["div", "section", "ul"], gap: ["sm", "lg"] },
      defaults: { as: "div" },
    });
  });

  test("export しない部品、大文字で始まらない関数、文字列から選ぶ props の無い部品は集めないこと", () => {
    expect(components.map(({ name }) => name).toSorted()).toEqual([
      "Button",
      "VStack",
    ]);
  });
});
