import { expect, test } from "bun:test";

/** 記事。 */
type Post = {
  /** 記事の題。 */
  readonly title: string;
  /** 記事の本文。 */
  readonly body: string;
};

const titleOf = (post: Post): string => post.title;

test("プロパティの一部だけを持つテストデータを、as で作れること", () => {
  expect(titleOf({ title: "題" } as Post)).toBe("題");
});

test("ループの中で、順に await できること", async () => {
  const seen: number[] = [];

  for (const value of [1, 2]) {
    seen.push(await Promise.resolve(value));
  }

  expect(seen).toEqual([1, 2]);
});

/** 期間。 */
type Period = {
  readonly start: number;
  readonly end: number;
};

const lengthOf = ({ start, end }: Period): number => end - start;

const sumOf = (first: number, second: number, third: number): number =>
  first + second + third;

const labelOf = ({ title, count }: { title: string; count: number }): string =>
  `${title}(${String(count)})`;

test("テストの中だけの型のプロパティに、説明を書かなくてよいこと", () => {
  expect(lengthOf({ start: 1, end: 3 })).toBe(2);
});

test("テストの補助の関数に、引数を3つ以上と、その場に書いた型を使えること", () => {
  expect(sumOf(1, 2, 3)).toBe(6);
  expect(labelOf({ title: "海", count: 2 })).toBe("海(2)");
});
