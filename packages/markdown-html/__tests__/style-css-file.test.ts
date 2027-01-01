import { expect, test } from "bun:test";

import { styleCss } from "../src/style/style-css";

test("配布する style.css が、style の定義から作った CSS と一致すること(違えば bun --cwd=packages/markdown-html run generate で作り直す)", async () => {
  const written = await Bun.file(`${import.meta.dir}/../style.css`).text();

  expect(written).toBe(styleCss());
});
