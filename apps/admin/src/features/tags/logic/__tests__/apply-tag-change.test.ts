import { describe, expect, test } from "bun:test";

import {
  applyTagChange,
  tagTransitionName,
} from "@/features/tags/logic/apply-tag-change";
import type { TagWithUsage } from "@/features/tags/queries/manage-tags";

const makeTag = ({
  images,
  ...tag
}: Omit<TagWithUsage, "usage"> & Record<"images", number>): TagWithUsage => ({
  ...tag,
  usage: { images, articles: 1, pageModules: 0 },
});

const PINNED_A = makeTag({ id: "a", name: "山", pinned: true, images: 2 });
const PINNED_B = makeTag({ id: "b", name: "海", pinned: true, images: 5 });

const REGULAR_HIGH = makeTag({
  id: "c",
  name: "街角",
  pinned: false,
  images: 4,
});

const REGULAR_LOW = makeTag({
  id: "d",
  name: "プリント候補",
  pinned: false,
  images: 0,
});

const TAGS = [PINNED_A, PINNED_B, REGULAR_HIGH, REGULAR_LOW];

describe("applyTagChange", () => {
  test("送信中の変更が無ければ元の配列をそのまま返す", () => {
    expect(applyTagChange(TAGS, undefined)).toBe(TAGS);
  });

  test("普通のタグを固定すると、固定タグの末尾へ移す", () => {
    const next = applyTagChange(TAGS, { kind: "pin", id: "d" });

    expect(next.map(({ id, pinned }) => ({ id, pinned }))).toEqual([
      { id: "a", pinned: true },
      { id: "b", pinned: true },
      { id: "d", pinned: true },
      { id: "c", pinned: false },
    ]);
  });

  test("すでに固定済みのタグや存在しない ID の固定は何も変えない", () => {
    expect(applyTagChange(TAGS, { kind: "pin", id: "a" })).toBe(TAGS);
    expect(applyTagChange(TAGS, { kind: "pin", id: "missing" })).toBe(TAGS);
  });

  test("固定タグを外すと、使用件数の多い順で普通のタグへ移す", () => {
    const next = applyTagChange(TAGS, {
      kind: "unpin",
      id: "b",
      isAccepted: true,
    });

    expect(next.map(({ id, pinned }) => ({ id, pinned }))).toEqual([
      { id: "a", pinned: true },
      { id: "b", pinned: false },
      { id: "c", pinned: false },
      { id: "d", pinned: false },
    ]);

    const smaller = applyTagChange(TAGS, {
      kind: "unpin",
      id: "a",
      isAccepted: true,
    });

    expect(smaller.map(({ id, pinned }) => ({ id, pinned }))).toEqual([
      { id: "b", pinned: true },
      { id: "c", pinned: false },
      { id: "a", pinned: false },
      { id: "d", pinned: false },
    ]);
  });

  test("外したタグと件数が同じ普通のタグがあれば、取り直した後と同じ ID の順に入れる", () => {
    const tied = { ...PINNED_A, pinned: false, id: "0", name: "空" };

    const next = applyTagChange([PINNED_A, tied], {
      kind: "unpin",
      id: PINNED_A.id,
      isAccepted: true,
    });

    expect(next.map(({ id }) => id)).toEqual([tied.id, PINNED_A.id]);
  });

  test("server が固定を外すまでは、解除を送っても何も変えない", () => {
    expect(
      applyTagChange(TAGS, { kind: "unpin", id: "b", isAccepted: false }),
    ).toBe(TAGS);
  });

  test("普通のタグや存在しない ID の解除は何も変えない", () => {
    expect(
      applyTagChange(TAGS, { kind: "unpin", id: "c", isAccepted: true }),
    ).toBe(TAGS);
    expect(
      applyTagChange(TAGS, { kind: "unpin", id: "missing", isAccepted: true }),
    ).toBe(TAGS);
  });

  test("固定タグを指定した順に並べ直し、普通のタグは後ろに残す", () => {
    const next = applyTagChange(TAGS, { kind: "reorder", tagIds: ["b", "a"] });

    expect(next.map(({ id }) => id)).toEqual(["b", "a", "c", "d"]);
  });

  test("View Transitions の名前は英字から始める", () => {
    expect(tagTransitionName("019b-test")).toBe("tag-019b-test");
  });
});
