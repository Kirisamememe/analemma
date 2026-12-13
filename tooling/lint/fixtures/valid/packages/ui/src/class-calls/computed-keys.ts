const FIELD = "title";

const labelsOf = (labels: Record<string, string>) => labels;

/** 計算する名前のキーに置いた文言。 */
export const fieldLabels = labelsOf({
  [`${FIELD}`]: "読み込みに失敗した 項目",
});
