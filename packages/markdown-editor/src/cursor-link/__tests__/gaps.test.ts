import { describe, expect, test } from "bun:test";

import {
  type DriverRow,
  followerGap,
  type FollowerRow,
  isClosing,
  wantedCenter,
} from "../gaps";

const driverRow = (
  center: number,
  row: Partial<DriverRow> = {},
): DriverRow => ({
  driver: { top: 100, bottom: 500 },
  follower: { top: 100, bottom: 500 },
  center,
  ...row,
});

const followerRow = (
  center: number,
  figure?: FollowerRow["figure"],
): FollowerRow => ({ center, figure });

describe("行を置く位置", () => {
  test("左右に並んでいれば、操作しているエディタの行と、同じ高さにすること", () => {
    expect(
      wantedCenter(driverRow(240, { follower: { top: 130, bottom: 480 } })),
    ).toBe(240);
  });

  test("上下に並んでいれば、それぞれの上端から、同じ高さにすること", () => {
    const upper = { top: 100, bottom: 300 };
    const lower = { top: 312, bottom: 512 };

    expect(wantedCenter({ driver: upper, follower: lower, center: 140 })).toBe(
      352,
    );

    expect(wantedCenter({ driver: lower, follower: upper, center: 352 })).toBe(
      140,
    );
  });
});

describe("そろえる側をスクロールする量", () => {
  test("そろえる側の行が下にあれば、その差だけ送り、上にあれば、その差だけ戻すこと", () => {
    expect(followerGap(driverRow(240), followerRow(300))).toBe(60);
    expect(followerGap(driverRow(240), followerRow(200))).toBe(-40);
  });

  test("操作しているエディタの行が、画面の外にあれば、動かさないこと", () => {
    expect(followerGap(driverRow(99), followerRow(300))).toBe(0);
    expect(followerGap(driverRow(501), followerRow(300))).toBe(0);
  });

  test("画像の上端が、そろえる側の上へ切れないところで止めること", () => {
    expect(
      followerGap(driverRow(120), followerRow(400, { top: 150, bottom: 410 })),
    ).toBe(50);
  });

  test("画像の上端が切れないなら、行の高さでそろえること", () => {
    expect(
      followerGap(driverRow(380), followerRow(400, { top: 150, bottom: 410 })),
    ).toBe(20);
  });

  test("そろえる側より高い画像では、上端が切れても、行の高さでそろえること", () => {
    expect(
      followerGap(driverRow(120), followerRow(600, { top: 150, bottom: 610 })),
    ).toBe(480);
  });
});

describe("そろえ直すか", () => {
  test("差が縮んでいる間だけ、続けること", () => {
    expect(isClosing(20, Number.POSITIVE_INFINITY)).toBe(true);
    expect(isClosing(20, 40)).toBe(true);
    expect(isClosing(40, 40)).toBe(false);
    expect(isClosing(60, 40)).toBe(false);
  });

  test("差が 1 px 以内なら、続けないこと", () => {
    expect(isClosing(1, 40)).toBe(false);
  });
});
