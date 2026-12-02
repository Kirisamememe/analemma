import { type BlockParser, type MarkdownConfig, parser } from "@lezer/markdown";

type ReadBlock = (
  ...args: Parameters<NonNullable<BlockParser["parse"]>>
) => unknown;

const FENCE = "FencedCode";
const CODE_INDENT = 4;

const isCallable = (value: unknown): value is ReadBlock =>
  typeof value === "function";

const builtInFence = (): ReadBlock => {
  const names = "blockNames" in parser ? parser.blockNames : undefined;
  const blocks = "blockParsers" in parser ? parser.blockParsers : undefined;

  const parse: unknown =
    Array.isArray(names) && Array.isArray(blocks)
      ? blocks[names.indexOf(FENCE)]
      : undefined;

  if (!isCallable(parse)) {
    throw new TypeError(
      "@lezer/markdown does not expose the built-in FencedCode block parser",
    );
  }

  return parse;
};

const parseFence = builtInFence();

/** 開始フェンスの字下げを、終了フェンスと同じ3桁までにする。 */
export const fencedCode: MarkdownConfig = {
  remove: ["IndentedCode"],
  parseBlock: [
    {
      name: FENCE,
      parse: (context, line) => {
        if (line.indent >= line.baseIndent + CODE_INDENT) {
          return false;
        }

        const result = parseFence(context, line);

        if (typeof result !== "boolean") {
          throw new TypeError(
            "@lezer/markdown FencedCode returned an unexpected block result",
          );
        }

        return result;
      },
    },
  ],
};
