import { replaceEqualDeep } from "@tanstack/react-query";
import { useState } from "react";

/** 異なる query で取得したデータのうち、同じ内容の部分を引き継ぐ。 */
export const useSharedApiData = <Data extends object>(data: Data): Data => {
  const [previous, setPrevious] = useState(data);
  const current = replaceEqualDeep(previous, data);

  if (current !== previous) setPrevious(current);

  return current;
};
