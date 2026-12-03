declare module "commonmark-spec" {
  export const tests: readonly {
    /** 仕様に載っている例の番号。 */
    readonly number: number;
    /** 例を載せている節。 */
    readonly section: string;
    /** 入力する Markdown。 */
    readonly markdown: string;
    /** 仕様の期待する HTML。 */
    readonly html: string;
  }[];
}
