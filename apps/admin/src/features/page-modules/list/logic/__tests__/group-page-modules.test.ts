import { describe, expect, test } from "bun:test";

import { groupPageModules } from "../group-page-modules";

const page = (kind: string, slug: string) => ({ kind, slug });

const home = page("home", "home");
const about = page("about", "about");
const notes = page("article-list", "notes");
const tech = page("article-list", "tech");
const spring = page("portfolio", "spring");
const summer = page("portfolio", "summer");

describe("groupPageModules", () => {
  test("1件しか無い種類はまとめて先に出し、2件以上ある種類は種類ごとに分ける", () => {
    expect(groupPageModules([notes, home, tech, about])).toEqual({
      singles: [home, about],
      kinds: [{ kind: "article-list", pageModules: [notes, tech] }],
    });
  });

  test("種類は最初の1件が出てくる順に、種類の中は渡した順に並べる", () => {
    expect(groupPageModules([summer, tech, spring, notes])).toEqual({
      singles: [],
      kinds: [
        { kind: "portfolio", pageModules: [summer, spring] },
        { kind: "article-list", pageModules: [tech, notes] },
      ],
    });
  });

  test("1件だけなら、種類に分けない", () => {
    expect(groupPageModules([home])).toEqual({ singles: [home], kinds: [] });
  });

  test("1件も無ければ、どちらも空にする", () => {
    expect(groupPageModules([])).toEqual({ singles: [], kinds: [] });
  });
});
