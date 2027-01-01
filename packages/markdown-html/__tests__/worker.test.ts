import { expect, test } from "bun:test";

const inWorker = async (fixture: string): Promise<unknown> => {
  const { outputs } = await Bun.build({
    entrypoints: [`${import.meta.dir}/../worker-fixtures/${fixture}`],
    target: "browser",
  });

  const [output] = outputs;

  if (output === undefined) {
    throw new Error("Worker で読み込む bundle を作れなかった");
  }

  const url = URL.createObjectURL(output);
  const worker = new Worker(url);

  try {
    return await new Promise<unknown>((resolve, reject) => {
      worker.addEventListener("message", (event) => {
        resolve(event.data);
      });
      worker.addEventListener("error", (event) => {
        reject(new Error(event.message));
      });
    });
  } finally {
    worker.terminate();
    URL.revokeObjectURL(url);
  }
};

test("ブラウザ向けの HTML への変換を DOM の無い Worker で実行し、文字参照と escape をデコードすること", async () => {
  expect(await inWorker("html.ts")).toBe(
    "<p>&#x26; � 😀 &#x26;copy &#x26;#00000065; * &#x26;copy;</p>",
  );
});

test("ブラウザ向けの誤りを探す処理を DOM の無い Worker で実行し、本文の中の位置を返すこと", async () => {
  expect(await inWorker("issues.ts")).toEqual([
    {
      code: "disallowed-html-attribute",
      start: 2,
      end: 20,
      values: { element: "span", attribute: "class" },
    },
    {
      code: "unknown-directive",
      start: 31,
      end: 42,
      values: { name: "video" },
    },
  ]);
});
