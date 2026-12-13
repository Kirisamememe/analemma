import {
  chromium,
  webkit,
  type BrowserContext,
  type Page,
} from "playwright-core";

import type { BrowserName, ThemeName } from "./arguments";

/** キャプチャする1つの組み合わせ。 */
export type CaptureJob = {
  /** story の ID。 */
  readonly storyId: string;
  /** 配色。 */
  readonly theme: ThemeName;
};

/** 1つの (browser, viewport) セッションでまとめて撮影する入力。 */
export type CaptureBatchInput = {
  /** 使用するブラウザ。 */
  readonly browserName: BrowserName;
  /** 画面の幅(px)。 */
  readonly viewportWidth: number;
  /** 比較元の配信 URL。 */
  readonly baseUrl: string;
  /** 比較先の配信 URL。 */
  readonly headUrl: string;
  /** 撮影する組み合わせの一覧。 */
  readonly jobs: readonly CaptureJob[];
  /** 並列に開くページ数。 */
  readonly concurrency: number;
  /** 1件撮影し終えるたびに呼ぶ処理。 */
  readonly onPair: (pair: CapturedPair) => void;
};

/** 撮影できた比較元と比較先の組。 */
export type CapturedPair = {
  /** 撮影した組み合わせ。 */
  readonly job: CaptureJob;
  /** 比較元の PNG。 */
  readonly basePng: Buffer | undefined;
  /** 比較先の PNG。 */
  readonly headPng: Buffer | undefined;
  /** 失敗したときの理由。 */
  readonly error: string | undefined;
};

const FREEZE_STYLE_SCRIPT = `(() => {
  const apply = () => {
    if (document.getElementById("analemma-visual-diff-freeze")) return;
    const style = document.createElement("style");
    style.id = "analemma-visual-diff-freeze";
    style.textContent = "*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important;transition-delay:0s!important;caret-color:transparent!important;}";
    (document.head || document.documentElement).appendChild(style);
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", apply, { once: true });
  } else {
    apply();
  }
})();`;

const WAIT_READY_SCRIPT = `() =>
  document.body !== null &&
  document.body.classList.contains("sb-show-main") &&
  !document.body.classList.contains("sb-preparing-story")`;

const WAIT_SETTLED_SCRIPT = `(async () => {
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const images = Array.from(document.querySelectorAll("img"));
  await Promise.all(images.map((img) => {
    if (img.getClientRects().length === 0) return Promise.resolve();
    if (img.loading === "lazy") img.loading = "eager";
    const waitImage = img.complete
      ? (img.decode ? img.decode().catch(() => {}) : Promise.resolve())
      : new Promise((resolve) => {
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        });
    const limit = new Promise((resolve) => setTimeout(resolve, 3000));
    return Promise.race([waitImage, limit]);
  }));
  const snapshot = () => {
    const root = document.getElementById("storybook-root");
    const height = root ? Math.round(root.getBoundingClientRect().height) : 0;
    return String(document.body.innerHTML.length) + ":" + String(height);
  };
  let previous = snapshot();
  const deadline = Date.now() + 2000;
  let stableCount = 0;
  while (Date.now() < deadline && stableCount < 2) {
    await new Promise((resolve) => setTimeout(resolve, 150));
    const current = snapshot();
    if (current === previous) {
      stableCount += 1;
    } else {
      previous = current;
      stableCount = 0;
    }
  }
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
})()`;

const storyUrl = (serverUrl: string, job: CaptureJob): string =>
  `${serverUrl}/iframe.html?id=${encodeURIComponent(job.storyId)}&viewMode=story&globals=${encodeURIComponent(`theme:${job.theme};locale:ja`)}`;

type CaptureOneInput = {
  /** 撮影に使うページ。 */
  readonly page: Page;
  /** 配信サーバーの URL。 */
  readonly serverUrl: string;
  /** 撮影する組み合わせ。 */
  readonly job: CaptureJob;
};

const withTimeout = async <T>(work: Promise<T>, label: string): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const limit = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`${label} が 45 秒でタイムアウトした`));
    }, 45_000);
  });

  try {
    return await Promise.race([work, limit]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
};

const captureOne = ({
  page,
  serverUrl,
  job,
}: CaptureOneInput): Promise<Buffer> =>
  withTimeout(
    (async () => {
      await page.goto(storyUrl(serverUrl, job), {
        waitUntil: "load",
        timeout: 30_000,
      });
      await page.waitForFunction(WAIT_READY_SCRIPT, undefined, {
        timeout: 15_000,
      });
      await page.evaluate(WAIT_SETTLED_SCRIPT);

      return page.screenshot({
        fullPage: true,
        animations: "disabled",
        timeout: 30_000,
      });
    })(),
    `${job.storyId} (${job.theme})`,
  );

type WorkerInput = {
  /** 共有するブラウザの context。 */
  readonly context: BrowserContext;
  /** 撮影バッチの設定。 */
  readonly batch: Pick<
    CaptureBatchInput,
    "baseUrl" | "headUrl" | "jobs" | "onPair"
  >;
  /** 次のジョブ番号を返す関数。 */
  readonly nextIndex: () => number;
};

const runWorker = async ({
  context,
  batch,
  nextIndex,
}: WorkerInput): Promise<void> => {
  const basePage = await context.newPage();
  const headPage = await context.newPage();

  const step = async (): Promise<void> => {
    const index = nextIndex();
    const job = batch.jobs[index];

    if (job === undefined) {
      return;
    }

    try {
      const [basePng, headPng] = await Promise.all([
        captureOne({ page: basePage, serverUrl: batch.baseUrl, job }),
        captureOne({ page: headPage, serverUrl: batch.headUrl, job }),
      ]);

      batch.onPair({ job, basePng, headPng, error: undefined });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      batch.onPair({
        job,
        basePng: undefined,
        headPng: undefined,
        error: message,
      });
    }

    return step();
  };

  try {
    await step();
  } finally {
    await Promise.all([basePage.close(), headPage.close()]);
  }
};

/** headless ブラウザで比較元と比較先の全 story を撮影する。 */
export const captureBatch = async (input: CaptureBatchInput): Promise<void> => {
  const engine = input.browserName === "webkit" ? webkit : chromium;
  const browser = await engine.launch({ headless: true });

  try {
    const context = await browser.newContext({
      viewport: { width: input.viewportWidth, height: 800 },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
      locale: "ja-JP",
      timezoneId: "Asia/Tokyo",
    });

    await context.addInitScript(FREEZE_STYLE_SCRIPT);

    let cursor = 0;

    const nextIndex = (): number => {
      const current = cursor;
      cursor += 1;

      return current;
    };

    const workerCount = Math.min(input.concurrency, input.jobs.length);

    try {
      await Promise.all(
        Array.from({ length: workerCount }, () =>
          runWorker({ context, batch: input, nextIndex }),
        ),
      );
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
};
