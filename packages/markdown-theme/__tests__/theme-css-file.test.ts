import { expect, test } from "bun:test";

import { themeCss } from "../src/theme-css";

test("配る theme.css は、変数の定義から作った CSS と同じであること(違えば bun --cwd=packages/markdown-theme run generate で作り直す)", async () => {
  const written = await Bun.file(`${import.meta.dir}/../theme.css`).text();

  expect(written).toBe(themeCss());
});
