import { readFile } from "node:fs/promises";

/** 管理画面の製品コードで、Node の API をサブパスから import する。 */
export const readTheme = async (): Promise<string> =>
  readFile("theme.css", "utf8");
