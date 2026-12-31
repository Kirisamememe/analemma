import type { PushResult } from "./push-kind-definitions";

const CHANGE_LABELS = {
  created: "作成",
  updated: "更新",
  unchanged: "変更なし",
} as const;

/** 定義を送った結果を、標準出力と標準エラーに書く行にする。 */
export const formatPushResult = (result: PushResult): string[] => {
  switch (result._tag) {
    case "Accepted":
      return [
        `種類の定義を送信しました(${String(result.kinds.length)} 件)。`,
        ...result.kinds.map(
          ({ change, name }) => `- ${name}: ${CHANGE_LABELS[change]}`,
        ),
      ];
    case "Incompatible":
      return [
        "種類の定義は受け付けられませんでした。次のページモジュールの中身が、新しい定義に合いません。",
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
        "種類の定義は受け付けられませんでした。次の名前は、CMS に組み込んだプリセットの種類が使っています。プリセットは送らずに使えるので、送る配列から外してください。自分で定義した種類なら、別の名前にしてください。",
        ...result.names.map((name) => `- ${name}`),
      ];
    case "Unauthorized":
      return [
        "デプロイ用のトークンが無効です。ANALEMMA_DEPLOY_TOKEN を確認してください。",
      ];
  }
};
