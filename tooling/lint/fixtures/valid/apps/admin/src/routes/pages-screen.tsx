import { Text } from "@analemma/ui/typography";

const style = "currency";

/** 一覧の行の名前と値段。 */
export const PageName = () => (
  <Text className="grow truncate">
    {new Intl.NumberFormat("ja", { style, currency: "JPY" }).format(1)}
  </Text>
);
