import { expect, test } from "bun:test";

const inWorker = async (fixture: string): Promise<unknown> => {
  const { outputs } = await Bun.build({
    entrypoints: [`${import.meta.dir}/../worker-fixtures/${fixture}`],
    target: "browser",
  });

  const [output] = outputs;

  if (output === undefined) {
    throw new Error("Worker で読む bundle を作れなかった");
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

test("ブラウザ向けの文法を DOM の無い Worker で読み、参照リンクの名前を解くこと", async () => {
  expect(await inWorker("syntax.ts")).toBe("A&B");
});

test("ブラウザ向けの文法を DOM の無い Worker で読み、directive の属性を解くこと", async () => {
  expect(await inWorker("directive.ts")).toBe("© / &copy=a / € / © ©");
});

test("ブラウザ向けの解析器を DOM の無い Worker で読み、文字参照と escape を解くこと", async () => {
  expect(await inWorker("parser.ts")).toBe(
    "<p>&#x26; � 😀 &#x26;copy &#x26;#00000065; * &#x26;copy;</p>",
  );
});
