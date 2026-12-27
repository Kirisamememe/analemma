import type { PushResult } from "./push-kind-definitions";

const CHANGE_LABELS = {
  created: "作った",
  updated: "書き換えた",
  unchanged: "変わらない",
} as const;

/** 定義を送った結果を、標準出力と標準エラーに書く行にする。 */
export const formatPushResult = (result: PushResult): string[] => {
  switch (result._tag) {
    case "Accepted":
      return [
        `種類の定義を送った(${String(result.kinds.length)} 件)。`,
        ...result.kinds.map(
          ({ change, name }) => `- ${name}: ${CHANGE_LABELS[change]}`,
        ),
      ];
    case "Incompatible":
      return [
        "種類の定義を断られた。次のページモジュールの中身が、新しい定義に合わない。",
        ...result.pageModules.flatMap(({ issues, kind, slug, title }) => [
          `- ${kind} / ${slug}(${title})`,
          ...issues.map(
            ({ message, path }) =>
              `  - ${path.map(String).join(".")}: ${message}`,
          ),
        ]),
      ];
    case "PresetNames":
      return [
        "種類の定義を断られた。次の名前は、CMS に組み込んだプリセットの種類が使っている。プリセットは送らずに使えるので、送る配列から外してください。自分で定義した種類なら、別の名前にしてください。",
        ...result.names.map((name) => `- ${name}`),
      ];
    case "Unauthorized":
      return [
        "デプロイ用のトークンを受け付けられなかった。ANALEMMA_DEPLOY_TOKEN を確かめてください。",
      ];
  }
};
