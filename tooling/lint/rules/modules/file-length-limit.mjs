import { countCodeLines } from "../comments/lines.mjs";

const DEFAULT_MAX = 800;

const fileLengthLimit = {
  meta: {
    type: "problem",
    docs: {
      description:
        "ファイルのコードの行数(空行とコメントだけの行を除く)に上限を設ける。",
    },
    schema: [
      {
        type: "object",
        additionalProperties: false,
        properties: {
          max: {
            type: "integer",
            minimum: 1,
          },
        },
      },
    ],
    messages: {
      tooLong:
        "このファイルのコードは {{lines}} 行あり、{{max}} 行を超えています(空行とコメントだけの行は数えない)。ファイルを分けます。401〜800行に限り、どうしても分けられないときは、理由をユーザーに報告し、ルールを外すファイルの一覧(tooling/lint/config/rule-exemptions.ts)に足します。800行を超えることはできません。",
    },
  },
  /** ファイルごとに、コードの行数を数える。 */
  create(context) {
    const max = context.options[0]?.max ?? DEFAULT_MAX;

    return {
      "Program:exit"(program) {
        const lines = countCodeLines({
          comments: context.sourceCode.getAllComments(),
          text: context.sourceCode.text,
        });

        if (lines > max) {
          context.report({
            node: program,
            messageId: "tooLong",
            data: { lines: String(lines), max: String(max) },
          });
        }
      },
    };
  },
};

export default fileLengthLimit;
